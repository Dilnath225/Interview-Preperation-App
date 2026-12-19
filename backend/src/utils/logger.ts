import winston from 'winston';
import { ENV } from '../config/env';
import { getActiveTraceContext } from '../tracing';

const enumerateErrorFormat = winston.format((info) => {
  if (info instanceof Error) {
    Object.assign(info, { message: info.stack });
  }
  const traceCtx = getActiveTraceContext();
  if (traceCtx) {
    info.trace_id = traceCtx.traceId;
    info.span_id = traceCtx.spanId;
  }
  return info;
});

export const logger = winston.createLogger({
  level: ENV.NODE_ENV === 'development' ? 'debug' : 'info',
  format: winston.format.combine(
    enumerateErrorFormat(),
    ENV.NODE_ENV === 'development' ? winston.format.colorize() : winston.format.uncolorize(),
    winston.format.splat(),
    winston.format.printf(({ level, message, trace_id, span_id }) =>
      trace_id
        ? `${level}: ${message} {"trace_id":"${trace_id}","span_id":"${span_id}"}`
        : `${level}: ${message}`
    )
  ),
  transports: [
    new winston.transports.Console({
      stderrLevels: ['error'],
    }),
  ],
});
