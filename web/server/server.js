import http from "node:http";
import fs from "node:fs/promises";
import path from "node:path";
import os from "node:os";
import crypto from "node:crypto";
import { fileURLToPath } from "node:url";
import { WebSocketServer, WebSocket } from "ws";
import { MultiplayerGame } from "../shared/multiplayer.js";

const here = path.dirname(fileURLToPath(import.meta.url));
const webRoot = path.resolve(here, "..");
const publicDir = path.join(webRoot, "public");
const sharedDir = path.join(webRoot, "shared");
const port = Math.trunc(Number(process.env.PORT) || 3000);

const mimeTypes = {
  ".html": "text/html; charset=utf-8",
  ".css": "text/css; charset=utf-8",
  ".js": "text/javascript; charset=utf-8",
  ".json": "application/json; charset=utf-8",
  ".svg": "image/svg+xml",
  ".png": "image/png",
  ".ico": "image/x-icon",
  ".woff2": "font/woff2",
};

function resolveFile(urlPath) {
  const clean = decodeURIComponent(urlPath.split("?")[0]);
  let base = publicDir;
  let relative = clean.replace(/^\/+/, "");
  if (relative === "shared" || relative.startsWith("shared/")) {
    base = sharedDir;
    relative = relative.slice("shared".length).replace(/^\/+/, "");
  }
  if (!relative) relative = "index.html";
  const filePath = path.resolve(base, relative);
  const relation = path.relative(base, filePath);
  if (relation.startsWith("..") || path.isAbsolute(relation)) return null;
  return filePath;
}

const server = http.createServer(async (request, response) => {
  const requestUrl = new URL(request.url || "/", `http://${request.headers.host || "localhost"}`);
  let filePath = resolveFile(requestUrl.pathname);
  if (!filePath) {
    response.writeHead(403, { "Content-Type": "text/plain; charset=utf-8" });
    response.end("Acesso negado");
    return;
  }
  try {
    const stat = await fs.stat(filePath);
    if (stat.isDirectory()) filePath = path.join(filePath, "index.html");
    const data = await fs.readFile(filePath);
    const extension = path.extname(filePath).toLowerCase();
    response.writeHead(200, {
      "Content-Type": mimeTypes[extension] || "application/octet-stream",
      "Cache-Control": "no-store",
    });
    response.end(data);
  } catch {
    if (requestUrl.pathname !== "/" && !path.extname(requestUrl.pathname)) {
      try {
        const fallback = await fs.readFile(path.join(publicDir, "index.html"));
        response.writeHead(200, {
          "Content-Type": "text/html; charset=utf-8",
          "Cache-Control": "no-store",
        });
        response.end(fallback);
        return;
      } catch {
        response.writeHead(404, { "Content-Type": "text/plain; charset=utf-8" });
        response.end("Arquivo não encontrado");
        return;
      }
    }
    response.writeHead(404, { "Content-Type": "text/plain; charset=utf-8" });
    response.end("Arquivo não encontrado");
  }
});

const wss = new WebSocketServer({ server, path: "/ws" });
const rooms = new Map();
const alphabet = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";

function makeRoomCode() {
  for (let attempt = 0; attempt < 200; attempt += 1) {
    let code = "";
    for (let index = 0; index < 4; index += 1) {
      code += alphabet[Math.floor(Math.random() * alphabet.length)];
    }
    if (!rooms.has(code)) return code;
  }
  throw new Error("Não foi possível gerar código de sala.");
}

function makeReconnectToken() {
  return crypto.randomBytes(24).toString("base64url");
}

function send(ws, payload) {
  if (!ws || ws.readyState !== WebSocket.OPEN) return false;
  try {
    ws.send(JSON.stringify(payload));
    return true;
  } catch {
    return false;
  }
}

function broadcast(room, payload) {
  for (const client of room.clients) send(client, payload);
}

function stateFor(room, index) {
  return {
    type: "state",
    code: room.code,
    index,
    host: room.clients.indexOf(room.host),
    snapshot: room.game.snapshot(),
  };
}

function broadcastState(room) {
  room.clients.forEach((client, index) => {
    if (client) send(client, stateFor(room, index));
  });
}

function broadcastResult(room, payload, except = null) {
  room.clients.forEach((client) => {
    if (client && client !== except) send(client, payload);
  });
}

