/**
 * Comprehensive unit tests for PreparedStatementManager
 * Tests prepared statement caching, optimization, and query execution
 */

import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest';
import { PreparedStatementManager, PreparedStatementCache } from './prepared-statement-manager';
import { DatabaseManager } from './database-manager';

// Mock better-sqlite3 statement
const mockStatement = {
  run: vi.fn(),
  get: vi.fn(),
  all: vi.fn(),
  iterate: vi.fn(),
  pluck: vi.fn(),
  expand: vi.fn(),
  raw: vi.fn(),
  bind: vi.fn(),
  columns: vi.fn(),
  busy: false,
  readonly: false,
  source: 'SELECT * FROM test WHERE id = ?'
};

// Mock database
const mockDatabase = {
  prepare: vi.fn(() => mockStatement),
  exec: vi.fn(),
  close: vi.fn(),
  open: true,
  inTransaction: false
};

// Mock DatabaseManager
const mockDbManager = {
  getDatabase: vi.fn(() => mockDatabase),
  isConnected: vi.fn(() => true),
  validateConnection: vi.fn(() => Promise.resolve(true))
} as unknown as DatabaseManager;

describe('PreparedStatementCache', () => {
  let cache: PreparedStatementCache;

  beforeEach(() => {
    cache = new PreparedStatementCache(5); // Small cache for testing
    vi.clearAllMocks();
  });

  describe('Basic Operations', () => {
    it('should store and retrieve statements', () => {
      const sql = 'SELECT * FROM test WHERE id = ?';
      cache.set(sql, mockStatement);
      
      const retrieved = cache.get(sql);
      expect(retrieved).toBe(mockStatement);
    });

    it('should return undefined for non-existent statements', () => {
      const retrieved = cache.get('SELECT * FROM nonexistent');
      expect(retrieved).toBeUndefined();
    });

    it('should check if statement exists', () => {
      const sql = 'SELECT * FROM test WHERE id = ?';
      expect(cache.has(sql)).toBe(false);
      
      cache.set(sql, mockStatement);
      expect(cache.has(sql)).toBe(true);
    });

    it('should delete statements', () => {
      const sql = 'SELECT * FROM test WHERE id = ?';
      cache.set(sql, mockStatement);
      expect(cache.has(sql)).toBe(true);
      
      cache.delete(sql);
      expect(cache.has(sql)).toBe(false);
    });

    it('should clear all statements', () => {
      cache.set('SELECT 1', mockStatement);
      cache.set('SELECT 2', mockStatement);
      expect(cache.size()).toBe(2);
      
      cache.clear();
      expect(cache.size()).toBe(0);
    });
  });

  describe('LRU Eviction', () => {
    it('should evict least recently used statements when cache is full', () => {
      // Fill cache to capacity
      for (let i = 0; i < 5; i++) {
        cache.set(`SELECT ${i}`, mockStatement);
      }
      expect(cache.size()).toBe(5);
      
      // Add one more - should evict the first one
      cache.set('SELECT 5', mockStatement);
      expect(cache.size()).toBe(5);
      expect(cache.has('SELECT 0')).toBe(false);
      expect(cache.has('SELECT 5')).toBe(true);
    });

    it('should update access order on get', () => {
      // Fill cache
      for (let i = 0; i < 5; i++) {
        cache.set(`SELECT ${i}`, mockStatement);
      }
      
      // Access the first statement to make it most recently used
      cache.get('SELECT 0');
      
      // Add new statement - should evict 'SELECT 1' instead of 'SELECT 0'
      cache.set('SELECT 5', mockStatement);
      expect(cache.has('SELECT 0')).toBe(true);
      expect(cache.has('SELECT 1')).toBe(false);
    });

    it('should update access order on set for existing statements', () => {
      // Fill cache
      for (let i = 0; i < 5; i++) {
        cache.set(`SELECT ${i}`, mockStatement);
      }
      
      // Update existing statement
      cache.set('SELECT 0', mockStatement);
      
      // Add new statement
      cache.set('SELECT 5', mockStatement);
      expect(cache.has('SELECT 0')).toBe(true);
      expect(cache.has('SELECT 1')).toBe(false);
    });
  });

  describe('Statistics', () => {
    it('should track cache hits and misses', () => {
      const sql = 'SELECT * FROM test';
      
      // Miss
      cache.get(sql);
      let stats = cache.getStats();
      expect(stats.hits).toBe(0);
      expect(stats.misses).toBe(1);
      
      // Hit
      cache.set(sql, mockStatement);
      cache.get(sql);
      stats = cache.getStats();
      expect(stats.hits).toBe(1);
      expect(stats.misses).toBe(1);
    });

    it('should calculate hit rate correctly', () => {
      const sql = 'SELECT * FROM test';
      cache.set(sql, mockStatement);
      
      // 2 hits, 1 miss
      cache.get(sql);
      cache.get(sql);
      cache.get('nonexistent');
      
      const stats = cache.getStats();
      expect(stats.hitRate).toBeCloseTo(0.67, 2);
    });

    it('should reset statistics', () => {
      cache.set('SELECT 1', mockStatement);
      cache.get('SELECT 1');
      cache.get('nonexistent');
      
      let stats = cache.getStats();
      expect(stats.hits).toBe(1);
      expect(stats.misses).toBe(1);
      
      cache.resetStats();
      stats = cache.getStats();
      expect(stats.hits).toBe(0);
      expect(stats.misses).toBe(0);
    });
  });
});

