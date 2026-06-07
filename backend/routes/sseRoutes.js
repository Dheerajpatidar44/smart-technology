const express = require('express');
const router = express.Router();

const clients = new Map();

router.get('/events', (req, res) => {
  const userId = req.query.userId;
  if (!userId) return res.status(400).send('userId required');

  res.setHeader('Content-Type', 'text/event-stream');
  res.setHeader('Cache-Control', 'no-cache');
  res.setHeader('Connection', 'keep-alive');
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.flushHeaders();

  // Send initial connection message
  res.write(`:ok\n\n`);

  clients.set(userId, res);
  console.log(`✅ SSE client connected: ${userId}`);

  // Send heartbeat every 30 seconds to keep connection alive
  const heartbeat = setInterval(() => {
    res.write(`:heartbeat\n\n`);
  }, 30000);

  req.on('close', () => {
    clearInterval(heartbeat);
    clients.delete(userId);
    console.log(`❌ SSE client disconnected: ${userId}`);
  });
});

function sendToUser(userId, event, data) {
  const client = clients.get(userId);
  if (client) {
    client.write(`event: ${event}\n`);
    client.write(`data: ${JSON.stringify(data)}\n\n`);
  }
}

module.exports = { router, sendToUser };
