/**
 * Robust SQLite Database Solution for Darkwrite
 * 
 * This module provides a comprehensive database solution using better-sqlite3
 * with proper initialization, connection management, prepared statements,
 * transactions, performance monitoring, and memory management.
 */

// Core components
export { DatabaseManager, type DatabaseConfig, type DatabaseStats } from './database-manager';
export { 
  PreparedStatementManager, 
  PreparedStatementCache,
  type StatementCacheConfig,
  type CacheStats 
} from './prepared-statement-manager';
export { 
  TransactionManager, 
  TransactionExecutor,
  type TransactionConfig,
  type TransactionStats 
} from './transaction-manager';

// Error handling and logging
export { 
  DatabaseError, 
  DatabaseErrorHandler,
  DatabaseErrorCode,
  ErrorSeverity,
  type ErrorContext,
  type RecoveryStrategy 
} from './error-handler';
export { DatabaseLogger, type LogLevel, type LogEntry } from './logger';

// Performance and monitoring
export { 
  PerformanceMonitor,
  performanceMonitor,
  recordQuery,
  benchmark,
  getPerformanceStats,
  getOptimizationSuggestions,
  type QueryMetrics,
  type PerformanceStats,
  type BenchmarkResult,
  type OptimizationSuggestion 
} from './performance-monitor';

// Memory management and connection pooling
export { 
  ConnectionPool,
  MemoryManager,
  memoryManager,
  createConnectionPool,
  getMemoryStats,
  forceCleanup,
  type ConnectionPoolConfig,
  type PoolStats,
  type MemoryStats,
  type ResourceCleanupConfig 
} from './memory-manager';

// Main database service
import { DatabaseManager } from './database-manager';
import { PreparedStatementManager } from './prepared-statement-manager';
import { TransactionManager } from './transaction-manager';
import { DatabaseErrorHandler } from './error-handler';
import { DatabaseLogger } from './logger';
import { PerformanceMonitor } from './performance-monitor';
import { ConnectionPool, MemoryManager } from './memory-manager';
import path from 'path';
import { app } from 'electron';

/**
 * Main database service that integrates all components
 */
export class DarkwriteDatabase {
  private dbManager: DatabaseManager;
  private stmtManager: PreparedStatementManager;
  private txManager: TransactionManager;
  private errorHandler: DatabaseErrorHandler;
  private logger: DatabaseLogger;
  private perfMonitor: PerformanceMonitor;
  private connectionPool?: ConnectionPool;
  private memoryManager: MemoryManager;
  private isInitialized = false;

  constructor(private dbPath?: string) {
    // Initialize components
    this.logger = new DatabaseLogger({
      level: 'INFO',
      enableConsole: process.env.NODE_ENV === 'development',
      enableFile: true
    });

    this.errorHandler = new DatabaseErrorHandler(this.logger);
    this.perfMonitor = new PerformanceMonitor();
    this.memoryManager = new MemoryManager();

    // Use default path if not provided
    if (!this.dbPath) {
      const userDataPath = app?.getPath('userData') || process.cwd();
      this.dbPath = path.join(userDataPath, 'darkwrite.db');
    }

    this.dbManager = new DatabaseManager(this.dbPath, {
      logger: this.logger,
      errorHandler: this.errorHandler,
      performanceMonitor: this.perfMonitor
    });

    this.stmtManager = new PreparedStatementManager(this.dbManager.getDatabase());
    this.txManager = new TransactionManager(this.dbManager.getDatabase());
  }

