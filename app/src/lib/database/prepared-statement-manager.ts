import Database from 'better-sqlite3';
import { DatabaseManager, DatabaseError, QueryMetrics } from './database-manager';
import { EventEmitter } from 'events';

export interface PreparedStatementOptions {
  cacheSize?: number;
  enableOptimization?: boolean;
  logSlowQueries?: boolean;
  slowQueryThreshold?: number;
}

export interface QueryResult<T = any> {
  data: T;
  changes?: number;
  lastInsertRowid?: number | bigint;
  duration: number;
  cached: boolean;
}

export interface BatchOperation<T = any> {
  query: string;
  params: T[];
}

export class PreparedStatementCache {
  private cache = new Map<string, Database.Statement>();
  private accessCount = new Map<string, number>();
  private lastAccess = new Map<string, number>();
  private readonly maxSize: number;

  constructor(maxSize = 100) {
    this.maxSize = maxSize;
  }

  get(query: string): Database.Statement | undefined {
    const stmt = this.cache.get(query);
    if (stmt) {
      this.accessCount.set(query, (this.accessCount.get(query) || 0) + 1);
      this.lastAccess.set(query, Date.now());
    }
    return stmt;
  }

  set(query: string, statement: Database.Statement): void {
    if (this.cache.size >= this.maxSize) {
      this.evictLeastUsed();
    }
    
    this.cache.set(query, statement);
    this.accessCount.set(query, 1);
    this.lastAccess.set(query, Date.now());
  }

  has(query: string): boolean {
    return this.cache.has(query);
  }

  delete(query: string): boolean {
    this.accessCount.delete(query);
    this.lastAccess.delete(query);
    return this.cache.delete(query);
  }

  clear(): void {
    // Finalize all statements before clearing
    for (const stmt of this.cache.values()) {
      try {
        stmt.finalize();
      } catch (error) {
        console.warn('Error finalizing statement during cache clear:', error);
      }
    }
    
    this.cache.clear();
    this.accessCount.clear();
    this.lastAccess.clear();
  }

  size(): number {
    return this.cache.size;
  }

  getStats(): { size: number; hitRate: number; mostUsed: string[] } {
    const totalAccess = Array.from(this.accessCount.values()).reduce((sum, count) => sum + count, 0);
    const hitRate = totalAccess > 0 ? (totalAccess - this.cache.size) / totalAccess : 0;
    
    const mostUsed = Array.from(this.accessCount.entries())
      .sort(([, a], [, b]) => b - a)
      .slice(0, 5)
      .map(([query]) => query);

    return { size: this.cache.size, hitRate, mostUsed };
  }

  private evictLeastUsed(): void {
    let leastUsedQuery = '';
    let leastUsedCount = Infinity;
    let oldestAccess = Infinity;

    for (const [query, count] of this.accessCount.entries()) {
      const lastAccess = this.lastAccess.get(query) || 0;
      
      if (count < leastUsedCount || (count === leastUsedCount && lastAccess < oldestAccess)) {
        leastUsedQuery = query;
        leastUsedCount = count;
        oldestAccess = lastAccess;
      }
    }

    if (leastUsedQuery) {
      const stmt = this.cache.get(leastUsedQuery);
      if (stmt) {
        try {
          stmt.finalize();
        } catch (error) {
          console.warn('Error finalizing evicted statement:', error);
        }
      }
      this.delete(leastUsedQuery);
    }
  }
}

export class PreparedStatementManager extends EventEmitter {
  private dbManager: DatabaseManager;
  private cache: PreparedStatementCache;
  private options: Required<PreparedStatementOptions>;

  constructor(dbManager: DatabaseManager, options: PreparedStatementOptions = {}) {
    super();
    this.dbManager = dbManager;
    this.cache = new PreparedStatementCache(options.cacheSize);
    this.options = {
      cacheSize: 100,
      enableOptimization: true,
      logSlowQueries: true,
      slowQueryThreshold: 100,
      ...options
    };

    // Clean up cache when database closes
    this.dbManager.on('closing', () => {
      this.cache.clear();
    });
  }

