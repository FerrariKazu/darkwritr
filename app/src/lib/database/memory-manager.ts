/**
 * Comprehensive memory management and resource cleanup system
 * Provides connection pooling, memory monitoring, and automatic cleanup
 */

import { EventEmitter } from 'events';
import Database from 'better-sqlite3';
import { dbLogger } from './logger';
import { DatabaseError, DatabaseErrorCode } from './error-handler';

export interface ConnectionPoolConfig {
  minConnections: number;
  maxConnections: number;
  acquireTimeout: number;
  idleTimeout: number;
  maxLifetime: number;
  testOnBorrow: boolean;
  testOnReturn: boolean;
  validationQuery: string;
  evictionInterval: number;
}

export interface PoolStats {
  totalConnections: number;
  activeConnections: number;
  idleConnections: number;
  waitingRequests: number;
  totalAcquired: number;
  totalReleased: number;
  totalCreated: number;
  totalDestroyed: number;
  averageAcquireTime: number;
  averageActiveTime: number;
}

export interface MemoryStats {
  heapUsed: number;
  heapTotal: number;
  external: number;
  rss: number;
  arrayBuffers: number;
  connectionMemory: number;
  cacheMemory: number;
  totalMemory: number;
}

export interface ResourceCleanupConfig {
  enabled: boolean;
  interval: number;
  maxIdleTime: number;
  maxMemoryUsage: number;
  forceCleanupThreshold: number;
  gcInterval: number;
}

interface PooledConnection {
  id: string;
  database: Database.Database;
  created: Date;
  lastUsed: Date;
  activeTime: number;
  totalQueries: number;
  isActive: boolean;
  isValid: boolean;
}

interface AcquireRequest {
  resolve: (connection: PooledConnection) => void;
  reject: (error: Error) => void;
  timestamp: Date;
  timeout: NodeJS.Timeout;
}

export class ConnectionPool extends EventEmitter {
  private connections: Map<string, PooledConnection> = new Map();
  private waitingQueue: AcquireRequest[] = [];
  private config: ConnectionPoolConfig;
  private stats: PoolStats;
  private evictionTimer?: NodeJS.Timeout;
  private isShuttingDown = false;
  private dbPath: string;

  constructor(dbPath: string, config: Partial<ConnectionPoolConfig> = {}) {
    super();
    this.dbPath = dbPath;
    this.config = {
      minConnections: 2,
      maxConnections: 10,
      acquireTimeout: 30000,
      idleTimeout: 300000, // 5 minutes
      maxLifetime: 3600000, // 1 hour
      testOnBorrow: true,
      testOnReturn: false,
      validationQuery: 'SELECT 1',
      evictionInterval: 60000, // 1 minute
      ...config
    };

    this.stats = {
      totalConnections: 0,
      activeConnections: 0,
      idleConnections: 0,
      waitingRequests: 0,
      totalAcquired: 0,
      totalReleased: 0,
      totalCreated: 0,
      totalDestroyed: 0,
      averageAcquireTime: 0,
      averageActiveTime: 0
    };

    this.initialize();
  }

  /**
   * Initialize the connection pool
   */
  private async initialize(): Promise<void> {
    try {
      // Create minimum connections
      for (let i = 0; i < this.config.minConnections; i++) {
        await this.createConnection();
      }

      // Start eviction timer
      this.startEvictionTimer();

      dbLogger.info('Connection pool initialized', {
        operation: 'pool_init',
        minConnections: this.config.minConnections,
        maxConnections: this.config.maxConnections
      });

      this.emit('initialized');
    } catch (error) {
      dbLogger.error('Failed to initialize connection pool', {
        operation: 'pool_init_error',
        error: error instanceof Error ? error.message : String(error)
      });
      throw new DatabaseError(
        'Failed to initialize connection pool',
        DatabaseErrorCode.CONNECTION_FAILED,
        'FATAL',
        { originalError: error }
      );
    }
  }

  /**
   * Acquire a connection from the pool
   */
  async acquire(): Promise<PooledConnection> {
    if (this.isShuttingDown) {
      throw new DatabaseError(
        'Connection pool is shutting down',
        DatabaseErrorCode.CONNECTION_FAILED,
        'ERROR'
      );
    }

    const startTime = Date.now();

    // Try to get an idle connection
    const idleConnection = this.getIdleConnection();
    if (idleConnection) {
      await this.validateConnection(idleConnection);
      this.markConnectionActive(idleConnection);
      this.updateAcquireStats(Date.now() - startTime);
      return idleConnection;
    }

    // Create new connection if under limit
    if (this.connections.size < this.config.maxConnections) {
      const connection = await this.createConnection();
      this.markConnectionActive(connection);
      this.updateAcquireStats(Date.now() - startTime);
      return connection;
    }

    // Wait for available connection
    return this.waitForConnection(startTime);
  }

