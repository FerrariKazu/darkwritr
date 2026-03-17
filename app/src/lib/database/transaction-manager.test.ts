/**
 * Comprehensive unit tests for TransactionManager
 * Tests nested transactions, rollback, retry mechanisms, and edge cases
 */

import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest';
import { TransactionManager, TransactionExecutor } from './transaction-manager';
import { DatabaseManager } from './database-manager';
import { PreparedStatementManager } from './prepared-statement-manager';

// Mock transaction function
const mockTransaction = vi.fn();

// Mock database
const mockDatabase = {
  transaction: vi.fn(() => mockTransaction),
  prepare: vi.fn(),
  exec: vi.fn(),
  inTransaction: false,
  open: true
};

// Mock DatabaseManager
const mockDbManager = {
  getDatabase: vi.fn(() => mockDatabase),
  isConnected: vi.fn(() => true),
  validateConnection: vi.fn(() => Promise.resolve(true))
} as unknown as DatabaseManager;

// Mock PreparedStatementManager
const mockStmtManager = {
  run: vi.fn(),
  get: vi.fn(),
  all: vi.fn(),
  prepare: vi.fn()
} as unknown as PreparedStatementManager;

describe('TransactionExecutor', () => {
  let executor: TransactionExecutor;

  beforeEach(() => {
    executor = new TransactionExecutor(mockDbManager, mockStmtManager);
    vi.clearAllMocks();
  });

  describe('Basic Transaction Operations', () => {
    it('should execute simple transaction', async () => {
      const callback = vi.fn().mockResolvedValue('success');
      mockTransaction.mockReturnValue('success');
      
      const result = await executor.execute(callback);
      
      expect(result).toBe('success');
      expect(mockDatabase.transaction).toHaveBeenCalled();
      expect(mockTransaction).toHaveBeenCalledWith(callback);
    });

    it('should handle transaction callback errors', async () => {
      const error = new Error('Transaction failed');
      const callback = vi.fn().mockRejectedValue(error);
      mockTransaction.mockImplementation((cb) => {
        throw error;
      });
      
      await expect(executor.execute(callback)).rejects.toThrow('Transaction failed');
    });

    it('should execute immediate transaction', async () => {
      const callback = vi.fn().mockResolvedValue('immediate');
      mockDatabase.transaction.mockReturnValue(mockTransaction);
      mockTransaction.mockReturnValue('immediate');
      
      const result = await executor.executeImmediate(callback);
      
      expect(result).toBe('immediate');
      expect(mockDatabase.transaction).toHaveBeenCalledWith(callback, { immediate: true });
    });

    it('should execute exclusive transaction', async () => {
      const callback = vi.fn().mockResolvedValue('exclusive');
      mockDatabase.transaction.mockReturnValue(mockTransaction);
      mockTransaction.mockReturnValue('exclusive');
      
      const result = await executor.executeExclusive(callback);
      
      expect(result).toBe('exclusive');
      expect(mockDatabase.transaction).toHaveBeenCalledWith(callback, { exclusive: true });
    });
  });

  describe('Transaction Context', () => {
    it('should provide transaction context to callback', async () => {
      let capturedContext: any;
      const callback = vi.fn().mockImplementation((ctx) => {
        capturedContext = ctx;
        return 'success';
      });
      mockTransaction.mockImplementation((cb) => cb({}));
      
      await executor.execute(callback);
      
      expect(capturedContext).toBeDefined();
      expect(typeof capturedContext.run).toBe('function');
      expect(typeof capturedContext.get).toBe('function');
      expect(typeof capturedContext.all).toBe('function');
    });

    it('should execute queries within transaction context', async () => {
      mockStmtManager.run = vi.fn().mockResolvedValue({ changes: 1 });
      
      const callback = vi.fn().mockImplementation(async (ctx) => {
        return await ctx.run('INSERT INTO test VALUES (?)', [1]);
      });
      mockTransaction.mockImplementation(async (cb) => await cb({}));
      
      const result = await executor.execute(callback);
      
      expect(result.changes).toBe(1);
      expect(mockStmtManager.run).toHaveBeenCalledWith('INSERT INTO test VALUES (?)', [1]);
    });
  });

  describe('Error Handling', () => {
    it('should handle database connection errors', async () => {
      mockDbManager.isConnected = vi.fn(() => false);
      
      const callback = vi.fn();
      await expect(executor.execute(callback)).rejects.toThrow();
    });

    it('should handle transaction preparation errors', async () => {
      mockDatabase.transaction.mockImplementation(() => {
        throw new Error('Transaction preparation failed');
      });
      
      const callback = vi.fn();
      await expect(executor.execute(callback)).rejects.toThrow();
    });
  });
});

