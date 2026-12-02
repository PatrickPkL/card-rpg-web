import assert from "node:assert/strict";
import WebSocket from "ws";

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

a.send({ type: "action", action: { type: "play_card", hand_index: 0, target_index: 0 } });
await a.next((message) => message.type === "result" && message.ok);
a.send({ type: "action", action: { type: "end_turn" } });
await b.next(
  (message) =>
    message.type === "state" &&
    message.snapshot.state.status === "playing" &&
    message.snapshot.state.active_index === 1,
);

a.ws.close();
b.ws.close();
console.log("WebSocket multiplayer smoke: OK");
