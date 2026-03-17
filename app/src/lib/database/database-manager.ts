import Database from 'better-sqlite3';
import type { Options } from 'better-sqlite3';
import { EventEmitter } from 'events';
import * as fs from 'fs';
import * as path from 'path';

export interface DatabaseConfig {
  filePath: string;
  readonly?: boolean;
  memory?: boolean;
  timeout?: number;
  verbose?: boolean;
  pragma?: Record<string, string | number>;
  backupPath?: string;
  maxConnections?: number;
}

export interface DatabaseStats {
  totalQueries: number;
  totalTransactions: number;
  averageQueryTime: number;
  slowQueries: number;
  errors: number;
  connections: number;
  memoryUsage: number;
}

export interface QueryMetrics {
  query: string;
  duration: number;
  timestamp: number;
  success: boolean;
  error?: string;
}

export class DatabaseError extends Error {
  constructor(
    message: string,
    public code: string,
    public query?: string,
    public params?: unknown[]
  ) {
    super(message);
    this.name = 'DatabaseError';
  }
}

export class DatabaseManager extends EventEmitter {
  private db: Database | null = null;
  private config: DatabaseConfig;
  private isInitialized = false;
  private stats: DatabaseStats = {
    totalQueries: 0,
    totalTransactions: 0,
    averageQueryTime: 0,
    slowQueries: 0,
    errors: 0,
    connections: 0,
    memoryUsage: 0
  };
  private queryMetrics: QueryMetrics[] = [];
  private readonly maxMetricsHistory = 1000;
  private readonly slowQueryThreshold = 100; // ms

  constructor(config: DatabaseConfig) {
    super();
    this.config = {
      timeout: 5000,
      verbose: false,
      pragma: {
        journal_mode: 'WAL',
        synchronous: 'NORMAL',
        cache_size: -64000, // 64MB
        temp_store: 'MEMORY',
        mmap_size: 268435456, // 256MB
        foreign_keys: 'ON'
      },
      maxConnections: 10,
      ...config
    };

    this.validateConfig();
  }

  private validateConfig(): void {
    if (!this.config.filePath && !this.config.memory) {
      throw new DatabaseError('Database file path is required unless using memory mode', 'INVALID_CONFIG');
    }

    if (this.config.timeout && this.config.timeout < 0) {
      throw new DatabaseError('Timeout must be a positive number', 'INVALID_CONFIG');
    }

    if (this.config.maxConnections && this.config.maxConnections < 1) {
      throw new DatabaseError('Max connections must be at least 1', 'INVALID_CONFIG');
    }
  }

  async initialize(): Promise<void> {
    if (this.isInitialized) {
      throw new DatabaseError('Database is already initialized', 'ALREADY_INITIALIZED');
    }

    try {
      await this.createDatabaseDirectory();
      await this.openConnection();
      await this.configurePragmas();
      await this.validateConnection();
      
      this.isInitialized = true;
      this.stats.connections = 1;
      
      this.emit('initialized', { config: this.config });
      this.log('Database initialized successfully', 'info');
    } catch (error) {
      this.handleError(error, 'Failed to initialize database');
      throw error;
    }
  }

  private async createDatabaseDirectory(): Promise<void> {
    if (this.config.memory || !this.config.filePath) return;

    const dir = path.dirname(this.config.filePath);
    
    try {
      await fs.promises.access(dir);
    } catch {
      try {
        await fs.promises.mkdir(dir, { recursive: true });
        this.log(`Created database directory: ${dir}`, 'info');
      } catch (error) {
        throw new DatabaseError(
          `Failed to create database directory: ${dir}`,
          'DIRECTORY_CREATION_FAILED',
          undefined,
          [error]
        );
      }
    }
  }

  private async openConnection(): Promise<void> {
    try {
      const options: Options = {
        readonly: this.config.readonly || false,
        timeout: this.config.timeout,
        verbose: this.config.verbose ? this.logQuery.bind(this) : undefined
      };

      if (this.config.memory) {
        this.db = new Database(':memory:', options);
      } else {
        this.db = new Database(this.config.filePath!, options);
      }

    } catch (error) {
      throw new DatabaseError(
        'Failed to open database connection',
        'CONNECTION_FAILED',
        undefined,
        [error]
      );
    }
  }

  private async configurePragmas(): Promise<void> {
    if (!this.db || !this.config.pragma) return;

    try {
      for (const [key, value] of Object.entries(this.config.pragma)) {
        const stmt = this.db.prepare(`PRAGMA ${key} = ?`);
        stmt.run(value);
        this.log(`Set PRAGMA ${key} = ${value}`, 'debug');
      }
    } catch (error) {
      throw new DatabaseError(
        'Failed to configure database pragmas',
        'PRAGMA_CONFIGURATION_FAILED',
        undefined,
        [error]
      );
    }
  }

