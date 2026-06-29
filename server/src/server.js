const express = require('express');
const http = require('node:http');
const cors = require('cors');
const helmet = require('helmet');
const morgan = require('morgan');
const config = require('./config');
const { initDb, closeDb } = require('./db');
const { setupSockets } = require('./sockets');
const { flushAll } = require('./services/canvasState');

const app = express();
const server = http.createServer(app);

app.use(helmet());
app.use(cors({ origin: config.clientOrigin, credentials: true }));
app.use(morgan('dev'));
app.use(express.json({ limit: '10mb' }));

app.use('/api/auth', require('./routes/auth'));
app.use('/api/sessions', require('./routes/sessions'));
app.use('/api/plugins', require('./routes/plugins'));

app.get('/api/health', (req, res) => res.json({ status: 'ok', uptime: process.uptime() }));

initDb();
setupSockets(server, config.clientOrigin);

process.on('SIGTERM', () => { flushAll(); closeDb(); server.close(); process.exit(0); });
process.on('SIGINT', () => { flushAll(); closeDb(); server.close(); process.exit(0); });

server.listen(config.port, config.host, () => {
  console.log(`SketchSync server listening on ${config.host}:${config.port}`);
});
