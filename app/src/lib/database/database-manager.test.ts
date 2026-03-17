/**
 * Comprehensive unit tests for DatabaseManager
 * Tests initialization, connection management, error handling, and edge cases
 */

import { describe, it, expect, beforeEach, afterEach, vi, beforeAll, afterAll } from 'vitest';
import { DatabaseManager, DatabaseConfig, DatabaseError } from './database-manager';
import { DatabaseErrorCode, ErrorSeverity } from './error-handler';
import { LogLevel } from './logger';
import * as fs from 'fs';
import * as path from 'path';

// Mock better-sqlite3
const mockDatabase = {
  prepare: vi.fn(),
  exec: vi.fn(),
  close: vi.fn(),
  backup: vi.fn(),
  pragma: vi.fn(),
  transaction: vi.fn(),
  open: true,
  inTransaction: false,
  memory: false,
  readonly: false,
  name: ':memory:'
};

vi.mock('better-sqlite3', () => {
  return {
    default: vi.fn(() => mockDatabase)
  };
});

describe('DatabaseManager', () => {
  let dbManager: DatabaseManager;
  let testDbPath: string;
  let config: DatabaseConfig;

  beforeAll(() => {
    // Create test directory
    testDbPath = path.join(__dirname, 'test-db');
    if (!fs.existsSync(testDbPath)) {
      fs.mkdirSync(testDbPath, { recursive: true });
    }
  });

  afterAll(() => {
    // Clean up test directory
    if (fs.existsSync(testDbPath)) {
      fs.rmSync(testDbPath, { recursive: true, force: true });
    }
  });

  beforeEach(() => {
    config = {
      path: path.join(testDbPath, 'test.db'),
      timeout: 5000,
      verbose: false,
      fileMustExist: false,
      readonly: false,
      enableWAL: true,
      enableForeignKeys: true,
      cacheSize: 2000,
      mmapSize: 268435456,
      synchronous: 'NORMAL',
      journalMode: 'WAL',
      tempStore: 'MEMORY',
      lockingMode: 'NORMAL',
      autoVacuum: 'INCREMENTAL',
      pageSize: 4096,
      maxConnections: 10,
      connectionTimeout: 30000,
      retryAttempts: 3,
      retryDelay: 1000,
      enableLogging: true,
      logLevel: LogLevel.INFO
    };

    // Reset mocks
    vi.clearAllMocks();
    mockDatabase.open = true;
    mockDatabase.inTransaction = false;
  });

  afterEach(async () => {
    if (dbManager) {
      await dbManager.close();
    }
  });

  describe('Initialization', () => {
    it('should initialize with default configuration', () => {
      dbManager = new DatabaseManager();
      expect(dbManager).toBeDefined();
      expect(dbManager.isConnected()).toBe(false);
    });

    it('should initialize with custom configuration', () => {
      dbManager = new DatabaseManager(config);
      expect(dbManager).toBeDefined();
      expect(dbManager.isConnected()).toBe(false);
    });

    it('should validate configuration on initialization', () => {
      const invalidConfig = { ...config, timeout: -1 };
      expect(() => new DatabaseManager(invalidConfig)).toThrow();
    });

    it('should create database directory if it does not exist', async () => {
      const newDbPath = path.join(testDbPath, 'new-dir', 'test.db');
      const newConfig = { ...config, path: newDbPath };
      
      dbManager = new DatabaseManager(newConfig);
      await dbManager.connect();
      
      expect(fs.existsSync(path.dirname(newDbPath))).toBe(true);
    });
  });

  describe('Connection Management', () => {
    beforeEach(() => {
      dbManager = new DatabaseManager(config);
    });

    it('should connect to database successfully', async () => {
      await dbManager.connect();
      expect(dbManager.isConnected()).toBe(true);
    });

    it('should handle connection errors gracefully', async () => {
      const Database = require('better-sqlite3').default;
      Database.mockImplementation(() => {
        throw new Error('Connection failed');
      });

      await expect(dbManager.connect()).rejects.toThrow();
      expect(dbManager.isConnected()).toBe(false);
    });

    it('should close connection properly', async () => {
      await dbManager.connect();
      expect(dbManager.isConnected()).toBe(true);
      
      await dbManager.close();
      expect(dbManager.isConnected()).toBe(false);
      expect(mockDatabase.close).toHaveBeenCalled();
    });

    it('should handle multiple connection attempts', async () => {
      await dbManager.connect();
      await dbManager.connect(); // Should not throw
      expect(dbManager.isConnected()).toBe(true);
    });

    it('should handle close on already closed connection', async () => {
      await dbManager.connect();
      await dbManager.close();
      await dbManager.close(); // Should not throw
      expect(dbManager.isConnected()).toBe(false);
    });

    it('should validate connection health', async () => {
      await dbManager.connect();
      const isHealthy = await dbManager.validateConnection();
      expect(isHealthy).toBe(true);
    });

    it('should detect unhealthy connection', async () => {
      await dbManager.connect();
      mockDatabase.open = false;
      
      const isHealthy = await dbManager.validateConnection();
      expect(isHealthy).toBe(false);
    });
  });

  describe('PRAGMA Configuration', () => {
    beforeEach(async () => {
      dbManager = new DatabaseManager(config);
      await dbManager.connect();
    });

    it('should configure WAL mode when enabled', () => {
      expect(mockDatabase.pragma).toHaveBeenCalledWith('journal_mode = WAL');
    });

    it('should configure foreign keys when enabled', () => {
      expect(mockDatabase.pragma).toHaveBeenCalledWith('foreign_keys = ON');
    });

    it('should configure cache size', () => {
      expect(mockDatabase.pragma).toHaveBeenCalledWith(`cache_size = ${config.cacheSize}`);
    });

    it('should configure synchronous mode', () => {
      expect(mockDatabase.pragma).toHaveBeenCalledWith(`synchronous = ${config.synchronous}`);
    });

    it('should configure page size', () => {
      expect(mockDatabase.pragma).toHaveBeenCalledWith(`page_size = ${config.pageSize}`);
    });
  });

  describe('Error Handling', () => {
    beforeEach(() => {
      dbManager = new DatabaseManager(config);
    });

    it('should handle database file not found error', async () => {
      const Database = require('better-sqlite3').default;
      Database.mockImplementation(() => {
        throw new Error('SQLITE_CANTOPEN: unable to open database file');
      });

      await expect(dbManager.connect()).rejects.toThrow();
    });

    it('should handle permission denied error', async () => {
      const Database = require('better-sqlite3').default;
      Database.mockImplementation(() => {
        throw new Error('SQLITE_PERM: access permission denied');
      });

      await expect(dbManager.connect()).rejects.toThrow();
    });

    it('should handle disk full error', async () => {
      const Database = require('better-sqlite3').default;
      Database.mockImplementation(() => {
        throw new Error('SQLITE_FULL: database or disk is full');
      });

      await expect(dbManager.connect()).rejects.toThrow();
    });

    it('should retry connection on transient errors', async () => {
      const Database = require('better-sqlite3').default;
      let attempts = 0;
      Database.mockImplementation(() => {
        attempts++;
        if (attempts < 3) {
          throw new Error('SQLITE_BUSY: database is locked');
        }
        return mockDatabase;
      });

      await dbManager.connect();
      expect(attempts).toBe(3);
      expect(dbManager.isConnected()).toBe(true);
    });
  });

  describe('Backup Operations', () => {
    beforeEach(async () => {
      dbManager = new DatabaseManager(config);
      await dbManager.connect();
    });

    it('should create backup successfully', async () => {
      const backupPath = path.join(testDbPath, 'backup.db');
      mockDatabase.backup.mockReturnValue({
        transfer: vi.fn().mockReturnValue({ totalPages: 100, remainingPages: 0 }),
        close: vi.fn()
      });

      await dbManager.backup(backupPath);
      expect(mockDatabase.backup).toHaveBeenCalledWith(backupPath);
    });

    it('should handle backup errors', async () => {
      const backupPath = path.join(testDbPath, 'backup.db');
      mockDatabase.backup.mockImplementation(() => {
        throw new Error('Backup failed');
      });

      await expect(dbManager.backup(backupPath)).rejects.toThrow();
    });

    it('should track backup progress', async () => {
      const backupPath = path.join(testDbPath, 'backup.db');
      const mockBackup = {
        transfer: vi.fn().mockReturnValue({ totalPages: 100, remainingPages: 50 }),
        close: vi.fn()
      };
      mockDatabase.backup.mockReturnValue(mockBackup);

      const progressCallback = vi.fn();
      await dbManager.backup(backupPath, progressCallback);
      
      expect(progressCallback).toHaveBeenCalled();
    });
  });

  describe('Statistics and Monitoring', () => {
    beforeEach(async () => {
      dbManager = new DatabaseManager(config);
      await dbManager.connect();
    });

    it('should collect database statistics', async () => {
      mockDatabase.pragma.mockReturnValue([{ page_count: 100, page_size: 4096 }]);
      
      const stats = await dbManager.getStats();
      expect(stats).toBeDefined();
      expect(stats.isConnected).toBe(true);
      expect(stats.connectionCount).toBe(1);
    });

    it('should track query metrics', async () => {
      const initialStats = await dbManager.getStats();
      expect(initialStats.queryCount).toBe(0);
      
      // Simulate query execution
      dbManager['updateQueryMetrics']('SELECT * FROM test', [], 100, 5);
      
      const updatedStats = await dbManager.getStats();
      expect(updatedStats.queryCount).toBe(1);
      expect(updatedStats.totalQueryTime).toBe(100);
    });

    it('should reset statistics', async () => {
      // Add some metrics
      dbManager['updateQueryMetrics']('SELECT * FROM test', [], 100, 5);
      
      let stats = await dbManager.getStats();
      expect(stats.queryCount).toBe(1);
      
      dbManager.resetStats();
      
      stats = await dbManager.getStats();
      expect(stats.queryCount).toBe(0);
      expect(stats.totalQueryTime).toBe(0);
    });
  });

  describe('Configuration Updates', () => {
    beforeEach(async () => {
      dbManager = new DatabaseManager(config);
      await dbManager.connect();
    });

    it('should update configuration', () => {
      const newConfig = { ...config, timeout: 10000 };
      dbManager.updateConfig(newConfig);
      
      const currentConfig = dbManager.getConfig();
      expect(currentConfig.timeout).toBe(10000);
    });

    it('should validate configuration updates', () => {
      const invalidConfig = { ...config, timeout: -1 };
      expect(() => dbManager.updateConfig(invalidConfig)).toThrow();
    });
  });

  describe('Edge Cases', () => {
    it('should handle empty database path', () => {
      const emptyConfig = { ...config, path: '' };
      expect(() => new DatabaseManager(emptyConfig)).toThrow();
    });

    it('should handle very long database path', () => {
      const longPath = 'a'.repeat(1000) + '.db';
      const longConfig = { ...config, path: longPath };
      
      dbManager = new DatabaseManager(longConfig);
      // Should not throw during initialization
      expect(dbManager).toBeDefined();
    });

    it('should handle concurrent connection attempts', async () => {
      dbManager = new DatabaseManager(config);
      
      const promises = Array(10).fill(null).map(() => dbManager.connect());
      await Promise.all(promises);
      
      expect(dbManager.isConnected()).toBe(true);
    });

    it('should handle memory database configuration', async () => {
      const memoryConfig = { ...config, path: ':memory:' };
      dbManager = new DatabaseManager(memoryConfig);
      
      await dbManager.connect();
      expect(dbManager.isConnected()).toBe(true);
    });

    it('should handle readonly database configuration', async () => {
      const readonlyConfig = { ...config, readonly: true };
      dbManager = new DatabaseManager(readonlyConfig);
      
      await dbManager.connect();
      expect(dbManager.isConnected()).toBe(true);
    });
  });

  describe('Resource Cleanup', () => {
    it('should clean up resources on process exit', async () => {
      dbManager = new DatabaseManager(config);
      await dbManager.connect();
      
      // Simulate process exit
      process.emit('SIGINT', 'SIGINT');
      
      // Should not throw and should clean up properly
      expect(mockDatabase.close).toHaveBeenCalled();
    });

    it('should handle cleanup errors gracefully', async () => {
      dbManager = new DatabaseManager(config);
      await dbManager.connect();
      
      mockDatabase.close.mockImplementation(() => {
        throw new Error('Close failed');
      });
      
      // Should not throw
      await expect(dbManager.close()).resolves.not.toThrow();
    });
  });
});