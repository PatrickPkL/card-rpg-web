import assert from "node:assert/strict";
import WebSocket from "ws";
import { MULTIPLAYER_CARDS } from "../shared/data/multiplayer.js";

const url = process.env.WS_URL || "ws://localhost:3000/ws";

function client() {
  const ws = new WebSocket(url);
  const queue = [];
  const waiters = [];
  ws.on("message", (buffer) => {
    const message = JSON.parse(buffer.toString("utf8"));
    const waiter = waiters.shift();
    if (waiter) waiter(message);
    else queue.push(message);
  });
  const next = (predicate = () => true) =>
    new Promise((resolve, reject) => {
      const timer = setTimeout(() => reject(new Error("timeout")), 5000);
      const check = (message) => {
        if (predicate(message)) {
          clearTimeout(timer);
          resolve(message);
          return;
        }
        waiters.unshift(check);
      };
      const queued = queue.findIndex(predicate);
      if (queued >= 0) {
        clearTimeout(timer);
        resolve(queue.splice(queued, 1)[0]);
        return;
      }
      waiters.push(check);
    });
  const send = (payload) => ws.send(JSON.stringify(payload));
  const open = new Promise((resolve) => ws.once("open", resolve));
  return { ws, next, send, open };
}

function isState(status) {
  return (message) => message.type === "state" && message.snapshot.state.status === status;
}

const a = client();
await a.open;
await a.next((message) => message.type === "welcome");
a.send({ type: "create_room", name: "A", classId: "guerreiro", maxPlayers: 2, pvp: false });
const created = await a.next((message) => message.type === "room_created");
assert.ok(created.code);
assert.ok(created.token, "host receives a private reconnect token");
const lobbyA = await a.next(isState("lobby"));
assert.equal(lobbyA.snapshot.state.players.length, 1);

const b = client();
await b.open;
await b.next((message) => message.type === "welcome");
b.send({ type: "join_room", code: created.code, name: "B", classId: "mago" });
await b.next((message) => message.type === "room_joined");
const lobbyB = await b.next(isState("lobby"));
assert.equal(lobbyB.snapshot.state.players.length, 2);

a.send({ type: "set_ready", ready: true });
b.send({ type: "set_ready", ready: true });
await a.next(
  (message) =>
    message.type === "state" &&
    message.snapshot.state.players.every((player) => player.ready),
);
a.send({ type: "start_game" });
const playing = await a.next(isState("playing"));
assert.equal(playing.snapshot.state.turn, 1);
assert.equal(playing.snapshot.state.players[0].hand.length, 3);
assert.equal(playing.snapshot.state.players[1].hand.length, 0);
assert.notEqual(playing.snapshot.state.players[0].draw_pile, playing.snapshot.state.players[1].draw_pile);

const attackIndex = playing.snapshot.state.players[0].hand.findIndex((cardId) => MULTIPLAYER_CARDS[cardId]?.damage);
assert.ok(attackIndex >= 0, "host opening hand has a damage card");
a.send({ type: "action", action: { type: "play_card", hand_index: attackIndex, target_index: 0, rhythm_bonus: 1 } });
const rhythmAction = await a.next((message) => message.type === "result" && message.ok);
assert.ok(rhythmAction.messages.some((message) => message.includes("Ritmo perfeito")));
a.send({ type: "action", action: { type: "end_turn" } });
await b.next(
  (message) =>
    message.type === "state" &&
    message.snapshot.state.status === "playing" &&
    message.snapshot.state.active_index === 1,
);

const aClosed = new Promise((resolve) => a.ws.once("close", resolve));
a.ws.close();
await aClosed;
const reconnectedA = client();
await reconnectedA.open;
await reconnectedA.next((message) => message.type === "welcome");
reconnectedA.send({ type: "reconnect_room", code: created.code, token: created.token });
const reconnected = await reconnectedA.next((message) => message.type === "room_reconnected");
assert.equal(reconnected.index, 0);
const restored = await reconnectedA.next(isState("playing"));
assert.equal(restored.snapshot.state.players[0].connected, true);

reconnectedA.ws.close();
b.ws.close();
console.log("WebSocket multiplayer smoke: OK");