  /**
   * Initialize the database service
   */
  async initialize(): Promise<void> {
    if (this.isInitialized) {
      return;
    }

    try {
      this.logger.info('Initializing Darkwrite database service', {
        operation: 'service_init',
        dbPath: this.dbPath
      });

      // Initialize database manager
      await this.dbManager.initialize();

      // Initialize connection pool for multi-connection scenarios
      this.connectionPool = new ConnectionPool(this.dbPath!, {
        minConnections: 2,
        maxConnections: 10,
        acquireTimeout: 30000,
        idleTimeout: 300000
      });

      // Set up performance monitoring
      this.perfMonitor.setEnabled(true);

      // Set up memory management
      this.memoryManager.setEnabled(true);

      // Create application tables if they don't exist
      await this.createApplicationTables();

      this.isInitialized = true;

      this.logger.info('Darkwrite database service initialized successfully', {
        operation: 'service_init_complete'
      });

    } catch (error) {
      this.logger.error('Failed to initialize database service', {
        operation: 'service_init_error',
        error: error instanceof Error ? error.message : String(error)
      });
      throw error;
    }
  }

  /**
   * Get the database manager
   */
  getManager(): DatabaseManager {
    return this.dbManager;
  }

  /**
   * Get the prepared statement manager
   */
  getStatements(): PreparedStatementManager {
    return this.stmtManager;
  }

  /**
   * Get the transaction manager
   */
  getTransactions(): TransactionManager {
    return this.txManager;
  }

  /**
   * Get the connection pool
   */
  getConnectionPool(): ConnectionPool | undefined {
    return this.connectionPool;
  }

  /**
   * Get performance statistics
   */
  getPerformanceStats() {
    return this.perfMonitor.getStats();
  }

  /**
   * Get memory statistics
   */
  getMemoryStats() {
    return this.memoryManager.getMemoryStats();
  }

  /**
   * Run a performance benchmark
   */
  async benchmark(name: string, operation: () => Promise<any>, options?: any) {
    return this.perfMonitor.benchmark(name, operation, options);
  }

  /**
   * Execute a query with automatic performance tracking
   */
  async query<T = any>(sql: string, params?: any[]): Promise<T[]> {
    const startTime = performance.now();
    
    try {
      const result = this.stmtManager.all<T>(sql, params);
      const duration = performance.now() - startTime;
      
      this.perfMonitor.recordQuery({
        sql,
        params,
        duration,
        rowsAffected: Array.isArray(result) ? result.length : 0
      });
      
      return result;
    } catch (error) {
      const duration = performance.now() - startTime;
      this.perfMonitor.recordQuery({
        sql,
        params,
        duration
      });
      throw error;
    }
  }

  /**
   * Execute a single query with automatic performance tracking
   */
  async queryOne<T = any>(sql: string, params?: any[]): Promise<T | null> {
    const startTime = performance.now();
    
    try {
      const result = this.stmtManager.get<T>(sql, params);
      const duration = performance.now() - startTime;
      
      this.perfMonitor.recordQuery({
        sql,
        params,
        duration,
        rowsAffected: result ? 1 : 0
      });
      
      return result || null;
    } catch (error) {
      const duration = performance.now() - startTime;
      this.perfMonitor.recordQuery({
        sql,
        params,
        duration
      });
      throw error;
    }
  }

  /**
   * Execute an update/insert/delete with automatic performance tracking
   */
  async execute(sql: string, params?: any[]): Promise<{ changes: number; lastInsertRowid: number }> {
    const startTime = performance.now();
    
    try {
      const result = this.stmtManager.run(sql, params);
      const duration = performance.now() - startTime;
      
      this.perfMonitor.recordQuery({
        sql,
        params,
        duration,
        rowsAffected: result.changes
      });
      
      return result;
    } catch (error) {
      const duration = performance.now() - startTime;
      this.perfMonitor.recordQuery({
        sql,
        params,
        duration
      });
      throw error;
    }
  }

  /**
   * Execute multiple operations in a transaction
   */
  async transaction<T>(operations: (tx: TransactionManager) => Promise<T>): Promise<T> {
    return this.txManager.execute(operations);
  }

