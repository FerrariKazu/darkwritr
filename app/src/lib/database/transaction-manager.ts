import Database from 'better-sqlite3';
import { DatabaseManager, DatabaseError } from './database-manager';
import { PreparedStatementManager, QueryResult } from './prepared-statement-manager';
import { EventEmitter } from 'events';

export interface TransactionOptions {
  isolationLevel?: 'READ_UNCOMMITTED' | 'READ_COMMITTED' | 'REPEATABLE_READ' | 'SERIALIZABLE';
  timeout?: number;
  retryAttempts?: number;
  retryDelay?: number;
  enableSavepoints?: boolean;
}

export interface TransactionContext {
  id: string;
  level: number;
  savepoints: string[];
  startTime: number;
  operations: number;
  readonly: boolean;
}

export interface TransactionResult<T = any> {
  success: boolean;
  result?: T;
  error?: Error;
  duration: number;
  operations: number;
  rollbacks: number;
}

export type TransactionCallback<T = any> = (tx: TransactionExecutor) => Promise<T> | T;

export class TransactionExecutor {
  private context: TransactionContext;
  private stmtManager: PreparedStatementManager;
  private txManager: TransactionManager;

  constructor(
    context: TransactionContext,
    stmtManager: PreparedStatementManager,
    txManager: TransactionManager
  ) {
    this.context = context;
    this.stmtManager = stmtManager;
    this.txManager = txManager;
  }

  get id(): string {
    return this.context.id;
  }

  get level(): number {
    return this.context.level;
  }

  get operations(): number {
    return this.context.operations;
  }

  async query<T = any>(query: string, params: any[] = []): Promise<QueryResult<T>> {
    this.context.operations++;
    return this.stmtManager.executeQuery<T>(query, params);
  }

  async queryAll<T = any>(query: string, params: any[] = []): Promise<QueryResult<T[]>> {
    this.context.operations++;
    return this.stmtManager.executeQueryAll<T>(query, params);
  }

  async update(query: string, params: any[] = []): Promise<QueryResult<Database.RunResult>> {
    if (this.context.readonly) {
      throw new DatabaseError('Cannot perform updates in readonly transaction', 'READONLY_TRANSACTION');
    }
    this.context.operations++;
    return this.stmtManager.executeUpdate(query, params);
  }

  async createSavepoint(name?: string): Promise<string> {
    const savepointName = name || `sp_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
    
    try {
      await this.stmtManager.executeUpdate(`SAVEPOINT ${savepointName}`);
      this.context.savepoints.push(savepointName);
      this.txManager.emit('savepoint-created', { 
        transactionId: this.context.id, 
        savepoint: savepointName 
      });
      return savepointName;
    } catch (error) {
      throw new DatabaseError(
        `Failed to create savepoint: ${error instanceof Error ? error.message : String(error)}`,
        'SAVEPOINT_CREATION_FAILED'
      );
    }
  }

  async rollbackToSavepoint(savepoint: string): Promise<void> {
    if (!this.context.savepoints.includes(savepoint)) {
      throw new DatabaseError(`Savepoint ${savepoint} not found`, 'SAVEPOINT_NOT_FOUND');
    }

    try {
      await this.stmtManager.executeUpdate(`ROLLBACK TO SAVEPOINT ${savepoint}`);
      
      // Remove savepoints created after this one
      const index = this.context.savepoints.indexOf(savepoint);
      this.context.savepoints = this.context.savepoints.slice(0, index + 1);
      
      this.txManager.emit('savepoint-rollback', { 
        transactionId: this.context.id, 
        savepoint 
      });
    } catch (error) {
      throw new DatabaseError(
        `Failed to rollback to savepoint: ${error instanceof Error ? error.message : String(error)}`,
        'SAVEPOINT_ROLLBACK_FAILED'
      );
    }
  }

  async releaseSavepoint(savepoint: string): Promise<void> {
    if (!this.context.savepoints.includes(savepoint)) {
      throw new DatabaseError(`Savepoint ${savepoint} not found`, 'SAVEPOINT_NOT_FOUND');
    }

    try {
      await this.stmtManager.executeUpdate(`RELEASE SAVEPOINT ${savepoint}`);
      
      // Remove this savepoint and all subsequent ones
      const index = this.context.savepoints.indexOf(savepoint);
      this.context.savepoints = this.context.savepoints.slice(0, index);
      
      this.txManager.emit('savepoint-released', { 
        transactionId: this.context.id, 
        savepoint 
      });
    } catch (error) {
      throw new DatabaseError(
        `Failed to release savepoint: ${error instanceof Error ? error.message : String(error)}`,
        'SAVEPOINT_RELEASE_FAILED'
      );
    }
  }

  getSavepoints(): string[] {
    return [...this.context.savepoints];
  }
}

export class TransactionManager extends EventEmitter {
  private dbManager: DatabaseManager;
  private stmtManager: PreparedStatementManager;
  private activeTransactions = new Map<string, TransactionContext>();
  private transactionStack: string[] = [];
  private defaultOptions: Required<TransactionOptions>;

  constructor(
    dbManager: DatabaseManager,
    stmtManager: PreparedStatementManager,
    options: TransactionOptions = {}
  ) {
    super();
    this.dbManager = dbManager;
    this.stmtManager = stmtManager;
    this.defaultOptions = {
      isolationLevel: 'READ_COMMITTED',
      timeout: 30000,
      retryAttempts: 3,
      retryDelay: 100,
      enableSavepoints: true,
      ...options
    };
  }

  private generateTransactionId(): string {
    return `tx_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
  }

