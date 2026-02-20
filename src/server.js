const crypto = require("crypto");
const express = require("express");
const http = require("http");
const jwt = require("jsonwebtoken");
const { WebSocketServer } = require("ws");
require("dotenv").config();

const app = express();
app.use(express.json());

const port = Number(process.env.PORT || 8080);
const jwtSecret = process.env.JWT_SECRET || "dev-secret";

const rooms = new Map();

function signToken(username) {
  return jwt.sign({ sub: username }, jwtSecret, { expiresIn: "12h" });
}

function getRoom(name) {
  if (!rooms.has(name)) {
    rooms.set(name, new Set());
  }
  return rooms.get(name);
}

function broadcast(room, payload) {
  const body = JSON.stringify(payload);
  for (const client of room) {
    if (client.readyState === 1) {
      client.send(body);
    }
  }
}

app.get("/health", (_req, res) => {
  res.json({ status: "ok", uptime: process.uptime() });
});

app.post("/auth/token", (req, res) => {
  const username = String(req.body.username || "").trim();
  if (!username) {
    return res.status(400).json({ detail: "username is required" });
  }
  return res.json({ access_token: signToken(username), token_type: "bearer" });
});

const server = http.createServer(app);
const wss = new WebSocketServer({ server, path: "/ws" });

wss.on("connection", (socket, request) => {
  const reqUrl = new URL(request.url, `http://${request.headers.host}`);
  const token = reqUrl.searchParams.get("token");
  const roomName = reqUrl.searchParams.get("room") || "general";

  if (!token) {
    socket.close(1008, "token required");
    return;
  }

  let user;
  try {
    user = jwt.verify(token, jwtSecret).sub;
  } catch {
    socket.close(1008, "invalid token");
    return;
  }

  const room = getRoom(roomName);
  socket.id = crypto.randomUUID();
  socket.user = user;
  socket.roomName = roomName;
  room.add(socket);

  broadcast(room, { type: "presence", room: roomName, user, state: "joined" });

  socket.on("message", (raw) => {
    const text = String(raw || "").trim();
    if (!text) {
      return;
    }
    broadcast(room, {
      type: "message",
      room: roomName,
      user,
      text,
      at: new Date().toISOString(),
    });
  });

  socket.on("close", () => {
    room.delete(socket);
    broadcast(room, { type: "presence", room: roomName, user, state: "left" });
    if (room.size === 0) {
      rooms.delete(roomName);
    }
  });
});

if (require.main === module) {
  server.listen(port, () => {
    // eslint-disable-next-line no-console
    console.log(`chat server running on :${port}`);
  });
}

module.exports = { app, server, signToken };