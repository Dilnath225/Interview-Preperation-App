import { z } from 'zod';

const databaseUrl = z.string().url().refine(
  value => value.startsWith('postgres://') || value.startsWith('postgresql://'),
  'must use the PostgreSQL protocol'
);

const environmentSchema = z.object({
  NODE_ENV: z.enum(['development', 'test', 'staging', 'production']),
  PORT: z.coerce.number().int().min(1).max(65535),
  DATABASE_URL: databaseUrl,
  DIRECT_URL: databaseUrl,
  JWT_SECRET: z.string().min(32).refine(
    value => !/(replace|placeholder|your[_ -]?jwt)/i.test(value),
    'must not be a placeholder value'
  ),
  JWT_EXPIRES_IN: z.string().regex(
    /^\d+\s*(ms|milliseconds?|s|seconds?|m|minutes?|h|hours?|d|days?|w|weeks?|y|years?)$/i,
    'must be a valid token duration such as 15m or 7d'
  ),
  ML_SERVICE_URL: z.string().url(),
  UPLOADS_DIR: z.string().min(1),
  SUPER_ADMIN_EMAIL: z.string().email(),
  GEMINI_API_KEY: z.string().optional(),
  OPENAI_API_KEY: z.string().optional(),
  SMTP_HOST: z.string().optional(),
  SMTP_PORT: z.coerce.number().int().min(1).max(65535),
  SMTP_USER: z.string().optional(),
  SMTP_PASS: z.string().optional(),
  SMTP_FROM: z.string().optional(),
  OTEL_ENABLED: z.boolean(),
  OTEL_SERVICE_NAME: z.string().min(1),
  OTEL_EXPORTER_OTLP_ENDPOINT: z.string().url(),
});

export type Environment = z.infer<typeof environmentSchema>;

export function parseEnvironment(values: NodeJS.ProcessEnv): Environment {
  const cleanDbUrl = values.DATABASE_URL?.trim();
  const parsed = environmentSchema.safeParse({
    ...values,
    NODE_ENV: values.NODE_ENV?.trim() || 'production',
    PORT: values.PORT?.trim() || '5000',
    DATABASE_URL: cleanDbUrl,
    DIRECT_URL: values.DIRECT_URL?.trim() || cleanDbUrl,
    JWT_SECRET: values.JWT_SECRET?.trim(),
    JWT_EXPIRES_IN: values.JWT_EXPIRES_IN?.trim() || '3650d',
    ML_SERVICE_URL: values.ML_SERVICE_URL?.trim() || 'http://localhost:8001',
    UPLOADS_DIR: values.UPLOADS_DIR?.trim() || './uploads',
    SUPER_ADMIN_EMAIL: values.SUPER_ADMIN_EMAIL?.trim() || 'admin@aimentor.local',
    GEMINI_API_KEY: values.GEMINI_API_KEY?.trim() || undefined,
    OPENAI_API_KEY: values.OPENAI_API_KEY?.trim() || undefined,
    SMTP_HOST: values.SMTP_HOST?.trim() || undefined,
    SMTP_PORT: values.SMTP_PORT?.trim() || '587',
    SMTP_USER: values.SMTP_USER?.trim() || undefined,
    SMTP_PASS: values.SMTP_PASS?.trim() || undefined,
    SMTP_FROM: values.SMTP_FROM?.trim() || undefined,
    OTEL_ENABLED: ['true', '1', 'yes'].includes((values.OTEL_ENABLED || 'false').trim().toLowerCase()),
    OTEL_SERVICE_NAME: values.OTEL_SERVICE_NAME?.trim() || 'ai-mentor-backend',
    OTEL_EXPORTER_OTLP_ENDPOINT: values.OTEL_EXPORTER_OTLP_ENDPOINT?.trim() || 'http://localhost:4318',
  });

  if (!parsed.success) {
    const details = parsed.error.issues
      .map(issue => `${issue.path.join('.')}: ${issue.message}`)
      .join('; ');
    throw new Error(`Invalid environment configuration: ${details}`);
  }

  const smtpConfigured = Boolean(parsed.data.SMTP_USER && parsed.data.SMTP_PASS);
  if (Boolean(parsed.data.SMTP_USER) !== Boolean(parsed.data.SMTP_PASS)) {
    throw new Error('Invalid environment configuration: SMTP_USER and SMTP_PASS must be set together');
  }

  return {
    ...parsed.data,
    SMTP_HOST: parsed.data.SMTP_HOST || (smtpConfigured ? 'smtp.gmail.com' : ''),
    SMTP_FROM: parsed.data.SMTP_FROM || parsed.data.SMTP_USER || 'AI Mentor <no-reply@aimentor.app>',
  };
}