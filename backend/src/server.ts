import './tracing';
import http from 'http';
import app from './app';
import { ENV } from './config/env';
import { prisma } from './config/prisma';
import { initTelemetrySocket } from './sockets';

const PORT = Number(ENV.PORT) || 5000;

async function connectDatabaseWithRetry(retries = 5, delayMs = 3000) {
  for (let attempt = 1; attempt <= retries; attempt++) {
    try {
      await prisma.$connect();
      console.log('✅ Connected to PostgreSQL database via Prisma ORM.');
      return;
    } catch (error) {
      console.error(`⚠️ Database connection attempt ${attempt}/${retries} failed:`, error);
      if (attempt < retries) {
        await new Promise((res) => setTimeout(res, delayMs));
      }
    }
  }
}

async function startServer() {
  try {
    // 1. Create HTTP server from Express app
    const httpServer = http.createServer(app);

    // 2. Attach Socket.io Telemetry Layer
    initTelemetrySocket(httpServer);

    // 3. Bind to 0.0.0.0:$PORT immediately so Cloud Run startup probe succeeds without timeout
    httpServer.listen(PORT, '0.0.0.0', () => {
      console.log(`🚀 AI Mentor Backend running on http://0.0.0.0:${PORT}`);
      console.log(`📡 Health Check: http://0.0.0.0:${PORT}/api/health`);
      console.log(`🔌 WebSocket Telemetry: ws://0.0.0.0:${PORT}`);

      // 4. Warm up database connection asynchronously
      connectDatabaseWithRetry().catch((err) => {
        console.error('❌ Database warmup error:', err);
      });
    });
  } catch (error) {
    console.error('❌ Failed to start server:', error);
    process.exit(1);
  }
}

startServer();