function detach(ws) {
  const data = ws.roomData;
  if (!data) return;
  const room = rooms.get(data.code);
  ws.roomData = null;
  if (!room) return;
  const index = room.clients.indexOf(ws);
  if (index < 0) return;
  const token = room.tokens[index];
  room.clients[index] = null;
  room.game.setPlayerConnected(index, false);
  clearTimeout(room.disconnectTimers.get(token));
  room.disconnectTimers.set(token, setTimeout(() => {
    const disconnectedIndex = room.tokens.indexOf(token);
    if (disconnectedIndex < 0 || room.clients[disconnectedIndex]) return;
    if (room.game.status === "lobby") {
      room.game.removePlayer(disconnectedIndex);
      room.clients.splice(disconnectedIndex, 1);
      room.tokens.splice(disconnectedIndex, 1);
      room.clients.push(null);
      room.tokens.push(null);
      room.clients.forEach((client, position) => {
        if (client) client.roomData = { code: room.code, index: position };
      });
      if (!room.host || !room.clients.includes(room.host)) room.host = room.clients.find(Boolean) || null;
    } else {
      room.game.removePlayer(disconnectedIndex);
    }
    room.disconnectTimers.delete(token);
    broadcastState(room);
  }, 45000));
  if (room.host === ws) room.host = room.clients.find(Boolean) || null;
  broadcastState(room);
  if (!room.clients.some(Boolean)) {
    clearTimeout(room.cleanupTimer);
    room.cleanupTimer = setTimeout(() => rooms.delete(room.code), 120000);
  }
}

function leaveRoom(ws) {
  const data = ws.roomData;
  const room = data ? rooms.get(data.code) : null;
  if (!room) return;
  const index = room.clients.indexOf(ws);
  if (index < 0) return;
  const token = room.tokens[index];
  clearTimeout(room.disconnectTimers.get(token));
  room.disconnectTimers.delete(token);
  if (room.game.status === "lobby") {
    room.game.removePlayer(index);
    room.clients.splice(index, 1);
    room.tokens.splice(index, 1);
    room.clients.push(null);
    room.tokens.push(null);
    room.clients.forEach((client, position) => {
      if (client) client.roomData = { code: room.code, index: position };
    });
  } else {
    room.game.setPlayerConnected(index, false);
    room.game.removePlayer(index);
    room.clients[index] = null;
    room.tokens[index] = null;
  }
  ws.roomData = null;
  if (room.host === ws) room.host = room.clients.find(Boolean) || null;
  broadcastState(room);
  if (!room.clients.some(Boolean)) {
    clearTimeout(room.cleanupTimer);
    room.cleanupTimer = setTimeout(() => rooms.delete(room.code), 120000);
  }
}