  private async validateConnection(): Promise<void> {
    if (!this.db) {
      throw new DatabaseError('Database connection is null', 'CONNECTION_NULL');
    }

    try {
      // Test the connection with a simple query
      const result = this.db.prepare('SELECT 1 as test').get() as { test: number };
      if (!result || result.test !== 1) {
        throw new DatabaseError('Connection validation failed', 'CONNECTION_VALIDATION_FAILED');
      }
    } catch (error) {
      throw new DatabaseError(
        'Failed to validate database connection',
        'CONNECTION_VALIDATION_FAILED',
        'SELECT 1 as test',
        [error]
      );
    }
  }

  isConnected(): boolean {
    return this.isInitialized && this.db !== null && this.db.open;
  }

  getConnection(): Database {
    if (!this.isConnected()) {
      throw new DatabaseError('Database is not connected', 'NOT_CONNECTED');
    }
    return this.db!;
  }

  async close(): Promise<void> {
    if (!this.db) return;

    try {
      // Close all prepared statements
      this.emit('closing');
      
      if (this.db.open) {
        this.db.close();
      }
      
      this.db = null;
      this.isInitialized = false;
      this.stats.connections = 0;
      
      this.emit('closed');
      this.log('Database connection closed', 'info');
    } catch (error) {
      this.handleError(error, 'Failed to close database connection');
      throw error;
    }
  }

  async backup(backupPath?: string): Promise<void> {
    if (!this.isConnected()) {
      throw new DatabaseError('Database is not connected', 'NOT_CONNECTED');
    }

    const targetPath = backupPath || this.config.backupPath;
    if (!targetPath) {
      throw new DatabaseError('Backup path is required', 'BACKUP_PATH_REQUIRED');
    }

    try {
      const backupDir = path.dirname(targetPath);
      await fs.promises.mkdir(backupDir, { recursive: true });

      await new Promise<void>((resolve, reject) => {
        this.db!.backup(targetPath)
          .then(() => {
            this.log(`Database backed up to: ${targetPath}`, 'info');
            this.emit('backup-completed', { path: targetPath });
            resolve();
          })
          .catch(reject);
      });
    } catch (error) {
      this.handleError(error, `Failed to backup database to ${targetPath}`);
      throw error;
    }
  }

  getStats(): DatabaseStats {
    return { ...this.stats };
  }

  getRecentMetrics(limit = 100): QueryMetrics[] {
    return this.queryMetrics.slice(-limit);
  }

  clearMetrics(): void {
    this.queryMetrics = [];
    this.stats.totalQueries = 0;
    this.stats.totalTransactions = 0;
    this.stats.averageQueryTime = 0;
    this.stats.slowQueries = 0;
    this.stats.errors = 0;
  }

  private logQuery(query: string): void {
    this.log(`Executing query: ${query}`, 'debug');
  }

  private recordMetrics(query: string, duration: number, success: boolean, error?: string): void {
    const metric: QueryMetrics = {
      query,
      duration,
      timestamp: Date.now(),
      success,
      error
    };

    this.queryMetrics.push(metric);
    
    // Keep only recent metrics
    if (this.queryMetrics.length > this.maxMetricsHistory) {
      this.queryMetrics = this.queryMetrics.slice(-this.maxMetricsHistory);
    }

    // Update stats
    this.stats.totalQueries++;
    
    if (success) {
      const totalTime = this.stats.averageQueryTime * (this.stats.totalQueries - 1) + duration;
      this.stats.averageQueryTime = totalTime / this.stats.totalQueries;
      
      if (duration > this.slowQueryThreshold) {
        this.stats.slowQueries++;
        this.emit('slow-query', metric);
      }
    } else {
      this.stats.errors++;
    }

    // Update memory usage
    this.stats.memoryUsage = process.memoryUsage().heapUsed;
  }

  private handleError(error: unknown, context: string): void {
    const dbError = error instanceof DatabaseError 
      ? error 
      : new DatabaseError(
          `${context}: ${error instanceof Error ? error.message : String(error)}`,
          'UNKNOWN_ERROR'
        );

    this.stats.errors++;
    this.emit('error', dbError);
    this.log(`Error in ${context}: ${dbError.message}`, 'error');
  }

  private log(message: string, level: 'debug' | 'info' | 'warn' | 'error'): void {
    const timestamp = new Date().toISOString();
    const logMessage = `[${timestamp}] [DatabaseManager] [${level.toUpperCase()}] ${message}`;
    
    switch (level) {
      case 'debug':
        if (this.config.verbose) console.debug(logMessage);
        break;
      case 'info':
        console.info(logMessage);
        break;
      case 'warn':
        console.warn(logMessage);
        break;
      case 'error':
        console.error(logMessage);
        break;
    }

    this.emit('log', { level, message, timestamp });
  }
}