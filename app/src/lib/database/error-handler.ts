/**
 * Comprehensive error handling system for database operations
 * Provides custom error types, recovery strategies, and detailed error context
 */

import { dbLogger, LogContext } from './logger';

export enum DatabaseErrorCode {
  // Connection errors
  CONNECTION_FAILED = 'CONNECTION_FAILED',
  CONNECTION_TIMEOUT = 'CONNECTION_TIMEOUT',
  CONNECTION_LOST = 'CONNECTION_LOST',
  
  // Query errors
  QUERY_SYNTAX_ERROR = 'QUERY_SYNTAX_ERROR',
  QUERY_TIMEOUT = 'QUERY_TIMEOUT',
  QUERY_CONSTRAINT_VIOLATION = 'QUERY_CONSTRAINT_VIOLATION',
  
  // Transaction errors
  TRANSACTION_FAILED = 'TRANSACTION_FAILED',
  TRANSACTION_DEADLOCK = 'TRANSACTION_DEADLOCK',
  TRANSACTION_ROLLBACK = 'TRANSACTION_ROLLBACK',
  
  // Data errors
  DATA_CORRUPTION = 'DATA_CORRUPTION',
  DATA_TYPE_MISMATCH = 'DATA_TYPE_MISMATCH',
  DATA_TOO_LARGE = 'DATA_TOO_LARGE',
  
  // Resource errors
  DISK_FULL = 'DISK_FULL',
  MEMORY_EXHAUSTED = 'MEMORY_EXHAUSTED',
  FILE_LOCKED = 'FILE_LOCKED',
  
  // Security errors
  PERMISSION_DENIED = 'PERMISSION_DENIED',
  UNAUTHORIZED_ACCESS = 'UNAUTHORIZED_ACCESS',
  
  // Configuration errors
  INVALID_CONFIG = 'INVALID_CONFIG',
  MISSING_DEPENDENCY = 'MISSING_DEPENDENCY',
  
  // Generic errors
  UNKNOWN_ERROR = 'UNKNOWN_ERROR',
  OPERATION_CANCELLED = 'OPERATION_CANCELLED'
}

export enum ErrorSeverity {
  LOW = 'low',
  MEDIUM = 'medium',
  HIGH = 'high',
  CRITICAL = 'critical'
}

export interface ErrorContext {
  operation?: string;
  query?: string;
  params?: any[];
  transactionId?: string;
  connectionId?: string;
  timestamp?: Date;
  stackTrace?: string;
  metadata?: Record<string, any>;
}

export interface RecoveryStrategy {
  canRecover: boolean;
  maxRetries: number;
  retryDelay: number;
  backoffMultiplier: number;
  recoveryAction?: () => Promise<void>;
}

export class DatabaseError extends Error {
  public readonly code: DatabaseErrorCode;
  public readonly severity: ErrorSeverity;
  public readonly context: ErrorContext;
  public readonly recoveryStrategy: RecoveryStrategy;
  public readonly timestamp: Date;
  public retryCount: number = 0;

  constructor(
    message: string,
    code: DatabaseErrorCode,
    severity: ErrorSeverity = ErrorSeverity.MEDIUM,
    context: ErrorContext = {},
    recoveryStrategy?: Partial<RecoveryStrategy>
  ) {
    super(message);
    this.name = 'DatabaseError';
    this.code = code;
    this.severity = severity;
    this.context = {
      timestamp: new Date(),
      stackTrace: this.stack,
      ...context
    };
    this.timestamp = new Date();
    
    this.recoveryStrategy = {
      canRecover: false,
      maxRetries: 0,
      retryDelay: 1000,
      backoffMultiplier: 2,
      ...recoveryStrategy
    };

    // Log the error immediately
    dbLogger.logError(this, this.context);
  }

  /**
   * Check if this error can be recovered from
   */
  canRecover(): boolean {
    return this.recoveryStrategy.canRecover && this.retryCount < this.recoveryStrategy.maxRetries;
  }

  /**
   * Get the delay before next retry
   */
  getRetryDelay(): number {
    return this.recoveryStrategy.retryDelay * Math.pow(this.recoveryStrategy.backoffMultiplier, this.retryCount);
  }

  /**
   * Increment retry count
   */
  incrementRetry(): void {
    this.retryCount++;
  }

