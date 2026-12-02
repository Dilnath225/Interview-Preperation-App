import http from 'http';
import app from './app';
import { ENV } from './config/env';
import { prisma } from './config/prisma';
import { initTelemetrySocket } from './sockets';

const PORT = ENV.PORT;

async function startServer() {
  try {
    // 1. Connect to Database
    await prisma.$connect();
    console.log('✅ Connected to PostgreSQL database via Prisma ORM.');

    // 2. Create HTTP server from Express app
    const httpServer = http.createServer(app);

    // 3. Attach Socket.io Telemetry Layer
    initTelemetrySocket(httpServer);

    // 4. Start listening
    httpServer.listen(PORT, '0.0.0.0', () => {
      console.log(`🚀 AI Mentor Backend running on http://0.0.0.0:${PORT}`);
      console.log(`📡 Health Check: http://0.0.0.0:${PORT}/api/health`);
      console.log(`🔌 WebSocket Telemetry: ws://0.0.0.0:${PORT}`);
    });
  } catch (error) {
    console.error('❌ Failed to start server:', error);
    process.exit(1);
  }
}

startServer();
