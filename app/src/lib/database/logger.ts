/**
 * Comprehensive logging system for database operations
 * Provides structured logging with different levels and contexts
 */

export enum LogLevel {
  DEBUG = 0,
  INFO = 1,
  WARN = 2,
  ERROR = 3,
  FATAL = 4
}

export interface LogContext {
  operation?: string;
  query?: string;
  params?: any[];
  duration?: number;
  rowsAffected?: number;
  transactionId?: string;
  connectionId?: string;
  error?: Error;
  metadata?: Record<string, any>;
}

export interface LogEntry {
  timestamp: Date;
  level: LogLevel;
  message: string;
  context: LogContext;
  source: string;
}

export interface LoggerConfig {
  level: LogLevel;
  enableConsole: boolean;
  enableFile: boolean;
  filePath?: string;
  maxFileSize?: number;
  maxFiles?: number;
  enableStructuredLogging: boolean;
  enablePerformanceLogging: boolean;
}

export class DatabaseLogger {
  private config: LoggerConfig;
  private logBuffer: LogEntry[] = [];
  private readonly maxBufferSize = 1000;

  constructor(config: Partial<LoggerConfig> = {}) {
    this.config = {
      level: LogLevel.INFO,
      enableConsole: true,
      enableFile: false,
      maxFileSize: 10 * 1024 * 1024, // 10MB
      maxFiles: 5,
      enableStructuredLogging: true,
      enablePerformanceLogging: true,
      ...config
    };
  }

  /**
   * Log a debug message
   */
  debug(message: string, context: LogContext = {}): void {
    this.log(LogLevel.DEBUG, message, context);
  }

  /**
   * Log an info message
   */
  info(message: string, context: LogContext = {}): void {
    this.log(LogLevel.INFO, message, context);
  }

  /**
   * Log a warning message
   */
  warn(message: string, context: LogContext = {}): void {
    this.log(LogLevel.WARN, message, context);
  }

  /**
   * Log an error message
   */
  error(message: string, context: LogContext = {}): void {
    this.log(LogLevel.ERROR, message, context);
  }

  /**
   * Log a fatal error message
   */
  fatal(message: string, context: LogContext = {}): void {
    this.log(LogLevel.FATAL, message, context);
  }

  /**
   * Log query execution
   */
  logQuery(query: string, params: any[] = [], duration?: number, rowsAffected?: number): void {
    const context: LogContext = {
      operation: 'query',
      query: this.sanitizeQuery(query),
      params: this.sanitizeParams(params),
      duration,
      rowsAffected
    };

    if (duration !== undefined && this.config.enablePerformanceLogging) {
      if (duration > 1000) {
        this.warn(`Slow query detected (${duration}ms)`, context);
      } else {
        this.debug(`Query executed (${duration}ms)`, context);
      }
    } else {
      this.debug('Query executed', context);
    }
  }

  /**
   * Log transaction operations
   */
  logTransaction(operation: string, transactionId: string, context: LogContext = {}): void {
    this.info(`Transaction ${operation}`, {
      ...context,
      operation: `transaction_${operation}`,
      transactionId
    });
  }

  /**
   * Log connection events
   */
  logConnection(event: string, connectionId: string, context: LogContext = {}): void {
    this.info(`Connection ${event}`, {
      ...context,
      operation: `connection_${event}`,
      connectionId
    });
  }

  /**
   * Log performance metrics
   */
  logPerformance(operation: string, metrics: Record<string, number>): void {
    if (!this.config.enablePerformanceLogging) return;

    this.info(`Performance metrics for ${operation}`, {
      operation: 'performance',
      metadata: metrics
    });
  }

  /**
   * Log database errors with full context
   */
  logError(error: Error, context: LogContext = {}): void {
    this.error(error.message, {
      ...context,
      error,
      metadata: {
        stack: error.stack,
        name: error.name,
        ...context.metadata
      }
    });
  }

