# Realtime Chat App

WebSocket chat backend with JWT auth and room-based presence/messaging.

## Features
- HTTP token endpoint: `POST /auth/token`
- WebSocket endpoint: `/ws?token=<jwt>&room=<name>`
- Presence events (`joined`/`left`) and broadcast messages
- Dockerized local run
- Node test for token signing

## Quick start
```bash
cp .env.example .env
npm install
npm start
```

## API
- `GET /health`
- `POST /auth/token` with `{ "username": "alice" }`

## WebSocket flow
1. Get token from `/auth/token`
2. Connect to `/ws?token=...&room=general`
3. Send plain text frames
4. Receive JSON events

## Test
```bash
npm test
```