  /**
   * Release a connection back to the pool
   */
  async release(connection: PooledConnection): Promise<void> {
    if (!this.connections.has(connection.id)) {
      dbLogger.warn('Attempted to release unknown connection', {
        operation: 'pool_release_unknown',
        connectionId: connection.id
      });
      return;
    }

    try {
      // Validate connection if configured
      if (this.config.testOnReturn) {
        await this.validateConnection(connection);
      }

      this.markConnectionIdle(connection);
      this.stats.totalReleased++;

      // Process waiting queue
      this.processWaitingQueue();

      this.emit('connectionReleased', connection);
    } catch (error) {
      dbLogger.error('Error releasing connection', {
        operation: 'pool_release_error',
        connectionId: connection.id,
        error: error instanceof Error ? error.message : String(error)
      });
      
      // Remove invalid connection
      await this.destroyConnection(connection);
    }
  }

  /**
   * Get pool statistics
   */
  getStats(): PoolStats {
    this.updateStats();
    return { ...this.stats };
  }

  /**
   * Shutdown the connection pool
   */
  async shutdown(): Promise<void> {
    this.isShuttingDown = true;

    dbLogger.info('Shutting down connection pool', {
      operation: 'pool_shutdown',
      totalConnections: this.connections.size
    });

    // Clear eviction timer
    if (this.evictionTimer) {
      clearInterval(this.evictionTimer);
    }

    // Reject all waiting requests
    this.waitingQueue.forEach(request => {
      clearTimeout(request.timeout);
      request.reject(new DatabaseError(
        'Connection pool is shutting down',
        DatabaseErrorCode.CONNECTION_FAILED,
        'ERROR'
      ));
    });
    this.waitingQueue = [];

    // Close all connections
    const closePromises = Array.from(this.connections.values()).map(conn =>
      this.destroyConnection(conn)
    );
    await Promise.all(closePromises);

    this.emit('shutdown');
  }

  // Private methods

