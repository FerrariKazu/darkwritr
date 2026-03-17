/**
 * Comprehensive performance monitoring and benchmarking system
 * Provides query optimization, performance tracking, and benchmarking utilities
 */

import { EventEmitter } from 'events';
import { dbLogger } from './logger';

export interface QueryMetrics {
  sql: string;
  params?: any[];
  duration: number;
  rowsAffected?: number;
  timestamp: Date;
  operationType: 'SELECT' | 'INSERT' | 'UPDATE' | 'DELETE' | 'OTHER';
  cacheHit?: boolean;
  planningTime?: number;
  executionTime?: number;
}

export interface PerformanceStats {
  totalQueries: number;
  totalDuration: number;
  averageDuration: number;
  minDuration: number;
  maxDuration: number;
  slowQueries: QueryMetrics[];
  fastQueries: QueryMetrics[];
  queriesByType: Record<string, number>;
  cacheHitRate: number;
  throughput: number; // queries per second
  memoryUsage?: number;
  cpuUsage?: number;
}

export interface BenchmarkResult {
  name: string;
  iterations: number;
  totalTime: number;
  averageTime: number;
  minTime: number;
  maxTime: number;
  standardDeviation: number;
  throughput: number;
  memoryUsage: number;
  errors: number;
  percentiles: {
    p50: number;
    p90: number;
    p95: number;
    p99: number;
  };
}

export interface OptimizationSuggestion {
  type: 'INDEX' | 'QUERY_REWRITE' | 'CACHE' | 'SCHEMA' | 'CONFIGURATION';
  priority: 'LOW' | 'MEDIUM' | 'HIGH' | 'CRITICAL';
  description: string;
  sql?: string;
  estimatedImprovement: string;
  implementation: string;
}

export class PerformanceMonitor extends EventEmitter {
  private metrics: QueryMetrics[] = [];
  private readonly maxMetrics = 10000;
  private readonly slowQueryThreshold = 1000; // 1 second
  private readonly fastQueryThreshold = 10; // 10ms
  private startTime = Date.now();
  private isEnabled = true;

  constructor(options: {
    maxMetrics?: number;
    slowQueryThreshold?: number;
    fastQueryThreshold?: number;
    enabled?: boolean;
  } = {}) {
    super();
    this.maxMetrics = options.maxMetrics ?? 10000;
    this.slowQueryThreshold = options.slowQueryThreshold ?? 1000;
    this.fastQueryThreshold = options.fastQueryThreshold ?? 10;
    this.isEnabled = options.enabled ?? true;
  }

  /**
   * Record a query execution
   */
  recordQuery(metrics: Omit<QueryMetrics, 'timestamp' | 'operationType'>): void {
    if (!this.isEnabled) return;

    const fullMetrics: QueryMetrics = {
      ...metrics,
      timestamp: new Date(),
      operationType: this.detectOperationType(metrics.sql)
    };

    this.addMetrics(fullMetrics);
    this.analyzeQuery(fullMetrics);
    this.emit('queryExecuted', fullMetrics);

    // Log slow queries
    if (fullMetrics.duration > this.slowQueryThreshold) {
      dbLogger.warn(`Slow query detected: ${fullMetrics.duration}ms`, {
        operation: 'slow_query',
        query: fullMetrics.sql,
        duration: fullMetrics.duration
      });
      this.emit('slowQuery', fullMetrics);
    }
  }

  /**
   * Get current performance statistics
   */
  getStats(): PerformanceStats {
    if (this.metrics.length === 0) {
      return {
        totalQueries: 0,
        totalDuration: 0,
        averageDuration: 0,
        minDuration: 0,
        maxDuration: 0,
        slowQueries: [],
        fastQueries: [],
        queriesByType: {},
        cacheHitRate: 0,
        throughput: 0
      };
    }

    const durations = this.metrics.map(m => m.duration);
    const totalDuration = durations.reduce((sum, d) => sum + d, 0);
    const cacheHits = this.metrics.filter(m => m.cacheHit).length;
    const uptime = (Date.now() - this.startTime) / 1000; // seconds

    return {
      totalQueries: this.metrics.length,
      totalDuration,
      averageDuration: totalDuration / this.metrics.length,
      minDuration: Math.min(...durations),
      maxDuration: Math.max(...durations),
      slowQueries: this.metrics
        .filter(m => m.duration > this.slowQueryThreshold)
        .sort((a, b) => b.duration - a.duration)
        .slice(0, 10),
      fastQueries: this.metrics
        .filter(m => m.duration < this.fastQueryThreshold)
        .sort((a, b) => a.duration - b.duration)
        .slice(0, 10),
      queriesByType: this.getQueriesByType(),
      cacheHitRate: this.metrics.length > 0 ? cacheHits / this.metrics.length : 0,
      throughput: uptime > 0 ? this.metrics.length / uptime : 0,
      memoryUsage: this.getMemoryUsage(),
      cpuUsage: this.getCpuUsage()
    };
  }

