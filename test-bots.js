"use strict";

// Square Stack - test local pentru maximum 5 clienti multiplayer.
// URL-ul se seteaza prin SQUARE_TEST_SERVER_URL (GitHub Secret sau variabila locala).
// Nu modifica blocuri, nu trimite mesaje si se opreste automat dupa 30 secunde.

const WebSocket = require("ws");
const crypto = require("node:crypto");

const BASE_URL = (process.env.SQUARE_TEST_SERVER_URL || "http://127.0.0.1:3000").replace(/\/$/, "");
const parsedUrl = new URL(BASE_URL);
if (parsedUrl.protocol !== "https:" && parsedUrl.hostname !== "127.0.0.1" && parsedUrl.hostname !== "localhost") {
  throw new Error("Serverul de test trebuie sa foloseasca HTTPS.");
}
if (parsedUrl.protocol !== "https:" && parsedUrl.protocol !== "http:") {
  throw new Error("Adresa serverului nu este valida.");
}
const SERVER = BASE_URL;
const WS_SERVER = BASE_URL.replace(/^https:/, "wss:").replace(/^http:/, "ws:");
const ROOM = "BOTTEST";
const BOT_COUNT = Math.min(5, Math.max(1, Number(process.env.BOT_COUNT) || 5));
const TEST_DURATION_MS = 30_000;
const CONNECT_DELAY_MS = 1_500;

const sockets = [];
let stopping = false;

const sleep = ms => new Promise(resolve => setTimeout(resolve, ms));

async function createTestAccount(index) {
  const suffix = crypto.randomBytes(5).toString("hex");
  const name = "BotTest" + suffix + index;
  const password = crypto.randomBytes(24).toString("hex");

  const response = await fetch(SERVER + "/api/account", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ action: "register", name, password })
  });

  const result = await response.json();
  if (!response.ok || !result.token) {
    throw new Error(result.error || "Nu s-a putut crea contul de test.");
  }
  return { name, token: result.token };
}

function connectBot(account) {
  return new Promise((resolve, reject) => {
    const socket = new WebSocket(WS_SERVER);
    let joined = false;

    const timeout = setTimeout(() => {
      if (!joined) {
        socket.terminate();
        reject(new Error("Serverul nu a confirmat conectarea pentru " + account.name));
      }
    }, 10_000);

    socket.on("open", () => {
      socket.send(JSON.stringify({
        type: "join",
        token: account.token,
        room: ROOM
      }));
    });

    socket.on("message", raw => {
      let message;
      try {
        message = JSON.parse(raw.toString());
      } catch {
        return;
      }

      if (message.type === "joined" && !joined) {
        joined = true;
        clearTimeout(timeout);
        sockets.push(socket);
        console.log("Conectat: " + account.name);
        resolve(socket);
      } else if (message.type === "error" && !joined) {
        clearTimeout(timeout);
        reject(new Error(message.message || "Conectare respinsa."));
        socket.close();
      }
    });

    socket.on("error", error => {
      clearTimeout(timeout);
      if (!joined) reject(error);
    });

    socket.on("close", () => clearTimeout(timeout));
  });
}

async function stopAll() {
  if (stopping) return;
  stopping = true;
  for (const socket of sockets) {
    if (socket.readyState === WebSocket.OPEN ||
        socket.readyState === WebSocket.CONNECTING) {
      socket.close();
    }
  }
  await sleep(300);
  for (const socket of sockets) {
    if (socket.readyState !== WebSocket.CLOSED) socket.terminate();
  }
  console.log("Test oprit. Clientii de test au fost deconectati.");
}

async function main() {
  console.log("Test local Square Stack: maximum " + BOT_COUNT + " clienti.");
  console.log("Server de test: " + SERVER);
  console.log("Lume de test: " + ROOM);

  try {
    for (let i = 0; i < BOT_COUNT; i++) {
      const account = await createTestAccount(i);
      await connectBot(account);
      await sleep(CONNECT_DELAY_MS);
    }

    console.log("Toti clientii s-au conectat. Testul dureaza 30 secunde.");

    const movementTimer = setInterval(() => {
      sockets.forEach((socket, index) => {
        if (socket.readyState === WebSocket.OPEN) {
          socket.send(JSON.stringify({
            type: "move",
            position: { x: index * 2, y: 10, z: 0 },
            yaw: 0
          }));
        }
      });
    }, 1_000);

    await sleep(TEST_DURATION_MS);
    clearInterval(movementTimer);
  } finally {
    await stopAll();
  }
}

process.on("SIGINT", () => {
  stopAll().finally(() => process.exit(0));
});

main().catch(error => {
  console.error("Test esuat:", error.message);
  stopAll().finally(() => process.exitCode = 1);
});