describe('TransactionManager', () => {
  let manager: TransactionManager;

  beforeEach(() => {
    manager = new TransactionManager(mockDbManager, mockStmtManager);
    vi.clearAllMocks();
  });

  afterEach(() => {
    manager.close();
  });

  describe('Basic Transaction Management', () => {
    it('should execute transaction with default options', async () => {
      const callback = vi.fn().mockResolvedValue('success');
      mockTransaction.mockReturnValue('success');
      
      const result = await manager.transaction(callback);
      
      expect(result).toBe('success');
      expect(mockDatabase.transaction).toHaveBeenCalled();
    });

    it('should execute transaction with custom options', async () => {
      const callback = vi.fn().mockResolvedValue('success');
      const options = { 
        isolationLevel: 'SERIALIZABLE' as const,
        timeout: 5000,
        retryAttempts: 2
      };
      
      mockTransaction.mockReturnValue('success');
      
      const result = await manager.transaction(callback, options);
      
      expect(result).toBe('success');
    });

    it('should handle transaction timeout', async () => {
      const callback = vi.fn().mockImplementation(() => {
        return new Promise(resolve => setTimeout(resolve, 2000));
      });
      
      const options = { timeout: 100 };
      
      await expect(manager.transaction(callback, options)).rejects.toThrow();
    });
  });

  describe('Nested Transactions with Savepoints', () => {
    it('should create and use savepoints for nested transactions', async () => {
      const outerCallback = vi.fn().mockImplementation(async (ctx) => {
        await ctx.run('INSERT INTO test VALUES (1)');
        
        return await manager.transaction(async (innerCtx) => {
          await innerCtx.run('INSERT INTO test VALUES (2)');
          return 'nested success';
        });
      });
      
      mockTransaction.mockImplementation(async (cb) => await cb({}));
      mockStmtManager.run = vi.fn().mockResolvedValue({ changes: 1 });
      
      const result = await manager.transaction(outerCallback);
      
      expect(result).toBe('nested success');
      expect(mockStmtManager.run).toHaveBeenCalledTimes(2);
    });

    it('should rollback to savepoint on nested transaction failure', async () => {
      const outerCallback = vi.fn().mockImplementation(async (ctx) => {
        await ctx.run('INSERT INTO test VALUES (1)');
        
        try {
          await manager.transaction(async (innerCtx) => {
            await innerCtx.run('INSERT INTO test VALUES (2)');
            throw new Error('Nested transaction failed');
          });
        } catch (error) {
          // Outer transaction should continue
          return 'outer success';
        }
      });
      
      mockTransaction.mockImplementation(async (cb) => await cb({}));
      mockStmtManager.run = vi.fn().mockResolvedValue({ changes: 1 });
      
      const result = await manager.transaction(outerCallback);
      
      expect(result).toBe('outer success');
    });

    it('should handle multiple levels of nesting', async () => {
      const callback = vi.fn().mockImplementation(async (ctx) => {
        await ctx.run('INSERT INTO level1 VALUES (1)');
        
        return await manager.transaction(async (ctx2) => {
          await ctx2.run('INSERT INTO level2 VALUES (1)');
          
          return await manager.transaction(async (ctx3) => {
            await ctx3.run('INSERT INTO level3 VALUES (1)');
            return 'deeply nested success';
          });
        });
      });
      
      mockTransaction.mockImplementation(async (cb) => await cb({}));
      mockStmtManager.run = vi.fn().mockResolvedValue({ changes: 1 });
      
      const result = await manager.transaction(callback);
      
      expect(result).toBe('deeply nested success');
      expect(mockStmtManager.run).toHaveBeenCalledTimes(3);
    });
  });

  describe('Retry Mechanism', () => {
    it('should retry on deadlock errors', async () => {
      let attempts = 0;
      const callback = vi.fn().mockImplementation(() => {
        attempts++;
        if (attempts < 3) {
          throw new Error('SQLITE_BUSY: database is locked');
        }
        return 'success after retry';
      });
      
      mockTransaction.mockImplementation((cb) => cb());
      
      const result = await manager.transaction(callback, { retryAttempts: 3 });
      
      expect(result).toBe('success after retry');
      expect(attempts).toBe(3);
    });

    it('should use exponential backoff for retries', async () => {
      const startTime = Date.now();
      let attempts = 0;
      
      const callback = vi.fn().mockImplementation(() => {
        attempts++;
        if (attempts < 3) {
          throw new Error('SQLITE_BUSY: database is locked');
        }
        return 'success';
      });
      
      mockTransaction.mockImplementation((cb) => cb());
      
      await manager.transaction(callback, { 
        retryAttempts: 3,
        retryDelay: 100,
        retryBackoffMultiplier: 2
      });
      
      const elapsed = Date.now() - startTime;
      // Should have waited at least 100ms + 200ms = 300ms
      expect(elapsed).toBeGreaterThan(250);
    });

    it('should not retry non-retryable errors', async () => {
      let attempts = 0;
      const callback = vi.fn().mockImplementation(() => {
        attempts++;
        throw new Error('SQLITE_CONSTRAINT: constraint violation');
      });
      
      mockTransaction.mockImplementation((cb) => cb());
      
      await expect(manager.transaction(callback, { retryAttempts: 3 })).rejects.toThrow();
      expect(attempts).toBe(1);
    });

    it('should give up after max retry attempts', async () => {
      let attempts = 0;
      const callback = vi.fn().mockImplementation(() => {
        attempts++;
        throw new Error('SQLITE_BUSY: database is locked');
      });
      
      mockTransaction.mockImplementation((cb) => cb());
      
      await expect(manager.transaction(callback, { retryAttempts: 2 })).rejects.toThrow();
      expect(attempts).toBe(3); // Initial attempt + 2 retries
    });
  });

  describe('Event Emission', () => {
    it('should emit transaction start event', async () => {
      const startListener = vi.fn();
      manager.on('transactionStart', startListener);
      
      const callback = vi.fn().mockResolvedValue('success');
      mockTransaction.mockReturnValue('success');
      
      await manager.transaction(callback);
      
      expect(startListener).toHaveBeenCalled();
    });

    it('should emit transaction commit event', async () => {
      const commitListener = vi.fn();
      manager.on('transactionCommit', commitListener);
      
      const callback = vi.fn().mockResolvedValue('success');
      mockTransaction.mockReturnValue('success');
      
      await manager.transaction(callback);
      
      expect(commitListener).toHaveBeenCalled();
    });

    it('should emit transaction rollback event on error', async () => {
      const rollbackListener = vi.fn();
      manager.on('transactionRollback', rollbackListener);
      
      const callback = vi.fn().mockImplementation(() => {
        throw new Error('Transaction failed');
      });
      mockTransaction.mockImplementation((cb) => {
        throw new Error('Transaction failed');
      });
      
      await expect(manager.transaction(callback)).rejects.toThrow();
      expect(rollbackListener).toHaveBeenCalled();
    });

    it('should emit retry event on retry attempts', async () => {
      const retryListener = vi.fn();
      manager.on('transactionRetry', retryListener);
      
      let attempts = 0;
      const callback = vi.fn().mockImplementation(() => {
        attempts++;
        if (attempts < 2) {
          throw new Error('SQLITE_BUSY: database is locked');
        }
        return 'success';
      });
      
      mockTransaction.mockImplementation((cb) => cb());
      
      await manager.transaction(callback, { retryAttempts: 2 });
      
      expect(retryListener).toHaveBeenCalled();
    });
  });

  describe('Statistics and Monitoring', () => {
    it('should track transaction statistics', async () => {
      const callback = vi.fn().mockResolvedValue('success');
      mockTransaction.mockReturnValue('success');
      
      await manager.transaction(callback);
      
      const stats = manager.getStats();
      expect(stats.totalTransactions).toBe(1);
      expect(stats.successfulTransactions).toBe(1);
      expect(stats.failedTransactions).toBe(0);
    });

    it('should track failed transactions', async () => {
      const callback = vi.fn().mockImplementation(() => {
        throw new Error('Transaction failed');
      });
      mockTransaction.mockImplementation((cb) => {
        throw new Error('Transaction failed');
      });
      
      await expect(manager.transaction(callback)).rejects.toThrow();
      
      const stats = manager.getStats();
      expect(stats.totalTransactions).toBe(1);
      expect(stats.successfulTransactions).toBe(0);
      expect(stats.failedTransactions).toBe(1);
    });

    it('should track retry statistics', async () => {
      let attempts = 0;
      const callback = vi.fn().mockImplementation(() => {
        attempts++;
        if (attempts < 3) {
          throw new Error('SQLITE_BUSY: database is locked');
        }
        return 'success';
      });
      
      mockTransaction.mockImplementation((cb) => cb());
      
      await manager.transaction(callback, { retryAttempts: 3 });
      
      const stats = manager.getStats();
      expect(stats.totalRetries).toBe(2);
    });

    it('should track transaction duration', async () => {
      const callback = vi.fn().mockImplementation(async () => {
        await new Promise(resolve => setTimeout(resolve, 50));
        return 'success';
      });
      mockTransaction.mockImplementation(async (cb) => await cb());
      
      await manager.transaction(callback);
      
      const stats = manager.getStats();
      expect(stats.averageTransactionTime).toBeGreaterThan(0);
    });

    it('should reset statistics', async () => {
      const callback = vi.fn().mockResolvedValue('success');
      mockTransaction.mockReturnValue('success');
      
      await manager.transaction(callback);
      
      let stats = manager.getStats();
      expect(stats.totalTransactions).toBe(1);
      
      manager.resetStats();
      
      stats = manager.getStats();
      expect(stats.totalTransactions).toBe(0);
    });
  });

  describe('Isolation Levels', () => {
    it('should handle READ_UNCOMMITTED isolation level', async () => {
      const callback = vi.fn().mockResolvedValue('success');
      mockTransaction.mockReturnValue('success');
      
      await manager.transaction(callback, { isolationLevel: 'READ_UNCOMMITTED' });
      
      expect(mockStmtManager.run).toHaveBeenCalledWith('PRAGMA read_uncommitted = ON');
    });

    it('should handle SERIALIZABLE isolation level', async () => {
      const callback = vi.fn().mockResolvedValue('success');
      mockTransaction.mockReturnValue('success');
      
      await manager.transaction(callback, { isolationLevel: 'SERIALIZABLE' });
      
      expect(mockStmtManager.run).toHaveBeenCalledWith('BEGIN IMMEDIATE');
    });
  });

  describe('Resource Management', () => {
    it('should clean up resources on close', () => {
      manager.close();
      
      // Should not throw
      expect(() => manager.close()).not.toThrow();
    });

    it('should handle cleanup errors gracefully', () => {
      // Mock error during cleanup
      const originalRemoveAllListeners = manager.removeAllListeners;
      manager.removeAllListeners = vi.fn().mockImplementation(() => {
        throw new Error('Cleanup error');
      });
      
      // Should not throw
      expect(() => manager.close()).not.toThrow();
      
      // Restore original method
      manager.removeAllListeners = originalRemoveAllListeners;
    });
  });

  describe('Edge Cases', () => {
    it('should handle concurrent transaction attempts', async () => {
      const callback = vi.fn().mockResolvedValue('success');
      mockTransaction.mockReturnValue('success');
      
      const promises = Array(10).fill(null).map(() => manager.transaction(callback));
      const results = await Promise.all(promises);
      
      expect(results).toHaveLength(10);
      results.forEach(result => expect(result).toBe('success'));
    });

    it('should handle very long transactions', async () => {
      const callback = vi.fn().mockImplementation(async () => {
        await new Promise(resolve => setTimeout(resolve, 100));
        return 'long transaction success';
      });
      mockTransaction.mockImplementation(async (cb) => await cb());
      
      const result = await manager.transaction(callback, { timeout: 200 });
      
      expect(result).toBe('long transaction success');
    });

    it('should handle empty transaction callback', async () => {
      const callback = vi.fn().mockResolvedValue(undefined);
      mockTransaction.mockReturnValue(undefined);
      
      const result = await manager.transaction(callback);
      
      expect(result).toBeUndefined();
    });
  });
});