  /**
   * Run a performance benchmark
   */
  async benchmark(
    name: string,
    operation: () => Promise<any>,
    options: {
      iterations?: number;
      warmupIterations?: number;
      timeout?: number;
      concurrent?: boolean;
      concurrency?: number;
    } = {}
  ): Promise<BenchmarkResult> {
    const {
      iterations = 100,
      warmupIterations = 10,
      timeout = 30000,
      concurrent = false,
      concurrency = 10
    } = options;

    dbLogger.info(`Starting benchmark: ${name}`, {
      operation: 'benchmark_start',
      iterations,
      concurrent
    });

    // Warmup
    for (let i = 0; i < warmupIterations; i++) {
      try {
        await operation();
      } catch (error) {
        // Ignore warmup errors
      }
    }

    const times: number[] = [];
    let errors = 0;
    const startMemory = this.getMemoryUsage();

    const runIteration = async (): Promise<number> => {
      const start = performance.now();
      try {
        await operation();
        return performance.now() - start;
      } catch (error) {
        errors++;
        return performance.now() - start;
      }
    };

    const startTime = performance.now();

    if (concurrent) {
      // Run concurrent iterations
      const batches = Math.ceil(iterations / concurrency);
      for (let batch = 0; batch < batches; batch++) {
        const batchSize = Math.min(concurrency, iterations - batch * concurrency);
        const promises = Array(batchSize).fill(null).map(() => runIteration());
        const batchTimes = await Promise.all(promises);
        times.push(...batchTimes);
      }
    } else {
      // Run sequential iterations
      for (let i = 0; i < iterations; i++) {
        const time = await runIteration();
        times.push(time);
      }
    }

    const totalTime = performance.now() - startTime;
    const endMemory = this.getMemoryUsage();

    const result = this.calculateBenchmarkResult(
      name,
      times,
      totalTime,
      endMemory - startMemory,
      errors
    );

    dbLogger.info(`Benchmark completed: ${name}`, {
      operation: 'benchmark_complete',
      result
    });

    this.emit('benchmarkComplete', result);
    return result;
  }

  /**
   * Analyze query patterns and provide optimization suggestions
   */
  getOptimizationSuggestions(): OptimizationSuggestion[] {
    const suggestions: OptimizationSuggestion[] = [];
    const stats = this.getStats();

    // Analyze slow queries
    if (stats.slowQueries.length > 0) {
      const slowQueryPatterns = this.analyzeSlowQueryPatterns(stats.slowQueries);
      suggestions.push(...slowQueryPatterns);
    }

    // Analyze query patterns
    const queryPatterns = this.analyzeQueryPatterns();
    suggestions.push(...queryPatterns);

    // Analyze cache performance
    if (stats.cacheHitRate < 0.8) {
      suggestions.push({
        type: 'CACHE',
        priority: 'MEDIUM',
        description: `Low cache hit rate (${(stats.cacheHitRate * 100).toFixed(1)}%)`,
        estimatedImprovement: '20-40% query performance improvement',
        implementation: 'Increase cache size or review caching strategy'
      });
    }

    // Analyze throughput
    if (stats.throughput < 100) {
      suggestions.push({
        type: 'CONFIGURATION',
        priority: 'HIGH',
        description: `Low throughput (${stats.throughput.toFixed(1)} queries/sec)`,
        estimatedImprovement: '50-100% throughput improvement',
        implementation: 'Optimize database configuration (WAL mode, cache size, etc.)'
      });
    }

    return suggestions.sort((a, b) => {
      const priorityOrder = { CRITICAL: 4, HIGH: 3, MEDIUM: 2, LOW: 1 };
      return priorityOrder[b.priority] - priorityOrder[a.priority];
    });
  }

