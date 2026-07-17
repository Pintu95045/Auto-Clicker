const path = require('path');
const express = require('express');
const defaultWorkflow = require('../config/defaultWorkflow');
const { validateWorkflow } = require('../config/schema');
const { RunManager } = require('../core/runManager');

const app = express();
const runManager = new RunManager();
const PORT = process.env.PORT || 3000;

app.use(express.json({ limit: '1mb' }));
app.use(express.static(path.join(__dirname, '../public')));

app.get('/api/template', (_req, res) => {
  res.json(defaultWorkflow);
});

app.get('/api/status', (_req, res) => {
  res.json(runManager.getState());
});

app.post('/api/run', async (req, res) => {
  try {
    if (runManager.status === 'running') {
      return res.status(409).json({ error: 'A run is already in progress' });
    }

    validateWorkflow(req.body);
    res.json({ message: 'Run started' });
    runManager.start(req.body).catch(() => {});
  } catch (error) {
    res.status(400).json({ error: error.message });
  }
});

app.post('/api/stop', async (_req, res) => {
  const state = await runManager.stop();
  res.json(state);
});

app.get('/api/logs/stream', (req, res) => {
  res.setHeader('Content-Type', 'text/event-stream');
  res.setHeader('Cache-Control', 'no-cache');
  res.setHeader('Connection', 'keep-alive');
  res.flushHeaders();

  for (const entry of runManager.logs) {
    res.write(`data: ${JSON.stringify(entry)}\n\n`);
  }

  const onLog = (entry) => {
    res.write(`data: ${JSON.stringify(entry)}\n\n`);
  };

  const onDone = (state) => {
    res.write(`event: done\ndata: ${JSON.stringify(state)}\n\n`);
  };

  runManager.on('log', onLog);
  runManager.on('done', onDone);

  req.on('close', () => {
    runManager.off('log', onLog);
    runManager.off('done', onDone);
  });
});

app.listen(PORT, () => {
  console.log(`Auto-Clicker UI running at http://localhost:${PORT}`);
});
