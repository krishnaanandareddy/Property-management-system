import express from 'express';
import cors from 'cors';
import dotenv from 'dotenv';
import pmsRouter from './routes/pms.js';

dotenv.config();

const app = express();
const PORT = process.env.PORT || 5001;

// Middlewares
app.use(cors({ origin: '*' }));
app.use(express.json());

// Healthcheck Route
app.get('/api/health', (req, res) => {
  res.json({
    status: 'online',
    service: 'Hotel Vihari Grand PMS Core Engine',
    timestamp: new Date().toISOString(),
  });
});

// API Routes
app.use('/api/v1/pms', pmsRouter);

// Start Server
app.listen(PORT, () => {
  console.log(`
  ════════════════════════════════════════════════════════════
  🏨 Hotel Vihari Grand PMS Backend Server Running
  🔊 Listening on: http://localhost:${PORT}
  🚀 API Healthcheck: http://localhost:${PORT}/api/health
  ════════════════════════════════════════════════════════════
  `);
});