  /**
   * Convert to JSON for serialization
   */
  toJSON(): object {
    return {
      name: this.name,
      message: this.message,
      code: this.code,
      severity: this.severity,
      context: this.context,
      timestamp: this.timestamp,
      retryCount: this.retryCount,
      recoveryStrategy: this.recoveryStrategy
    };
  }
}

export class DatabaseErrorHandler {
  private errorHistory: DatabaseError[] = [];
  private readonly maxHistorySize = 1000;

  /**
   * Handle a database error with appropriate logging and recovery
   */
  async handleError(error: Error | DatabaseError, context: ErrorContext = {}): Promise<DatabaseError> {
    let dbError: DatabaseError;

    if (error instanceof DatabaseError) {
      dbError = error;
    } else {
      dbError = this.createDatabaseError(error, context);
    }

    this.addToHistory(dbError);
    await this.executeRecoveryStrategy(dbError);

    return dbError;
  }

  /**
   * Create a DatabaseError from a generic Error
   */
  private createDatabaseError(error: Error, context: ErrorContext): DatabaseError {
    const code = this.mapErrorToCode(error);
    const severity = this.determineSeverity(error, code);
    const recoveryStrategy = this.getRecoveryStrategy(code);

    return new DatabaseError(
      error.message,
      code,
      severity,
      context,
      recoveryStrategy
    );
  }

  /**
   * Map generic errors to specific database error codes
   */
  private mapErrorToCode(error: Error): DatabaseErrorCode {
    const message = error.message.toLowerCase();

    // Connection errors
    if (message.includes('connection') && message.includes('failed')) {
      return DatabaseErrorCode.CONNECTION_FAILED;
    }
    if (message.includes('timeout')) {
      return DatabaseErrorCode.CONNECTION_TIMEOUT;
    }
    if (message.includes('connection') && message.includes('lost')) {
      return DatabaseErrorCode.CONNECTION_LOST;
    }

    // Query errors
    if (message.includes('syntax error') || message.includes('sql error')) {
      return DatabaseErrorCode.QUERY_SYNTAX_ERROR;
    }
    if (message.includes('constraint')) {
      return DatabaseErrorCode.QUERY_CONSTRAINT_VIOLATION;
    }

    // Transaction errors
    if (message.includes('deadlock')) {
      return DatabaseErrorCode.TRANSACTION_DEADLOCK;
    }
    if (message.includes('transaction') && message.includes('rollback')) {
      return DatabaseErrorCode.TRANSACTION_ROLLBACK;
    }

    // Resource errors
    if (message.includes('disk full') || message.includes('no space')) {
      return DatabaseErrorCode.DISK_FULL;
    }
    if (message.includes('out of memory')) {
      return DatabaseErrorCode.MEMORY_EXHAUSTED;
    }
    if (message.includes('locked') || message.includes('busy')) {
      return DatabaseErrorCode.FILE_LOCKED;
    }

    // Security errors
    if (message.includes('permission denied') || message.includes('access denied')) {
      return DatabaseErrorCode.PERMISSION_DENIED;
    }

    return DatabaseErrorCode.UNKNOWN_ERROR;
  }

  /**
   * Determine error severity based on error type and code
   */
  private determineSeverity(error: Error, code: DatabaseErrorCode): ErrorSeverity {
    switch (code) {
      case DatabaseErrorCode.DATA_CORRUPTION:
      case DatabaseErrorCode.DISK_FULL:
      case DatabaseErrorCode.MEMORY_EXHAUSTED:
        return ErrorSeverity.CRITICAL;

      case DatabaseErrorCode.CONNECTION_FAILED:
      case DatabaseErrorCode.TRANSACTION_DEADLOCK:
      case DatabaseErrorCode.PERMISSION_DENIED:
        return ErrorSeverity.HIGH;

      case DatabaseErrorCode.QUERY_TIMEOUT:
      case DatabaseErrorCode.CONNECTION_TIMEOUT:
      case DatabaseErrorCode.FILE_LOCKED:
        return ErrorSeverity.MEDIUM;

      default:
        return ErrorSeverity.LOW;
    }
  }