describe('PreparedStatementManager', () => {
  let manager: PreparedStatementManager;

  beforeEach(() => {
    manager = new PreparedStatementManager(mockDbManager);
    vi.clearAllMocks();
  });

  afterEach(() => {
    manager.close();
  });

  describe('Statement Preparation', () => {
    it('should prepare and cache statements', async () => {
      const sql = 'SELECT * FROM test WHERE id = ?';
      const statement = await manager.prepare(sql);
      
      expect(mockDatabase.prepare).toHaveBeenCalledWith(sql);
      expect(statement).toBe(mockStatement);
      
      // Second call should use cache
      const statement2 = await manager.prepare(sql);
      expect(statement2).toBe(mockStatement);
      expect(mockDatabase.prepare).toHaveBeenCalledTimes(1);
    });

    it('should handle preparation errors', async () => {
      mockDatabase.prepare.mockImplementation(() => {
        throw new Error('SQL syntax error');
      });
      
      await expect(manager.prepare('INVALID SQL')).rejects.toThrow();
    });

    it('should validate connection before preparing', async () => {
      mockDbManager.isConnected = vi.fn(() => false);
      
      await expect(manager.prepare('SELECT 1')).rejects.toThrow();
    });
  });

  describe('Query Execution', () => {
    beforeEach(() => {
      mockStatement.run.mockReturnValue({ changes: 1, lastInsertRowid: 1 });
      mockStatement.get.mockReturnValue({ id: 1, name: 'test' });
      mockStatement.all.mockReturnValue([{ id: 1, name: 'test' }, { id: 2, name: 'test2' }]);
    });

    it('should execute run queries', async () => {
      const sql = 'INSERT INTO test (name) VALUES (?)';
      const params = ['test'];
      
      const result = await manager.run(sql, params);
      
      expect(mockStatement.run).toHaveBeenCalledWith(params);
      expect(result.changes).toBe(1);
      expect(result.lastInsertRowid).toBe(1);
    });

    it('should execute get queries', async () => {
      const sql = 'SELECT * FROM test WHERE id = ?';
      const params = [1];
      
      const result = await manager.get(sql, params);
      
      expect(mockStatement.get).toHaveBeenCalledWith(params);
      expect(result).toEqual({ id: 1, name: 'test' });
    });

    it('should execute all queries', async () => {
      const sql = 'SELECT * FROM test';
      
      const result = await manager.all(sql);
      
      expect(mockStatement.all).toHaveBeenCalledWith([]);
      expect(result).toHaveLength(2);
    });

    it('should handle query execution errors', async () => {
      mockStatement.run.mockImplementation(() => {
        throw new Error('Constraint violation');
      });
      
      await expect(manager.run('INSERT INTO test VALUES (?)', [1])).rejects.toThrow();
    });
  });

  describe('Batch Operations', () => {
    it('should execute batch inserts', async () => {
      const sql = 'INSERT INTO test (name) VALUES (?)';
      const paramSets = [['test1'], ['test2'], ['test3']];
      
      mockStatement.run
        .mockReturnValueOnce({ changes: 1, lastInsertRowid: 1 })
        .mockReturnValueOnce({ changes: 1, lastInsertRowid: 2 })
        .mockReturnValueOnce({ changes: 1, lastInsertRowid: 3 });
      
      const results = await manager.runBatch(sql, paramSets);
      
      expect(results).toHaveLength(3);
      expect(mockStatement.run).toHaveBeenCalledTimes(3);
      expect(results[0].lastInsertRowid).toBe(1);
      expect(results[2].lastInsertRowid).toBe(3);
    });

    it('should handle batch execution errors', async () => {
      const sql = 'INSERT INTO test (name) VALUES (?)';
      const paramSets = [['test1'], ['test2']];
      
      mockStatement.run
        .mockReturnValueOnce({ changes: 1, lastInsertRowid: 1 })
        .mockImplementationOnce(() => {
          throw new Error('Constraint violation');
        });
      
      await expect(manager.runBatch(sql, paramSets)).rejects.toThrow();
    });

    it('should execute batch with transaction', async () => {
      const sql = 'INSERT INTO test (name) VALUES (?)';
      const paramSets = [['test1'], ['test2']];
      
      mockStatement.run.mockReturnValue({ changes: 1, lastInsertRowid: 1 });
      
      const results = await manager.runBatch(sql, paramSets, { useTransaction: true });
      
      expect(results).toHaveLength(2);
      expect(mockStatement.run).toHaveBeenCalledTimes(2);
    });
  });

  describe('Iterator Operations', () => {
    it('should create query iterator', async () => {
      const sql = 'SELECT * FROM test';
      const mockIterator = {
        [Symbol.iterator]: function* () {
          yield { id: 1, name: 'test1' };
          yield { id: 2, name: 'test2' };
        }
      };
      
      mockStatement.iterate.mockReturnValue(mockIterator);
      
      const iterator = await manager.iterate(sql);
      const results = Array.from(iterator);
      
      expect(results).toHaveLength(2);
      expect(results[0]).toEqual({ id: 1, name: 'test1' });
    });

    it('should handle iterator errors', async () => {
      mockStatement.iterate.mockImplementation(() => {
        throw new Error('Iterator error');
      });
      
      await expect(manager.iterate('SELECT * FROM test')).rejects.toThrow();
    });
  });

  describe('Update Operations', () => {
    it('should execute update queries', async () => {
      const sql = 'UPDATE test SET name = ? WHERE id = ?';
      const params = ['updated', 1];
      
      mockStatement.run.mockReturnValue({ changes: 1, lastInsertRowid: 0 });
      
      const result = await manager.update(sql, params);
      
      expect(result.changes).toBe(1);
      expect(mockStatement.run).toHaveBeenCalledWith(params);
    });

    it('should handle update with no changes', async () => {
      const sql = 'UPDATE test SET name = ? WHERE id = ?';
      const params = ['updated', 999];
      
      mockStatement.run.mockReturnValue({ changes: 0, lastInsertRowid: 0 });
      
      const result = await manager.update(sql, params);
      
      expect(result.changes).toBe(0);
    });
  });

  describe('Performance Monitoring', () => {
    it('should track query performance', async () => {
      const sql = 'SELECT * FROM test';
      
      await manager.get(sql);
      
      const stats = manager.getStats();
      expect(stats.totalQueries).toBe(1);
      expect(stats.averageQueryTime).toBeGreaterThan(0);
    });

    it('should identify slow queries', async () => {
      const sql = 'SELECT * FROM test';
      
      // Mock slow query
      mockStatement.get.mockImplementation(() => {
        // Simulate delay
        const start = Date.now();
        while (Date.now() - start < 100) {
          // Busy wait
        }
        return { id: 1 };
      });
      
      await manager.get(sql);
      
      const stats = manager.getStats();
      expect(stats.slowQueries.length).toBeGreaterThan(0);
    });

    it('should reset performance statistics', async () => {
      await manager.get('SELECT 1');
      
      let stats = manager.getStats();
      expect(stats.totalQueries).toBe(1);
      
      manager.resetStats();
      
      stats = manager.getStats();
      expect(stats.totalQueries).toBe(0);
    });
  });

  describe('Cache Management', () => {
    it('should provide cache statistics', () => {
      const stats = manager.getCacheStats();
      expect(stats).toBeDefined();
      expect(stats.size).toBe(0);
      expect(stats.maxSize).toBeGreaterThan(0);
    });

    it('should clear statement cache', async () => {
      await manager.prepare('SELECT 1');
      
      let stats = manager.getCacheStats();
      expect(stats.size).toBe(1);
      
      manager.clearCache();
      
      stats = manager.getCacheStats();
      expect(stats.size).toBe(0);
    });

    it('should optimize cache by removing unused statements', async () => {
      // Prepare multiple statements
      await manager.prepare('SELECT 1');
      await manager.prepare('SELECT 2');
      await manager.prepare('SELECT 3');
      
      let stats = manager.getCacheStats();
      expect(stats.size).toBe(3);
      
      manager.optimizeCache();
      
      // Cache should still contain statements (they were just created)
      stats = manager.getCacheStats();
      expect(stats.size).toBe(3);
    });
  });

  describe('Resource Cleanup', () => {
    it('should close all prepared statements', () => {
      manager.close();
      
      // Should not throw and should clean up properly
      expect(() => manager.close()).not.toThrow();
    });

    it('should handle cleanup errors gracefully', () => {
      // Mock statement that throws on cleanup
      const errorStatement = {
        ...mockStatement,
        finalize: vi.fn(() => {
          throw new Error('Cleanup error');
        })
      };
      
      manager['cache'].set('test', errorStatement);
      
      // Should not throw
      expect(() => manager.close()).not.toThrow();
    });
  });

  describe('Edge Cases', () => {
    it('should handle empty SQL strings', async () => {
      await expect(manager.prepare('')).rejects.toThrow();
    });

    it('should handle null parameters', async () => {
      const sql = 'SELECT * FROM test WHERE name IS ?';
      mockStatement.get.mockReturnValue({ id: 1, name: null });
      
      const result = await manager.get(sql, [null]);
      expect(result.name).toBeNull();
    });

    it('should handle very long SQL queries', async () => {
      const longSql = 'SELECT ' + 'column, '.repeat(1000) + '1 FROM test';
      
      await manager.prepare(longSql);
      expect(mockDatabase.prepare).toHaveBeenCalledWith(longSql);
    });

    it('should handle concurrent statement preparation', async () => {
      const sql = 'SELECT * FROM test';
      
      const promises = Array(10).fill(null).map(() => manager.prepare(sql));
      const statements = await Promise.all(promises);
      
      // All should return the same cached statement
      statements.forEach(stmt => expect(stmt).toBe(mockStatement));
      expect(mockDatabase.prepare).toHaveBeenCalledTimes(1);
    });
  });
});