/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

// -----------------------------------------------------------------------------
// SECURE SAAS PRODUCTION LOGGING INFRASTRUCTURE (Winston Config)
// -----------------------------------------------------------------------------

export interface LogPayload {
  level: 'info' | 'warn' | 'error' | 'debug';
  message: string;
  tenantId?: string;
  userId?: string;
  action?: string;
  error?: Error | any;
  metadata?: Record<string, any>;
  timestamp?: string;
}

// Custom sanitizer preventing leakage of PII (Passwords, Tokens, Birth Dates, SSNs, Credit Cards)
export function sanitizeSensitiveKeys(metadata: Record<string, any> | undefined): Record<string, any> | undefined {
  if (!metadata) return undefined;
  
  const sanitized = { ...metadata };
  const SENSITIVE_KEYS = [
    'password', 'password_hash', 'token', 'auth', 'secret', 'key',
    'ssn', 'credit', 'pan', 'cvv', 'birth_date', 'dob', 'card'
  ];

  for (const key of Object.keys(sanitized)) {
    const lowerKey = key.toLowerCase();
    
    // Check if key is categorized as sensitive data
    if (SENSITIVE_KEYS.some(sk => lowerKey.includes(sk))) {
      sanitized[key] = '[HIDDEN / SENSITIVE_PII_SANITIZED]';
    } else if (typeof sanitized[key] === 'object' && sanitized[key] !== null) {
      // Recurse into nested metadata objects
      sanitized[key] = sanitizeSensitiveKeys(sanitized[key]);
    }
  }

  return sanitized;
}

// Standard structured JSON logging layout mimicking Winston's Custom Formatting pipelines
export class ProductionSaaSLogger {
  private currentLogLevel: 'info' | 'warn' | 'error' | 'debug' = 'info';
  private systemLogsList: any[] = []; // In-memory telemetry buffer for our dashboard feed

  constructor(level: 'info' | 'warn' | 'error' | 'debug' = 'info') {
    this.currentLogLevel = level;
    this.systemLogsList = [];
  }

  setLogLevel(level: 'info' | 'warn' | 'error' | 'debug') {
    this.currentLogLevel = level;
  }

  private shouldLog(level: string): boolean {
    const levelHeuristics = { debug: 0, info: 1, warn: 2, error: 3 };
    const curIndex = levelHeuristics[this.currentLogLevel] ?? 1;
    const reqIndex = levelHeuristics[level as keyof typeof levelHeuristics] ?? 1;
    return reqIndex >= curIndex;
  }

  private writeLog(level: 'info' | 'warn' | 'error' | 'debug', message: string, context?: Partial<LogPayload>) {
    if (!this.shouldLog(level)) return;

    const timestamp = new Date().toISOString();
    const sanitizedMeta = sanitizeSensitiveKeys(context?.metadata);

    const logEntry = {
      timestamp,
      level: level.toUpperCase(),
      message,
      service: 'school-management-saas-api',
      tenantId: context?.tenantId || 'global-system',
      userId: context?.userId || 'anonymous-daemon',
      action: context?.action || 'SYSTEM_CORE',
      ...(sanitizedMeta ? { metadata: sanitizedMeta } : {}),
      ...(context?.error ? { errorStack: context.error.stack || String(context.error) } : {})
    };

    // 1. Output stringified structured JSON (stdout/stderr) for Kubernetes, AWS CloudWatch, Datadog or Loki
    const outputString = JSON.stringify(logEntry);
    if (level === 'error') {
      console.error(outputString);
    } else if (level === 'warn') {
      console.warn(outputString);
    } else {
      console.log(outputString);
    }

    // 2. Track telemetry metric counters (Prometheus counter simulation)
    this.incrementPrometheusMetric(level, context?.action);

    // 3. Accumulate inside telemetry buffer for visual inspect dashboard simulation
    this.systemLogsList.unshift(logEntry);
    if (this.systemLogsList.length > 50) {
      this.systemLogsList.pop(); // Keep queue small and safe
    }
  }

  // API wrappers
  debug(message: string, context?: Partial<LogPayload>) {
    this.writeLog('debug', message, context);
  }

  info(message: string, context?: Partial<LogPayload>) {
    this.writeLog('info', message, context);
  }

  warn(message: string, context?: Partial<LogPayload>) {
    this.writeLog('warn', message, context);
  }

  error(message: string, context?: Partial<LogPayload>) {
    this.writeLog('error', message, context);
  }

  getRecentSystemLogs() {
    return this.systemLogsList;
  }

  // -------------------------------------------------------------------------
  #prometheusMetricsCounters = {
    total_logs_processed: 0,
    service_active_requests: 6,
    error_logs_total: 0,
    auth_failures_total: 0,
    db_execution_milliseconds: 4.8
  };

  private incrementPrometheusMetric(level: string, action?: string) {
    this.#prometheusMetricsCounters.total_logs_processed++;
    if (level === 'error') {
      this.#prometheusMetricsCounters.error_logs_total++;
    }
    if (action === 'AUTHENTICATION_FAILURE') {
      this.#prometheusMetricsCounters.auth_failures_total++;
    }
  }

  getMetricsSnapshot() {
    return {
      ...this.#prometheusMetricsCounters,
      currentTime: new Date().toISOString(),
      clusterCPUUsage: parseFloat((10 + Math.random() * 8).toFixed(2)),
      clusterRAMUsagePct: parseFloat((48.2 + Math.random() * 2).toFixed(1)),
      redisHitRatePct: parseFloat((94.5 + Math.random() * 3).toFixed(2))
    };
  }
}

// Singleton global logger
export const saasLogger = new ProductionSaaSLogger('info');