  private async createConnection(): Promise<PooledConnection> {
    const id = `conn_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
    
    try {
      const database = new Database(this.dbPath);
      
      // Configure database
      database.pragma('journal_mode = WAL');
      database.pragma('synchronous = NORMAL');
      database.pragma('cache_size = 1000');
      database.pragma('temp_store = MEMORY');

      const connection: PooledConnection = {
        id,
        database,
        created: new Date(),
        lastUsed: new Date(),
        activeTime: 0,
        totalQueries: 0,
        isActive: false,
        isValid: true
      };

      this.connections.set(id, connection);
      this.stats.totalCreated++;
      this.stats.totalConnections++;

      dbLogger.debug('Created new connection', {
        operation: 'pool_create_connection',
        connectionId: id,
        totalConnections: this.connections.size
      });

      this.emit('connectionCreated', connection);
      return connection;
    } catch (error) {
      dbLogger.error('Failed to create connection', {
        operation: 'pool_create_error',
        error: error instanceof Error ? error.message : String(error)
      });
      
      throw new DatabaseError(
        'Failed to create database connection',
        DatabaseErrorCode.CONNECTION_FAILED,
        'ERROR',
        { originalError: error }
      );
    }
  }

  private async destroyConnection(connection: PooledConnection): Promise<void> {
    try {
      if (connection.database) {
        connection.database.close();
      }
      
      this.connections.delete(connection.id);
      this.stats.totalDestroyed++;
      this.stats.totalConnections--;

      dbLogger.debug('Destroyed connection', {
        operation: 'pool_destroy_connection',
        connectionId: connection.id,
        totalConnections: this.connections.size
      });

      this.emit('connectionDestroyed', connection);
    } catch (error) {
      dbLogger.error('Error destroying connection', {
        operation: 'pool_destroy_error',
        connectionId: connection.id,
        error: error instanceof Error ? error.message : String(error)
      });
    }
  }

  private getIdleConnection(): PooledConnection | null {
    for (const connection of this.connections.values()) {
      if (!connection.isActive && connection.isValid) {
        return connection;
      }
    }
    return null;
  }

  private async validateConnection(connection: PooledConnection): Promise<void> {
    if (!this.config.testOnBorrow) return;

    try {
      const stmt = connection.database.prepare(this.config.validationQuery);
      stmt.get();
      connection.isValid = true;
    } catch (error) {
      connection.isValid = false;
      throw new DatabaseError(
        'Connection validation failed',
        DatabaseErrorCode.CONNECTION_FAILED,
        'ERROR',
        { connectionId: connection.id, originalError: error }
      );
    }
  }

  private markConnectionActive(connection: PooledConnection): void {
    connection.isActive = true;
    connection.lastUsed = new Date();
    this.stats.totalAcquired++;
    this.updateStats();
  }

  private markConnectionIdle(connection: PooledConnection): void {
    const activeTime = Date.now() - connection.lastUsed.getTime();
    connection.activeTime += activeTime;
    connection.isActive = false;
    connection.lastUsed = new Date();
    this.updateStats();
  }

  private async waitForConnection(startTime: number): Promise<PooledConnection> {
    return new Promise((resolve, reject) => {
      const timeout = setTimeout(() => {
        const index = this.waitingQueue.findIndex(req => req.resolve === resolve);
        if (index !== -1) {
          this.waitingQueue.splice(index, 1);
          this.stats.waitingRequests--;
        }
        reject(new DatabaseError(
          'Connection acquire timeout',
          DatabaseErrorCode.CONNECTION_TIMEOUT,
          'ERROR',
          { timeout: this.config.acquireTimeout }
        ));
      }, this.config.acquireTimeout);

      const request: AcquireRequest = {
        resolve: (connection) => {
          clearTimeout(timeout);
          this.updateAcquireStats(Date.now() - startTime);
          resolve(connection);
        },
        reject: (error) => {
          clearTimeout(timeout);
          reject(error);
        },
        timestamp: new Date(),
        timeout
      };

      this.waitingQueue.push(request);
      this.stats.waitingRequests++;
    });
  }

  private processWaitingQueue(): void {
    if (this.waitingQueue.length === 0) return;

    const idleConnection = this.getIdleConnection();
    if (idleConnection) {
      const request = this.waitingQueue.shift();
      if (request) {
        this.stats.waitingRequests--;
        this.markConnectionActive(idleConnection);
        request.resolve(idleConnection);
      }
    }
  }

  private startEvictionTimer(): void {
    this.evictionTimer = setInterval(() => {
      this.evictIdleConnections();
    }, this.config.evictionInterval);
  }

  private evictIdleConnections(): void {
    const now = Date.now();
    const connectionsToEvict: PooledConnection[] = [];

    for (const connection of this.connections.values()) {
      if (connection.isActive) continue;

      const idleTime = now - connection.lastUsed.getTime();
      const lifetime = now - connection.created.getTime();

      if (
        idleTime > this.config.idleTimeout ||
        lifetime > this.config.maxLifetime ||
        this.connections.size > this.config.minConnections
      ) {
        connectionsToEvict.push(connection);
      }
    }

    // Don't evict below minimum
    const maxToEvict = Math.max(0, this.connections.size - this.config.minConnections);
    const toEvict = connectionsToEvict.slice(0, maxToEvict);

    toEvict.forEach(connection => {
      this.destroyConnection(connection);
    });

    if (toEvict.length > 0) {
      dbLogger.debug('Evicted idle connections', {
        operation: 'pool_eviction',
        evicted: toEvict.length,
        remaining: this.connections.size
      });
    }
  }

  private updateStats(): void {
    this.stats.activeConnections = Array.from(this.connections.values())
      .filter(conn => conn.isActive).length;
    this.stats.idleConnections = this.connections.size - this.stats.activeConnections;
  }

  private updateAcquireStats(acquireTime: number): void {
    const totalAcquires = this.stats.totalAcquired;
    this.stats.averageAcquireTime = 
      (this.stats.averageAcquireTime * (totalAcquires - 1) + acquireTime) / totalAcquires;
  }
}

export class MemoryManager extends EventEmitter {
  private cleanupConfig: ResourceCleanupConfig;
  private cleanupTimer?: NodeJS.Timeout;
  private gcTimer?: NodeJS.Timeout;
  private isEnabled = true;

  constructor(config: Partial<ResourceCleanupConfig> = {}) {
    super();
    this.cleanupConfig = {
      enabled: true,
      interval: 60000, // 1 minute
      maxIdleTime: 300000, // 5 minutes
      maxMemoryUsage: 500 * 1024 * 1024, // 500MB
      forceCleanupThreshold: 0.9, // 90% of max memory
      gcInterval: 300000, // 5 minutes
      ...config
    };

    if (this.cleanupConfig.enabled) {
      this.startCleanupTimer();
      this.startGcTimer();
    }
  }

  /**
   * Get current memory statistics
   */
  getMemoryStats(): MemoryStats {
    const memUsage = process.memoryUsage();
    
    return {
      heapUsed: memUsage.heapUsed,
      heapTotal: memUsage.heapTotal,
      external: memUsage.external,
      rss: memUsage.rss,
      arrayBuffers: memUsage.arrayBuffers || 0,
      connectionMemory: this.estimateConnectionMemory(),
      cacheMemory: this.estimateCacheMemory(),
      totalMemory: memUsage.heapUsed + memUsage.external + (memUsage.arrayBuffers || 0)
    };
  }

  /**
   * Force garbage collection if available
   */
  forceGarbageCollection(): boolean {
    if (global.gc) {
      global.gc();
      this.emit('gcForced');
      return true;
    }
    return false;
  }

  /**
   * Check if memory usage is above threshold
   */
  isMemoryPressure(): boolean {
    const stats = this.getMemoryStats();
    return stats.totalMemory > this.cleanupConfig.maxMemoryUsage;
  }

  /**
   * Perform memory cleanup
   */
  async performCleanup(): Promise<void> {
    const beforeStats = this.getMemoryStats();
    
    dbLogger.info('Starting memory cleanup', {
      operation: 'memory_cleanup_start',
      memoryBefore: beforeStats.totalMemory
    });

    // Force garbage collection
    this.forceGarbageCollection();

    // Emit cleanup event for other components
    this.emit('cleanup');

    const afterStats = this.getMemoryStats();
    const freed = beforeStats.totalMemory - afterStats.totalMemory;

    dbLogger.info('Memory cleanup completed', {
      operation: 'memory_cleanup_complete',
      memoryBefore: beforeStats.totalMemory,
      memoryAfter: afterStats.totalMemory,
      memoryFreed: freed
    });

    this.emit('cleanupComplete', { beforeStats, afterStats, freed });
  }

  /**
   * Enable or disable memory management
   */
  setEnabled(enabled: boolean): void {
    this.isEnabled = enabled;
    
    if (enabled) {
      this.startCleanupTimer();
      this.startGcTimer();
    } else {
      this.stopTimers();
    }
    
    this.emit('enabledChanged', enabled);
  }

  /**
   * Shutdown memory manager
   */
  shutdown(): void {
    this.stopTimers();
    this.emit('shutdown');
  }

  // Private methods

  private startCleanupTimer(): void {
    if (this.cleanupTimer) {
      clearInterval(this.cleanupTimer);
    }

    this.cleanupTimer = setInterval(async () => {
      if (this.isMemoryPressure()) {
        await this.performCleanup();
      }
    }, this.cleanupConfig.interval);
  }

  private startGcTimer(): void {
    if (this.gcTimer) {
      clearInterval(this.gcTimer);
    }

    this.gcTimer = setInterval(() => {
      this.forceGarbageCollection();
    }, this.cleanupConfig.gcInterval);
  }

  private stopTimers(): void {
    if (this.cleanupTimer) {
      clearInterval(this.cleanupTimer);
      this.cleanupTimer = undefined;
    }
    
    if (this.gcTimer) {
      clearInterval(this.gcTimer);
      this.gcTimer = undefined;
    }
  }

  private estimateConnectionMemory(): number {
    // Rough estimate - each connection uses ~1MB
    return 0; // Would need access to connection pool
  }

  private estimateCacheMemory(): number {
    // Rough estimate - would need access to cache systems
    return 0;
  }
}

// Global instances
export const memoryManager = new MemoryManager();

// Utility functions
export const createConnectionPool = (dbPath: string, config?: Partial<ConnectionPoolConfig>) => {
  return new ConnectionPool(dbPath, config);
};

export const getMemoryStats = () => {
  return memoryManager.getMemoryStats();
};

export const forceCleanup = async () => {
  return memoryManager.performCleanup();
};