  private async setIsolationLevel(level: string): Promise<void> {
    const pragmaMap = {
      'READ_UNCOMMITTED': 'read_uncommitted = 1',
      'READ_COMMITTED': 'read_uncommitted = 0',
      'REPEATABLE_READ': 'read_uncommitted = 0',
      'SERIALIZABLE': 'read_uncommitted = 0'
    };

    const pragma = pragmaMap[level as keyof typeof pragmaMap];
    if (pragma) {
      await this.stmtManager.executeUpdate(`PRAGMA ${pragma}`);
    }
  }

  async transaction<T = any>(
    callback: TransactionCallback<T>,
    options: TransactionOptions = {}
  ): Promise<TransactionResult<T>> {
    const opts = { ...this.defaultOptions, ...options };
    const transactionId = this.generateTransactionId();
    const isNested = this.transactionStack.length > 0;
    const level = this.transactionStack.length;

    const context: TransactionContext = {
      id: transactionId,
      level,
      savepoints: [],
      startTime: Date.now(),
      operations: 0,
      readonly: false
    };

    this.activeTransactions.set(transactionId, context);
    this.transactionStack.push(transactionId);

    let rollbacks = 0;
    const startTime = process.hrtime.bigint();

    try {
      // Set isolation level for top-level transactions
      if (!isNested) {
        await this.setIsolationLevel(opts.isolationLevel);
      }

      // Begin transaction or create savepoint for nested transaction
      if (isNested && opts.enableSavepoints) {
        const savepoint = `nested_${transactionId}`;
        await this.stmtManager.executeUpdate(`SAVEPOINT ${savepoint}`);
        context.savepoints.push(savepoint);
        this.emit('nested-transaction-started', { transactionId, level, savepoint });
      } else if (!isNested) {
        await this.stmtManager.executeUpdate('BEGIN TRANSACTION');
        this.emit('transaction-started', { transactionId, level });
      }

      const executor = new TransactionExecutor(context, this.stmtManager, this);
      
      // Execute with timeout
      const result = await this.executeWithTimeout(
        () => callback(executor),
        opts.timeout
      );

      // Commit transaction or release savepoint
      if (isNested && opts.enableSavepoints && context.savepoints.length > 0) {
        const savepoint = context.savepoints[0];
        await this.stmtManager.executeUpdate(`RELEASE SAVEPOINT ${savepoint}`);
        this.emit('nested-transaction-committed', { transactionId, level, savepoint });
      } else if (!isNested) {
        await this.stmtManager.executeUpdate('COMMIT');
        this.emit('transaction-committed', { transactionId, level, operations: context.operations });
      }

      const endTime = process.hrtime.bigint();
      const duration = Number(endTime - startTime) / 1_000_000;

      return {
        success: true,
        result,
        duration,
        operations: context.operations,
        rollbacks
      };

    } catch (error) {
      rollbacks++;
      
      try {
        // Rollback transaction or to savepoint
        if (isNested && opts.enableSavepoints && context.savepoints.length > 0) {
          const savepoint = context.savepoints[0];
          await this.stmtManager.executeUpdate(`ROLLBACK TO SAVEPOINT ${savepoint}`);
          this.emit('nested-transaction-rollback', { transactionId, level, savepoint, error });
        } else if (!isNested) {
          await this.stmtManager.executeUpdate('ROLLBACK');
          this.emit('transaction-rollback', { transactionId, level, error });
        }
      } catch (rollbackError) {
        this.emit('rollback-failed', { transactionId, error: rollbackError });
      }

      const endTime = process.hrtime.bigint();
      const duration = Number(endTime - startTime) / 1_000_000;

      return {
        success: false,
        error: error instanceof Error ? error : new Error(String(error)),
        duration,
        operations: context.operations,
        rollbacks
      };

    } finally {
      // Cleanup
      this.transactionStack.pop();
      this.activeTransactions.delete(transactionId);
    }
  }