wss.on("connection", (ws) => {
  ws.isAlive = true;
  ws.roomData = null;
  send(ws, { type: "welcome", message: "Conectado ao servidor." });
  ws.on("pong", () => {
    ws.isAlive = true;
  });

  ws.on("message", (buffer) => {
    let message;
    try {
      message = JSON.parse(buffer.toString("utf8"));
    } catch {
      send(ws, { type: "error", message: "Mensagem inválida." });
      return;
    }
    const type = String(message.type || "").toLowerCase();
    const room = ws.roomData ? rooms.get(ws.roomData.code) : null;

    if (type === "reconnect_room") {
      const code = String(message.code || "").toUpperCase().trim();
      const target = rooms.get(code);
      const token = String(message.token || "");
      const index = target?.tokens.indexOf(token) ?? -1;
      if (!target || index < 0 || target.game.state.players[index]?.hp <= 0) {
        send(ws, { type: "error", code: "reconnect_failed", message: "Reconnect token expired or invalid." });
        return;
      }
      if (target.clients[index] && target.clients[index].readyState !== WebSocket.OPEN) {
        target.clients[index].roomData = null;
        target.clients[index] = null;
      }
      if (target.clients[index]) {
        send(ws, { type: "error", message: "Este jogador jÃ¡ estÃ¡ conectado." });
        return;
      }
      clearTimeout(target.cleanupTimer);
      clearTimeout(target.disconnectTimers.get(token));
      target.disconnectTimers.delete(token);
      target.clients[index] = ws;
      target.host ||= ws;
      ws.roomData = { code, index };
      target.game.setPlayerConnected(index, true);
      send(ws, { type: "room_reconnected", code, index, token });
      broadcastState(target);
      return;
    }

    if (type === "create_room") {
      if (ws.roomData) {
        send(ws, { type: "error", message: "Você já está em uma sala." });
        return;
      }
      const maxPlayers = Math.max(2, Math.min(4, Math.trunc(Number(message.maxPlayers) || 2)));
      const pvp = Boolean(message.pvp);
      const code = makeRoomCode();
      const game = new MultiplayerGame({
        mode: "online",
        maxPlayers,
        pvp,
        seed: message.seed,
      });
      const name = String(message.name || "Jogador 1").slice(0, 24);
      const classId = String(message.classId || "guerreiro");
      if (!game.addPlayer(name, classId, true)) {
        send(ws, { type: "error", message: "Não foi possível criar o jogador." });
        return;
      }
      const newRoom = {
        code,
        game,
        clients: Array.from({ length: maxPlayers }, () => null),
        tokens: Array.from({ length: maxPlayers }, () => null),
        disconnectTimers: new Map(),
        cleanupTimer: null,
        host: ws,
      };
      newRoom.tokens[0] = makeReconnectToken();
      newRoom.clients[0] = ws;
      rooms.set(code, newRoom);
      ws.roomData = { code, index: 0 };
      send(ws, { type: "room_created", code, index: 0, token: newRoom.tokens[0] });
      broadcastState(newRoom);
      return;
    }

    if (type === "join_room") {
      if (ws.roomData) {
        send(ws, { type: "error", message: "Você já está em uma sala." });
        return;
      }
      const code = String(message.code || "").toUpperCase().trim();
      const target = rooms.get(code);
      if (!target) {
        send(ws, { type: "error", message: "Sala não encontrada." });
        return;
      }
      if (target.game.status !== "lobby") {
        send(ws, { type: "error", message: "A partida já começou." });
        return;
      }
      const index = target.game.state.players.length;
      if (index >= target.clients.length) {
        send(ws, { type: "error", message: "Sala cheia." });
        return;
      }
      const name = String(message.name || `Jogador ${index + 1}`).slice(0, 24);
      const classId = String(message.classId || "guerreiro");
      if (!target.game.addPlayer(name, classId, true)) {
        send(ws, { type: "error", message: "Não foi possível entrar com esse nome." });
        return;
      }
      target.clients[index] = ws;
      target.tokens[index] = makeReconnectToken();
      ws.roomData = { code, index };
      send(ws, { type: "room_joined", code, index, token: target.tokens[index] });
      broadcastState(target);
      return;
    }

    if (!room || !ws.roomData) {
      send(ws, { type: "error", message: "Entre em uma sala primeiro." });
      return;
    }

    if (type === "set_ready") {
      const response = room.game.setReady(ws.roomData.index, Boolean(message.ready));
      send(ws, { type: "result", ok: response.ok, messages: response.messages });
      broadcastState(room);
      return;
    }

    if (type === "start_game") {
      if (ws !== room.host) {
        send(ws, { type: "error", message: "Apenas o anfitrião pode iniciar." });
        return;
      }
      const response = room.game.startLobby();
      send(ws, { type: "result", ok: response.ok, messages: response.messages });
      broadcastState(room);
      return;
    }

    if (type === "leave_room") {
      leaveRoom(ws);
      send(ws, { type: "left_room" });
      return;
    }

    if (type === "action") {
      const action = message.action && typeof message.action === "object" ? message.action : message;
      const actionType = String(action.type || "").toLowerCase();
      const allowed = new Set(["play_card", "end_turn", "use_potion", "draft", "choose_reward"]);
      if (!allowed.has(actionType)) {
        send(ws, { type: "result", ok: false, messages: ["Ação não permitida."] });
        return;
      }
      const payload = { ...action, player_index: ws.roomData.index, force: false };
      const response = room.game.action(payload);
      if (!response.ok) {
        send(ws, { type: "result", ok: false, messages: response.messages });
        return;
      }
      send(ws, { type: "result", ok: true, messages: response.messages });
      broadcastResult(
        room,
        { type: "result", ok: true, messages: response.messages },
        ws,
      );
      broadcastState(room);
      return;
    }

    if (type === "request_state") {
      send(ws, stateFor(room, ws.roomData.index));
      return;
    }

    send(ws, { type: "error", message: "Ação desconhecida." });
  });

  ws.on("close", () => detach(ws));
  ws.on("error", () => detach(ws));
});

const heartbeat = setInterval(() => {
  for (const ws of wss.clients) {
    if (ws.isAlive === false) {
      ws.terminate();
      continue;
    }
    ws.isAlive = false;
    ws.ping();
  }
}, 30000);

wss.on("close", () => clearInterval(heartbeat));

function localAddresses() {
  const result = [];
  for (const entries of Object.values(os.networkInterfaces())) {
    for (const entry of entries || []) {
      if (entry.family === "IPv4" && !entry.internal) result.push(entry.address);
    }
  }
  return result;
}

server.listen(port, "0.0.0.0", () => {
  console.log(`Crônicas das Cartas Arcanas Web`);
  console.log(`Local: http://localhost:${port}`);
  for (const address of localAddresses()) {
    console.log(`LAN:   http://${address}:${port}`);
  }
  console.log("WebSocket: /ws");
});

process.on("SIGINT", () => {
  wss.close();
  server.close(() => process.exit(0));
});