  /**
   * Generate a performance report
   */
  generateReport(): string {
    const stats = this.getStats();
    const suggestions = this.getOptimizationSuggestions();

    let report = '# Database Performance Report\n\n';
    
    report += '## Overview\n';
    report += `- Total Queries: ${stats.totalQueries}\n`;
    report += `- Average Duration: ${stats.averageDuration.toFixed(2)}ms\n`;
    report += `- Cache Hit Rate: ${(stats.cacheHitRate * 100).toFixed(1)}%\n`;
    report += `- Throughput: ${stats.throughput.toFixed(1)} queries/sec\n\n`;

    if (stats.slowQueries.length > 0) {
      report += '## Slow Queries\n';
      stats.slowQueries.slice(0, 5).forEach((query, index) => {
        report += `${index + 1}. ${query.duration.toFixed(2)}ms - ${query.sql.substring(0, 100)}...\n`;
      });
      report += '\n';
    }

    report += '## Query Distribution\n';
    Object.entries(stats.queriesByType).forEach(([type, count]) => {
      const percentage = ((count / stats.totalQueries) * 100).toFixed(1);
      report += `- ${type}: ${count} (${percentage}%)\n`;
    });
    report += '\n';

    if (suggestions.length > 0) {
      report += '## Optimization Suggestions\n';
      suggestions.slice(0, 5).forEach((suggestion, index) => {
        report += `${index + 1}. **${suggestion.priority}**: ${suggestion.description}\n`;
        report += `   - Estimated Improvement: ${suggestion.estimatedImprovement}\n`;
        report += `   - Implementation: ${suggestion.implementation}\n\n`;
      });
    }

    return report;
  }

  /**
   * Reset all metrics and statistics
   */
  reset(): void {
    this.metrics = [];
    this.startTime = Date.now();
    this.emit('reset');
  }

  /**
   * Enable or disable monitoring
   */
  setEnabled(enabled: boolean): void {
    this.isEnabled = enabled;
    this.emit('enabledChanged', enabled);
  }

  /**
   * Export metrics as JSON
   */
  exportMetrics(): string {
    return JSON.stringify({
      stats: this.getStats(),
      metrics: this.metrics,
      suggestions: this.getOptimizationSuggestions()
    }, null, 2);
  }

  // Private methods

  private addMetrics(metrics: QueryMetrics): void {
    this.metrics.push(metrics);
    
    if (this.metrics.length > this.maxMetrics) {
      this.metrics.shift();
    }
  }

  private detectOperationType(sql: string): QueryMetrics['operationType'] {
    const trimmed = sql.trim().toUpperCase();
    
    if (trimmed.startsWith('SELECT')) return 'SELECT';
    if (trimmed.startsWith('INSERT')) return 'INSERT';
    if (trimmed.startsWith('UPDATE')) return 'UPDATE';
    if (trimmed.startsWith('DELETE')) return 'DELETE';
    
    return 'OTHER';
  }

  private analyzeQuery(metrics: QueryMetrics): void {
    // Analyze individual query for patterns
    if (metrics.duration > this.slowQueryThreshold) {
      this.analyzeSlowQuery(metrics);
    }
  }

  private analyzeSlowQuery(metrics: QueryMetrics): void {
    // Check for common slow query patterns
    const sql = metrics.sql.toLowerCase();
    
    if (sql.includes('select *')) {
      this.emit('queryIssue', {
        type: 'SELECT_STAR',
        query: metrics,
        suggestion: 'Avoid SELECT * - specify only needed columns'
      });
    }
    
    if (sql.includes('like %') && sql.indexOf('like %') === sql.lastIndexOf('like %')) {
      this.emit('queryIssue', {
        type: 'LEADING_WILDCARD',
        query: metrics,
        suggestion: 'Leading wildcards in LIKE prevent index usage'
      });
    }
  }

  private getQueriesByType(): Record<string, number> {
    const counts: Record<string, number> = {};
    
    this.metrics.forEach(metric => {
      counts[metric.operationType] = (counts[metric.operationType] || 0) + 1;
    });
    
    return counts;
  }