  async readOnlyTransaction<T = any>(
    callback: TransactionCallback<T>,
    options: TransactionOptions = {}
  ): Promise<TransactionResult<T>> {
    const transactionId = this.generateTransactionId();
    const context: TransactionContext = {
      id: transactionId,
      level: this.transactionStack.length,
      savepoints: [],
      startTime: Date.now(),
      operations: 0,
      readonly: true
    };

    this.activeTransactions.set(transactionId, context);
    this.transactionStack.push(transactionId);

    const startTime = process.hrtime.bigint();

    try {
      const executor = new TransactionExecutor(context, this.stmtManager, this);
      const result = await this.executeWithTimeout(
        () => callback(executor),
        options.timeout || this.defaultOptions.timeout
      );

      const endTime = process.hrtime.bigint();
      const duration = Number(endTime - startTime) / 1_000_000;

      this.emit('readonly-transaction-completed', { transactionId, operations: context.operations });

      return {
        success: true,
        result,
        duration,
        operations: context.operations,
        rollbacks: 0
      };

    } catch (error) {
      const endTime = process.hrtime.bigint();
      const duration = Number(endTime - startTime) / 1_000_000;

      this.emit('readonly-transaction-failed', { transactionId, error });

      return {
        success: false,
        error: error instanceof Error ? error : new Error(String(error)),
        duration,
        operations: context.operations,
        rollbacks: 0
      };

    } finally {
      this.transactionStack.pop();
      this.activeTransactions.delete(transactionId);
    }
  }

  async retryableTransaction<T = any>(
    callback: TransactionCallback<T>,
    options: TransactionOptions = {}
  ): Promise<TransactionResult<T>> {
    const opts = { ...this.defaultOptions, ...options };
    let lastError: Error | undefined;
    let totalRollbacks = 0;

    for (let attempt = 0; attempt <= opts.retryAttempts; attempt++) {
      if (attempt > 0) {
        await this.delay(opts.retryDelay * Math.pow(2, attempt - 1)); // Exponential backoff
        this.emit('transaction-retry', { attempt, maxAttempts: opts.retryAttempts });
      }

      const result = await this.transaction(callback, opts);
      totalRollbacks += result.rollbacks;

      if (result.success) {
        if (attempt > 0) {
          this.emit('transaction-retry-success', { attempts: attempt + 1, totalRollbacks });
        }
        return { ...result, rollbacks: totalRollbacks };
      }

      lastError = result.error;

      // Don't retry certain types of errors
      if (this.isNonRetryableError(result.error)) {
        break;
      }
    }

    this.emit('transaction-retry-failed', { 
      attempts: opts.retryAttempts + 1, 
      error: lastError,
      totalRollbacks 
    });

    return {
      success: false,
      error: lastError || new Error('Transaction failed after retries'),
      duration: 0,
      operations: 0,
      rollbacks: totalRollbacks
    };
  }

  private async executeWithTimeout<T>(
    operation: () => Promise<T> | T,
    timeout: number
  ): Promise<T> {
    return new Promise<T>((resolve, reject) => {
      const timer = setTimeout(() => {
        reject(new DatabaseError('Transaction timeout', 'TRANSACTION_TIMEOUT'));
      }, timeout);

      Promise.resolve(operation())
        .then(result => {
          clearTimeout(timer);
          resolve(result);
        })
        .catch(error => {
          clearTimeout(timer);
          reject(error);
        });
    });
  }

  private delay(ms: number): Promise<void> {
    return new Promise(resolve => setTimeout(resolve, ms));
  }

  private isNonRetryableError(error?: Error): boolean {
    if (!error) return false;
    
    const nonRetryablePatterns = [
      'CONSTRAINT',
      'FOREIGN KEY',
      'NOT NULL',
      'UNIQUE',
      'CHECK',
      'SYNTAX ERROR',
      'NO SUCH TABLE',
      'NO SUCH COLUMN'
    ];

    const message = error.message.toUpperCase();
    return nonRetryablePatterns.some(pattern => message.includes(pattern));
  }

  getActiveTransactions(): TransactionContext[] {
    return Array.from(this.activeTransactions.values());
  }

  getCurrentTransactionLevel(): number {
    return this.transactionStack.length;
  }

  isInTransaction(): boolean {
    return this.transactionStack.length > 0;
  }

  getCurrentTransactionId(): string | null {
    return this.transactionStack.length > 0 
      ? this.transactionStack[this.transactionStack.length - 1] 
      : null;
  }

  async forceRollbackAll(): Promise<void> {
    if (this.transactionStack.length === 0) return;

    try {
      await this.stmtManager.executeUpdate('ROLLBACK');
      
      for (const txId of this.transactionStack) {
        this.activeTransactions.delete(txId);
        this.emit('transaction-force-rollback', { transactionId: txId });
      }
      
      this.transactionStack = [];
    } catch (error) {
      this.emit('force-rollback-failed', { error });
      throw new DatabaseError(
        `Failed to force rollback all transactions: ${error instanceof Error ? error.message : String(error)}`,
        'FORCE_ROLLBACK_FAILED'
      );
    }
  }
}