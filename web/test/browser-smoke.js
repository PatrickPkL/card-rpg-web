import assert from "node:assert/strict";
import WebSocket from "ws";

const debugPort = Number(process.env.CHROME_DEBUG_PORT || 9223);
const appUrl = process.env.APP_URL || "http://127.0.0.1:3210/";

function sleep(ms) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

async function pageTarget() {
  for (let attempt = 0; attempt < 40; attempt += 1) {
    try {
      const targets = await fetch(`http://127.0.0.1:${debugPort}/json/list`).then((response) => response.json());
      const page = targets.find((target) => target.type === "page" && target.webSocketDebuggerUrl);
      if (page) return page;
    } catch {
      await sleep(250);
    }
  }
  throw new Error("Chrome DevTools não encontrado.");
}

const target = await pageTarget();
const socket = new WebSocket(target.webSocketDebuggerUrl);
await new Promise((resolve, reject) => {
  socket.once("open", resolve);
  socket.once("error", reject);
});

let requestId = 0;
const pending = new Map();
const exceptions = [];
socket.on("message", (buffer) => {
  const message = JSON.parse(buffer.toString("utf8"));
  if (message.id && pending.has(message.id)) {
    const { resolve, reject } = pending.get(message.id);
    pending.delete(message.id);
    if (message.error) reject(new Error(message.error.message));
    else resolve(message.result);
    return;
  }
  if (message.method === "Runtime.exceptionThrown") {
    exceptions.push(message.params.exceptionDetails.text);
  }
  if (message.method === "Log.entryAdded" && message.params.entry.level === "error") {
    exceptions.push(message.params.entry.text);
  }
});

function send(method, params = {}) {
  const id = ++requestId;
  return new Promise((resolve, reject) => {
    pending.set(id, { resolve, reject });
    socket.send(JSON.stringify({ id, method, params }));
  });
}

async function evaluate(expression) {
  const result = await send("Runtime.evaluate", {
    expression,
    awaitPromise: true,
    returnByValue: true,
  });
  if (result.exceptionDetails) {
    throw new Error(result.exceptionDetails.exception?.description || result.exceptionDetails.text);
  }
  return result.result.value;
}

async function waitFor(expression, label) {
  for (let attempt = 0; attempt < 60; attempt += 1) {
    if (await evaluate(expression)) return;
    await sleep(100);
  }
  throw new Error(`Timeout aguardando ${label}.`);
}

await send("Runtime.enable");
await send("Log.enable");
await send("Page.enable");
await send("Page.navigate", { url: appUrl });
await waitFor("document.querySelectorAll('button').length > 0 && document.body.innerText.includes('Nova corrida')", "menu inicial");
assert.equal(await evaluate("document.querySelector('h1').textContent.includes('Crônicas')"), true);

assert.equal(
  await evaluate(
    `(() => { const button = [...document.querySelectorAll("button")].find((item) => item.textContent.includes("Nova corrida")); if (!button) return false; button.click(); return true; })()`,
  ),
  true,
);
await waitFor("document.querySelectorAll('.class-card').length === 6", "seletor de classes");
await evaluate("document.querySelector('.class-card').click()");
await waitFor("Boolean(document.querySelector('.map-grid'))", "mapa");
assert.equal(await evaluate("document.querySelectorAll('.map-node.reachable').length > 0"), true);
assert.equal(await evaluate("document.body.innerText.includes('Guerreiro') || document.body.innerText.includes('Mago') || document.body.innerText.includes('Ladino')"), true);

await evaluate(
  `(() => { const node = [...document.querySelectorAll(".map-node.reachable")].find((item) => !item.disabled); if (!node) return false; node.click(); return true; })()`,
);
await waitFor("Boolean(document.querySelector('.enemy-row .enemy'))", "combate");
assert.equal(await evaluate("document.querySelectorAll('.hand-row .card').length > 0"), true);
await evaluate(
  `(() => { const card = [...document.querySelectorAll(".hand-row .card")].find((item) => !item.disabled); if (!card) return false; card.click(); return true; })()`,
);
await sleep(250);
const afterCard = await evaluate("document.body.innerText");
assert.equal(afterCard.includes("Registro de combate"), true);
await evaluate(
  `(() => { const button = [...document.querySelectorAll("button")].find((item) => item.textContent.includes("Encerrar turno")); if (!button) return false; button.click(); return true; })()`,
);
await sleep(350);
assert.equal(await evaluate("document.body.innerText.includes('Diário') || document.body.innerText.includes('Registro de combate')"), true);

await send("Page.navigate", { url: appUrl });
await waitFor("document.body.innerText.includes('Multijogador')", "menu para multiplayer");
await evaluate(
  `(() => { const button = [...document.querySelectorAll("button")].find((item) => item.textContent.trim() === "Multijogador"); if (!button) return false; button.click(); return true; })()`,
);
await waitFor("document.body.innerText.includes('Local / Hotseat')", "tela multiplayer");
await evaluate(
  `(() => { const button = [...document.querySelectorAll("button")].find((item) => item.textContent.includes("Local / Hotseat")); if (!button) return false; button.click(); return true; })()`,
);
await waitFor("document.body.innerText.includes('Iniciar partida local')", "setup local");
await evaluate(
  `(() => { const button = [...document.querySelectorAll("button")].find((item) => item.textContent.includes("Iniciar partida local")); if (!button) return false; button.click(); return true; })()`,
);
await waitFor("document.querySelectorAll('.mp-player').length === 2", "jogadores locais");
assert.equal(await evaluate("document.querySelectorAll('.mp-card').length > 0"), true);
await evaluate(
  `(() => { const card = [...document.querySelectorAll(".mp-card")].find((item) => !item.disabled); if (!card) return false; card.click(); return true; })()`,
);
await sleep(250);
assert.equal(await evaluate("document.body.innerText.includes('Registro')"), true);
await evaluate(
  `(() => { const button = [...document.querySelectorAll("button")].find((item) => item.textContent.includes("Encerrar turno")); if (!button) return false; button.click(); return true; })()`,
);
await sleep(250);
assert.equal(await evaluate("document.body.innerText.includes('Aguarde sua vez') || document.body.innerText.includes('Sua vez')"), true);

if (exceptions.length) throw new Error(`Erros no navegador:\n${exceptions.join("\n")}`);

socket.close();
console.log("Browser smoke solo + multiplayer local: OK");
