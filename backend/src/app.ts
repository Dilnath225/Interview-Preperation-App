import express, { Application, Request, Response } from 'express';
import cors from 'cors';
import path from 'path';
import { errorHandler } from './middlewares/error.middleware';

import authRoutes from './routes/auth.routes';
import userRoutes from './routes/user.routes';
import interviewRoutes from './routes/interview.routes';
import codingRoutes from './routes/coding.routes';
import resumeRoutes from './routes/resume.routes';
import chatRoutes from './routes/chat.routes';
import certificateRoutes from './routes/certificate.routes';
import companyRoutes from './routes/company.routes';
import jobRoutes from './routes/job.routes';
import adminRoutes from './routes/admin.routes';
import telemetryRoutes from './routes/telemetry.routes';

import helmet from 'helmet';
import rateLimit from 'express-rate-limit';
import { ENV } from './config/env';
import { metricsMiddleware, metricsHandler } from './middlewares/metrics.middleware';
import { getActiveTraceContext } from './tracing';

const app: Application = express();

// Trust reverse proxy (Cloudflare Tunnel, Nginx, Kubernetes ingress)
app.set('trust proxy', 1);

// Middlewares
app.use(
  cors({
    origin: (origin, callback) => {
      callback(null, origin || true);
    },
    credentials: true,
    methods: ['GET', 'POST', 'PUT', 'PATCH', 'DELETE', 'OPTIONS'],
    allowedHeaders: ['Content-Type', 'Authorization', 'X-Requested-With', 'Accept', 'Bypass-Tunnel-Reminder'],
  })
);

// Security Middlewares
app.use(helmet({
  crossOriginResourcePolicy: { policy: "cross-origin" },
  crossOriginOpenerPolicy: { policy: "unsafe-none" },
}));

const limiter = rateLimit({
  windowMs: 15 * 60 * 1000, // 15 minutes
  max: 3000, // Generous limit for real-time interview sessions
  skip: (req: Request) => req.path.includes('gaze-detection'),
  validate: { xForwardedForHeader: false },
  message: 'Too many requests from this IP, please try again after 15 minutes',
});
app.use('/api', limiter);

app.use(express.json({ limit: '10mb' }));
app.use(express.urlencoded({ extended: true, limit: '10mb' }));

// Static uploads directory
app.use('/uploads', express.static(path.resolve(process.cwd(), ENV.UPLOADS_DIR)));

// Prometheus metrics endpoint (exposed before auth/rate-limiting for internal scraping)
app.get('/metrics', metricsHandler);
app.use(metricsMiddleware);

// Attach OpenTelemetry X-Trace-Id header when distributed tracing is active
app.use((_req: Request, res: Response, next) => {
  const traceCtx = getActiveTraceContext();
  if (traceCtx) {
    res.setHeader('X-Trace-Id', traceCtx.traceId);
  }
  next();
});

// Health check endpoint
app.get('/api/health', (req: Request, res: Response) => {
  return res.status(200).json({
    status: 'online',
    timestamp: new Date().toISOString(),
    service: 'AI Mentor Backend API',
    version: '1.0.0',
  });
});

// API Routes
app.use('/api/auth', authRoutes);
app.use('/api/user', userRoutes);
app.use('/api/interviews', interviewRoutes);
app.use('/api/coding', codingRoutes);
app.use('/api/resume', resumeRoutes);
app.use('/api/chat', chatRoutes);
app.use('/api/certificates', certificateRoutes);
app.use('/api/company', companyRoutes);
app.use('/api/jobs', jobRoutes);
app.use('/api/admin', adminRoutes);
app.use('/api/telemetry', telemetryRoutes);

// 404 Handler
app.use((req: Request, res: Response) => {
  return res.status(404).json({
    success: false,
    message: `Endpoint ${req.method} ${req.originalUrl} not found.`,
  });
});

// Global Error Handler
app.use(errorHandler);

export default app;