  /**
   * Get recovery strategy for specific error codes
   */
  private getRecoveryStrategy(code: DatabaseErrorCode): Partial<RecoveryStrategy> {
    switch (code) {
      case DatabaseErrorCode.CONNECTION_TIMEOUT:
      case DatabaseErrorCode.CONNECTION_LOST:
        return {
          canRecover: true,
          maxRetries: 3,
          retryDelay: 1000,
          backoffMultiplier: 2
        };

      case DatabaseErrorCode.TRANSACTION_DEADLOCK:
        return {
          canRecover: true,
          maxRetries: 5,
          retryDelay: 100,
          backoffMultiplier: 1.5
        };

      case DatabaseErrorCode.FILE_LOCKED:
        return {
          canRecover: true,
          maxRetries: 10,
          retryDelay: 50,
          backoffMultiplier: 1.2
        };

      case DatabaseErrorCode.QUERY_TIMEOUT:
        return {
          canRecover: true,
          maxRetries: 2,
          retryDelay: 2000,
          backoffMultiplier: 2
        };

      default:
        return {
          canRecover: false,
          maxRetries: 0,
          retryDelay: 0,
          backoffMultiplier: 1
        };
    }
  }

  /**
   * Execute recovery strategy for an error
   */
  private async executeRecoveryStrategy(error: DatabaseError): Promise<void> {
    if (error.recoveryStrategy.recoveryAction) {
      try {
        await error.recoveryStrategy.recoveryAction();
        dbLogger.info(`Recovery action executed for error: ${error.code}`, {
          operation: 'error_recovery',
          error: error
        });
      } catch (recoveryError) {
        dbLogger.error(`Recovery action failed for error: ${error.code}`, {
          operation: 'error_recovery_failed',
          error: recoveryError
        });
      }
    }
  }

  /**
   * Add error to history
   */
  private addToHistory(error: DatabaseError): void {
    this.errorHistory.push(error);
    
    if (this.errorHistory.length > this.maxHistorySize) {
      this.errorHistory.shift();
    }
  }

  /**
   * Get error statistics
   */
  getErrorStats(): Record<string, any> {
    const stats = {
      totalErrors: this.errorHistory.length,
      errorsByCode: {} as Record<string, number>,
      errorsBySeverity: {} as Record<string, number>,
      recentErrors: this.errorHistory.slice(-10),
      mostCommonErrors: [] as Array<{ code: string; count: number }>
    };

    // Count errors by code and severity
    this.errorHistory.forEach(error => {
      stats.errorsByCode[error.code] = (stats.errorsByCode[error.code] || 0) + 1;
      stats.errorsBySeverity[error.severity] = (stats.errorsBySeverity[error.severity] || 0) + 1;
    });

    // Get most common errors
    stats.mostCommonErrors = Object.entries(stats.errorsByCode)
      .map(([code, count]) => ({ code, count }))
      .sort((a, b) => b.count - a.count)
      .slice(0, 5);

    return stats;
  }

  /**
   * Clear error history
   */
  clearHistory(): void {
    this.errorHistory = [];
  }

  /**
   * Get errors by code
   */
  getErrorsByCode(code: DatabaseErrorCode): DatabaseError[] {
    return this.errorHistory.filter(error => error.code === code);
  }

  /**
   * Get errors by severity
   */
  getErrorsBySeverity(severity: ErrorSeverity): DatabaseError[] {
    return this.errorHistory.filter(error => error.severity === severity);
  }

  /**
   * Check if there are critical errors in recent history
   */
  hasCriticalErrors(timeWindow: number = 300000): boolean { // 5 minutes default
    const cutoff = new Date(Date.now() - timeWindow);
    return this.errorHistory.some(error => 
      error.severity === ErrorSeverity.CRITICAL && error.timestamp > cutoff
    );
  }
}

// Global error handler instance
export const dbErrorHandler = new DatabaseErrorHandler();

// Utility functions for common error handling patterns
export const handleDatabaseError = async (error: Error, context?: ErrorContext): Promise<DatabaseError> => {
  return dbErrorHandler.handleError(error, context);
};

export const createDatabaseError = (
  message: string,
  code: DatabaseErrorCode,
  severity?: ErrorSeverity,
  context?: ErrorContext
): DatabaseError => {
  return new DatabaseError(message, code, severity, context);
};

export const isRecoverableError = (error: DatabaseError): boolean => {
  return error.canRecover();
};

export const shouldRetry = (error: DatabaseError): boolean => {
  return error.canRecover() && error.retryCount < error.recoveryStrategy.maxRetries;
};