  /**
   * Shutdown the database service
   */
  async shutdown(): Promise<void> {
    if (!this.isInitialized) {
      return;
    }

    this.logger.info('Shutting down database service', {
      operation: 'service_shutdown'
    });

    try {
      // Shutdown connection pool
      if (this.connectionPool) {
        await this.connectionPool.shutdown();
      }

      // Shutdown memory manager
      this.memoryManager.shutdown();

      // Close database
      await this.dbManager.close();

      this.isInitialized = false;

      this.logger.info('Database service shutdown complete', {
        operation: 'service_shutdown_complete'
      });
    } catch (error) {
      this.logger.error('Error during database service shutdown', {
        operation: 'service_shutdown_error',
        error: error instanceof Error ? error.message : String(error)
      });
      throw error;
    }
  }

  /**
   * Create application-specific tables
   */
  private async createApplicationTables(): Promise<void> {
    const tables = [
      // Documents table
      `CREATE TABLE IF NOT EXISTS documents (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        title TEXT NOT NULL,
        content TEXT NOT NULL,
        created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
        updated_at DATETIME DEFAULT CURRENT_TIMESTAMP,
        word_count INTEGER DEFAULT 0,
        character_count INTEGER DEFAULT 0,
        tags TEXT,
        is_deleted BOOLEAN DEFAULT FALSE
      )`,

      // Settings table
      `CREATE TABLE IF NOT EXISTS settings (
        key TEXT PRIMARY KEY,
        value TEXT NOT NULL,
        type TEXT DEFAULT 'string',
        created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
        updated_at DATETIME DEFAULT CURRENT_TIMESTAMP
      )`,

      // Writing sessions table
      `CREATE TABLE IF NOT EXISTS writing_sessions (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        document_id INTEGER,
        start_time DATETIME DEFAULT CURRENT_TIMESTAMP,
        end_time DATETIME,
        words_written INTEGER DEFAULT 0,
        characters_written INTEGER DEFAULT 0,
        FOREIGN KEY (document_id) REFERENCES documents(id)
      )`,

      // AI interactions table
      `CREATE TABLE IF NOT EXISTS ai_interactions (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        document_id INTEGER,
        prompt TEXT NOT NULL,
        response TEXT NOT NULL,
        model TEXT,
        tokens_used INTEGER,
        created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
        FOREIGN KEY (document_id) REFERENCES documents(id)
      )`
    ];

    const indexes = [
      'CREATE INDEX IF NOT EXISTS idx_documents_created_at ON documents(created_at)',
      'CREATE INDEX IF NOT EXISTS idx_documents_updated_at ON documents(updated_at)',
      'CREATE INDEX IF NOT EXISTS idx_documents_title ON documents(title)',
      'CREATE INDEX IF NOT EXISTS idx_writing_sessions_document_id ON writing_sessions(document_id)',
      'CREATE INDEX IF NOT EXISTS idx_ai_interactions_document_id ON ai_interactions(document_id)',
      'CREATE INDEX IF NOT EXISTS idx_ai_interactions_created_at ON ai_interactions(created_at)'
    ];

    // Create tables
    for (const table of tables) {
      await this.execute(table);
    }

    // Create indexes
    for (const index of indexes) {
      await this.execute(index);
    }

    this.logger.info('Application tables created successfully', {
      operation: 'create_tables',
      tablesCreated: tables.length,
      indexesCreated: indexes.length
    });
  }
}

// Global database instance
let dbInstance: DarkwriteDatabase | null = null;

/**
 * Get the global database instance
 */
export function getDatabase(dbPath?: string): DarkwriteDatabase {
  if (!dbInstance) {
    dbInstance = new DarkwriteDatabase(dbPath);
  }
  return dbInstance;
}

/**
 * Initialize the global database instance
 */
export async function initializeDatabase(dbPath?: string): Promise<DarkwriteDatabase> {
  const db = getDatabase(dbPath);
  await db.initialize();
  return db;
}

/**
 * Shutdown the global database instance
 */
export async function shutdownDatabase(): Promise<void> {
  if (dbInstance) {
    await dbInstance.shutdown();
    dbInstance = null;
  }
}