  /**
   * Core logging method
   */
  private log(level: LogLevel, message: string, context: LogContext): void {
    if (level < this.config.level) return;

    const entry: LogEntry = {
      timestamp: new Date(),
      level,
      message,
      context,
      source: 'database'
    };

    this.addToBuffer(entry);

    if (this.config.enableConsole) {
      this.logToConsole(entry);
    }

    if (this.config.enableFile && this.config.filePath) {
      this.logToFile(entry);
    }
  }

  /**
   * Add log entry to buffer
   */
  private addToBuffer(entry: LogEntry): void {
    this.logBuffer.push(entry);
    
    if (this.logBuffer.length > this.maxBufferSize) {
      this.logBuffer.shift();
    }
  }

  /**
   * Log to console with appropriate formatting
   */
  private logToConsole(entry: LogEntry): void {
    const timestamp = entry.timestamp.toISOString();
    const levelName = LogLevel[entry.level];
    const prefix = `[${timestamp}] [${levelName}] [DB]`;

    let output = `${prefix} ${entry.message}`;

    if (this.config.enableStructuredLogging && Object.keys(entry.context).length > 0) {
      output += `\n  Context: ${JSON.stringify(entry.context, null, 2)}`;
    }

    switch (entry.level) {
      case LogLevel.DEBUG:
        console.debug(output);
        break;
      case LogLevel.INFO:
        console.info(output);
        break;
      case LogLevel.WARN:
        console.warn(output);
        break;
      case LogLevel.ERROR:
      case LogLevel.FATAL:
        console.error(output);
        break;
    }
  }

  /**
   * Log to file (placeholder - would need fs implementation)
   */
  private logToFile(entry: LogEntry): void {
    // File logging would be implemented here
    // For now, we'll just store in buffer
    // In a real implementation, this would write to rotating log files
  }

  /**
   * Sanitize SQL query for logging (remove sensitive data)
   */
  private sanitizeQuery(query: string): string {
    // Remove potential sensitive data patterns
    return query
      .replace(/password\s*=\s*'[^']*'/gi, "password='***'")
      .replace(/token\s*=\s*'[^']*'/gi, "token='***'")
      .replace(/secret\s*=\s*'[^']*'/gi, "secret='***'");
  }

  /**
   * Sanitize parameters for logging
   */
  private sanitizeParams(params: any[]): any[] {
    return params.map(param => {
      if (typeof param === 'string' && param.length > 100) {
        return param.substring(0, 100) + '...';
      }
      return param;
    });
  }

  /**
   * Get recent log entries
   */
  getRecentLogs(count: number = 100): LogEntry[] {
    return this.logBuffer.slice(-count);
  }

  /**
   * Get logs by level
   */
  getLogsByLevel(level: LogLevel): LogEntry[] {
    return this.logBuffer.filter(entry => entry.level === level);
  }

  /**
   * Get logs by operation
   */
  getLogsByOperation(operation: string): LogEntry[] {
    return this.logBuffer.filter(entry => entry.context.operation === operation);
  }

  /**
   * Clear log buffer
   */
  clearBuffer(): void {
    this.logBuffer = [];
  }

  /**
   * Update logger configuration
   */
  updateConfig(config: Partial<LoggerConfig>): void {
    this.config = { ...this.config, ...config };
  }

  /**
   * Get current configuration
   */
  getConfig(): LoggerConfig {
    return { ...this.config };
  }

  /**
   * Export logs as JSON
   */
  exportLogs(): string {
    return JSON.stringify(this.logBuffer, null, 2);
  }
}

// Global logger instance
export const dbLogger = new DatabaseLogger();

// Convenience functions for common logging patterns
export const logQuery = (query: string, params?: any[], duration?: number, rowsAffected?: number) => {
  dbLogger.logQuery(query, params, duration, rowsAffected);
};

export const logError = (error: Error, context?: LogContext) => {
  dbLogger.logError(error, context);
};

export const logTransaction = (operation: string, transactionId: string, context?: LogContext) => {
  dbLogger.logTransaction(operation, transactionId, context);
};

export const logConnection = (event: string, connectionId: string, context?: LogContext) => {
  dbLogger.logConnection(event, connectionId, context);
};

export const logPerformance = (operation: string, metrics: Record<string, number>) => {
  dbLogger.logPerformance(operation, metrics);
};