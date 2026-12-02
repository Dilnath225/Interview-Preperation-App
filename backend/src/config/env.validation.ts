import { z } from 'zod';

const databaseUrl = z.string().url().refine(
  value => value.startsWith('postgres://') || value.startsWith('postgresql://'),
  'must use the PostgreSQL protocol'
);

const environmentSchema = z.object({
  NODE_ENV: z.enum(['development', 'test', 'staging', 'production']),
  PORT: z.coerce.number().int().min(1).max(65535),
  CLIENT_URL: z.string().url(),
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
});

export type Environment = z.infer<typeof environmentSchema>;

export function parseEnvironment(values: NodeJS.ProcessEnv): Environment {
  const parsed = environmentSchema.safeParse({
    ...values,
    SMTP_PORT: values.SMTP_PORT ?? '587',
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