  private getOrCreateStatement(query: string): Database.Statement {
    let statement = this.cache.get(query);
    
    if (!statement) {
      try {
        const db = this.dbManager.getConnection();
        statement = db.prepare(query);
        this.cache.set(query, statement);
        this.emit('statement-created', { query, cached: false });
      } catch (error) {
        throw new DatabaseError(
          `Failed to prepare statement: ${error instanceof Error ? error.message : String(error)}`,
          'STATEMENT_PREPARATION_FAILED',
          query
        );
      }
    } else {
      this.emit('statement-cached', { query, cached: true });
    }

    return statement;
  }

  private optimizeQuery(query: string): string {
    if (!this.options.enableOptimization) return query;

    // Basic query optimizations
    let optimized = query
      .replace(/\s+/g, ' ') // Normalize whitespace
      .trim();

    // Add LIMIT if missing in SELECT without ORDER BY (for safety)
    if (optimized.toLowerCase().startsWith('select') && 
        !optimized.toLowerCase().includes('limit') && 
        !optimized.toLowerCase().includes('order by')) {
      // Only add limit for potentially dangerous queries
      if (!optimized.toLowerCase().includes('count(') && 
          !optimized.toLowerCase().includes('max(') && 
          !optimized.toLowerCase().includes('min(') &&
          !optimized.toLowerCase().includes('sum(') &&
          !optimized.toLowerCase().includes('avg(')) {
        // Don't add limit to aggregate queries
      }
    }

    return optimized;
  }

  private measureExecutionTime<T>(operation: () => T): { result: T; duration: number } {
    const start = process.hrtime.bigint();
    const result = operation();
    const end = process.hrtime.bigint();
    const duration = Number(end - start) / 1_000_000; // Convert to milliseconds
    
    return { result, duration };
  }

  async executeQuery<T = any>(query: string, params: any[] = []): Promise<QueryResult<T>> {
    if (!this.dbManager.isConnected()) {
      throw new DatabaseError('Database is not connected', 'NOT_CONNECTED', query, params);
    }

    const optimizedQuery = this.optimizeQuery(query);
    const statement = this.getOrCreateStatement(optimizedQuery);
    const cached = this.cache.has(optimizedQuery);

    try {
      const { result, duration } = this.measureExecutionTime(() => {
        if (params.length > 0) {
          return statement.get(...params) as T;
        } else {
          return statement.get() as T;
        }
      });

      if (this.options.logSlowQueries && duration > this.options.slowQueryThreshold) {
        this.emit('slow-query', { query: optimizedQuery, duration, params });
      }

      this.emit('query-executed', { query: optimizedQuery, duration, success: true, cached });

      return {
        data: result,
        duration,
        cached
      };
    } catch (error) {
      this.emit('query-error', { query: optimizedQuery, error, params });
      throw new DatabaseError(
        `Query execution failed: ${error instanceof Error ? error.message : String(error)}`,
        'QUERY_EXECUTION_FAILED',
        optimizedQuery,
        params
      );
    }
  }

  async executeQueryAll<T = any>(query: string, params: any[] = []): Promise<QueryResult<T[]>> {
    if (!this.dbManager.isConnected()) {
      throw new DatabaseError('Database is not connected', 'NOT_CONNECTED', query, params);
    }

    const optimizedQuery = this.optimizeQuery(query);
    const statement = this.getOrCreateStatement(optimizedQuery);
    const cached = this.cache.has(optimizedQuery);

    try {
      const { result, duration } = this.measureExecutionTime(() => {
        if (params.length > 0) {
          return statement.all(...params) as T[];
        } else {
          return statement.all() as T[];
        }
      });

      if (this.options.logSlowQueries && duration > this.options.slowQueryThreshold) {
        this.emit('slow-query', { query: optimizedQuery, duration, params });
      }

      this.emit('query-executed', { query: optimizedQuery, duration, success: true, cached });

      return {
        data: result,
        duration,
        cached
      };
    } catch (error) {
      this.emit('query-error', { query: optimizedQuery, error, params });
      throw new DatabaseError(
        `Query execution failed: ${error instanceof Error ? error.message : String(error)}`,
        'QUERY_EXECUTION_FAILED',
        optimizedQuery,
        params
      );
    }
  }