  private analyzeSlowQueryPatterns(slowQueries: QueryMetrics[]): OptimizationSuggestion[] {
    const suggestions: OptimizationSuggestion[] = [];
    
    // Group by similar queries
    const queryGroups = new Map<string, QueryMetrics[]>();
    
    slowQueries.forEach(query => {
      const normalized = this.normalizeQuery(query.sql);
      if (!queryGroups.has(normalized)) {
        queryGroups.set(normalized, []);
      }
      queryGroups.get(normalized)!.push(query);
    });
    
    queryGroups.forEach((queries, normalizedSql) => {
      if (queries.length > 1) {
        suggestions.push({
          type: 'INDEX',
          priority: 'HIGH',
          description: `Repeated slow query pattern (${queries.length} occurrences)`,
          sql: normalizedSql,
          estimatedImprovement: '70-90% query time reduction',
          implementation: 'Add appropriate index for this query pattern'
        });
      }
    });
    
    return suggestions;
  }

  private analyzeQueryPatterns(): OptimizationSuggestion[] {
    const suggestions: OptimizationSuggestion[] = [];
    
    // Analyze for N+1 query patterns
    const recentQueries = this.metrics.slice(-100);
    const queryPatterns = new Map<string, number>();
    
    recentQueries.forEach(query => {
      const normalized = this.normalizeQuery(query.sql);
      queryPatterns.set(normalized, (queryPatterns.get(normalized) || 0) + 1);
    });
    
    queryPatterns.forEach((count, query) => {
      if (count > 10 && query.includes('WHERE')) {
        suggestions.push({
          type: 'QUERY_REWRITE',
          priority: 'MEDIUM',
          description: `Potential N+1 query pattern detected (${count} similar queries)`,
          sql: query,
          estimatedImprovement: '80-95% query reduction',
          implementation: 'Consider using JOIN or batch queries instead'
        });
      }
    });
    
    return suggestions;
  }

  private normalizeQuery(sql: string): string {
    return sql
      .replace(/\s+/g, ' ')
      .replace(/\d+/g, '?')
      .replace(/'[^']*'/g, '?')
      .trim()
      .toLowerCase();
  }

  private calculateBenchmarkResult(
    name: string,
    times: number[],
    totalTime: number,
    memoryUsage: number,
    errors: number
  ): BenchmarkResult {
    const sortedTimes = [...times].sort((a, b) => a - b);
    const sum = times.reduce((a, b) => a + b, 0);
    const mean = sum / times.length;
    const variance = times.reduce((acc, time) => acc + Math.pow(time - mean, 2), 0) / times.length;
    
    return {
      name,
      iterations: times.length,
      totalTime,
      averageTime: mean,
      minTime: Math.min(...times),
      maxTime: Math.max(...times),
      standardDeviation: Math.sqrt(variance),
      throughput: times.length / (totalTime / 1000),
      memoryUsage,
      errors,
      percentiles: {
        p50: this.percentile(sortedTimes, 0.5),
        p90: this.percentile(sortedTimes, 0.9),
        p95: this.percentile(sortedTimes, 0.95),
        p99: this.percentile(sortedTimes, 0.99)
      }
    };
  }

  private percentile(sortedArray: number[], p: number): number {
    const index = Math.ceil(sortedArray.length * p) - 1;
    return sortedArray[Math.max(0, index)];
  }

  private getMemoryUsage(): number {
    if (typeof process !== 'undefined' && process.memoryUsage) {
      return process.memoryUsage().heapUsed;
    }
    return 0;
  }

  private getCpuUsage(): number {
    if (typeof process !== 'undefined' && process.cpuUsage) {
      const usage = process.cpuUsage();
      return (usage.user + usage.system) / 1000000; // Convert to seconds
    }
    return 0;
  }
}

// Global performance monitor instance
export const performanceMonitor = new PerformanceMonitor();

// Utility functions
export const recordQuery = (metrics: Omit<QueryMetrics, 'timestamp' | 'operationType'>) => {
  performanceMonitor.recordQuery(metrics);
};

export const benchmark = async (
  name: string,
  operation: () => Promise<any>,
  options?: Parameters<PerformanceMonitor['benchmark']>[2]
) => {
  return performanceMonitor.benchmark(name, operation, options);
};

export const getPerformanceStats = () => {
  return performanceMonitor.getStats();
};

export const getOptimizationSuggestions = () => {
  return performanceMonitor.getOptimizationSuggestions();
};