  async executeUpdate(query: string, params: any[] = []): Promise<QueryResult<Database.RunResult>> {
    if (!this.dbManager.isConnected()) {
      throw new DatabaseError('Database is not connected', 'NOT_CONNECTED', query, params);
    }

    const optimizedQuery = this.optimizeQuery(query);
    const statement = this.getOrCreateStatement(optimizedQuery);
    const cached = this.cache.has(optimizedQuery);

    try {
      const { result, duration } = this.measureExecutionTime(() => {
        if (params.length > 0) {
          return statement.run(...params);
        } else {
          return statement.run();
        }
      });

      if (this.options.logSlowQueries && duration > this.options.slowQueryThreshold) {
        this.emit('slow-query', { query: optimizedQuery, duration, params });
      }

      this.emit('query-executed', { query: optimizedQuery, duration, success: true, cached });

      return {
        data: result,
        changes: result.changes,
        lastInsertRowid: result.lastInsertRowid,
        duration,
        cached
      };
    } catch (error) {
      this.emit('query-error', { query: optimizedQuery, error, params });
      throw new DatabaseError(
        `Update execution failed: ${error instanceof Error ? error.message : String(error)}`,
        'UPDATE_EXECUTION_FAILED',
        optimizedQuery,
        params
      );
    }
  }

  async executeBatch<T = any>(operations: BatchOperation<T>[]): Promise<QueryResult<Database.RunResult[]>> {
    if (!this.dbManager.isConnected()) {
      throw new DatabaseError('Database is not connected', 'NOT_CONNECTED');
    }

    if (operations.length === 0) {
      return { data: [], duration: 0, cached: false };
    }

    const results: Database.RunResult[] = [];
    const { result, duration } = this.measureExecutionTime(() => {
      for (const operation of operations) {
        const optimizedQuery = this.optimizeQuery(operation.query);
        const statement = this.getOrCreateStatement(optimizedQuery);
        
        for (const params of operation.params) {
          const result = Array.isArray(params) ? statement.run(...params) : statement.run(params);
          results.push(result);
        }
      }
      return results;
    });

    this.emit('batch-executed', { operations: operations.length, duration, success: true });

    return {
      data: result,
      duration,
      cached: false // Batch operations are not cached as a whole
    };
  }

  async *executeIterator<T = any>(query: string, params: any[] = []): AsyncGenerator<T, void, unknown> {
    if (!this.dbManager.isConnected()) {
      throw new DatabaseError('Database is not connected', 'NOT_CONNECTED', query, params);
    }

    const optimizedQuery = this.optimizeQuery(query);
    const statement = this.getOrCreateStatement(optimizedQuery);

    try {
      const iterator = params.length > 0 
        ? statement.iterate(...params) 
        : statement.iterate();

      for (const row of iterator) {
        yield row as T;
      }
    } catch (error) {
      this.emit('query-error', { query: optimizedQuery, error, params });
      throw new DatabaseError(
        `Iterator execution failed: ${error instanceof Error ? error.message : String(error)}`,
        'ITERATOR_EXECUTION_FAILED',
        optimizedQuery,
        params
      );
    }
  }

  getCacheStats() {
    return this.cache.getStats();
  }

  clearCache(): void {
    this.cache.clear();
    this.emit('cache-cleared');
  }

  finalizeStatement(query: string): boolean {
    const statement = this.cache.get(query);
    if (statement) {
      try {
        statement.finalize();
        this.cache.delete(query);
        this.emit('statement-finalized', { query });
        return true;
      } catch (error) {
        this.emit('statement-finalize-error', { query, error });
        return false;
      }
    }
    return false;
  }

  finalizeAllStatements(): void {
    this.cache.clear();
    this.emit('all-statements-finalized');
  }
}