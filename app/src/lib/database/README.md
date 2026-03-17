# Robust SQLite Database Solution for Darkwrite

A comprehensive, production-ready SQLite database solution using `better-sqlite3` with advanced features including connection pooling, performance monitoring, transaction management, and automatic optimization.

## Features

- 🚀 **High Performance**: Optimized query execution with prepared statements and caching
- 🔄 **Transaction Support**: Comprehensive transaction management with nested transactions and retry mechanisms
- 📊 **Performance Monitoring**: Real-time query performance tracking and optimization suggestions
- 🧠 **Memory Management**: Automatic memory cleanup and connection pooling
- 🛡️ **Error Handling**: Robust error handling with recovery strategies
- 📝 **Comprehensive Logging**: Structured logging with multiple output options
- 🧪 **Fully Tested**: Complete unit test coverage for all components
- 🔧 **Easy Integration**: Simple API with TypeScript support

## Quick Start

```typescript
import { initializeDatabase, getDatabase } from './lib/database';

// Initialize the database
const db = await initializeDatabase('./darkwrite.db');

// Basic operations
const documents = await db.query('SELECT * FROM documents');
const document = await db.queryOne('SELECT * FROM documents WHERE id = ?', [1]);
await db.execute('INSERT INTO documents (title, content) VALUES (?, ?)', ['Title', 'Content']);

// Transaction example
await db.transaction(async (tx) => {
  await db.execute('INSERT INTO documents (title, content) VALUES (?, ?)', ['Doc 1', 'Content 1']);
  await db.execute('INSERT INTO documents (title, content) VALUES (?, ?)', ['Doc 2', 'Content 2']);
});
```

## Architecture

### Core Components

1. **DatabaseManager** - Core database initialization and connection management
2. **PreparedStatementManager** - Optimized query execution with caching
3. **TransactionManager** - Transaction support with nested transactions and retry logic
4. **PerformanceMonitor** - Query performance tracking and optimization
5. **MemoryManager** - Memory management and connection pooling
6. **ErrorHandler** - Comprehensive error handling and recovery
7. **Logger** - Structured logging system

### Component Diagram

```
┌─────────────────────────────────────────────────────────────┐
│                    DarkwriteDatabase                        │
├─────────────────────────────────────────────────────────────┤
│  ┌─────────────────┐  ┌─────────────────┐  ┌──────────────┐ │
│  │ DatabaseManager │  │ TransactionMgr  │  │ PerformanceMon│ │
│  └─────────────────┘  └─────────────────┘  └──────────────┘ │
│  ┌─────────────────┐  ┌─────────────────┐  ┌──────────────┐ │
│  │ PreparedStmtMgr │  │ ConnectionPool  │  │ MemoryManager│ │
│  └─────────────────┘  └─────────────────┘  └──────────────┘ │
│  ┌─────────────────┐  ┌─────────────────┐                   │
│  │ ErrorHandler    │  │ Logger          │                   │
│  └─────────────────┘  └─────────────────┘                   │
└─────────────────────────────────────────────────────────────┘
```

## Configuration

### Database Configuration

```typescript
const config = {
  // Database file path
  path: './darkwrite.db',
  
  // Connection settings
  timeout: 30000,
  verbose: console.log, // Set to null for production
  
  // Performance settings
  enableWAL: true,
  cacheSize: 1000,
  tempStore: 'MEMORY',
  
  // Backup settings
  enableBackup: true,
  backupInterval: 3600000, // 1 hour
  maxBackups: 5
};
```

### Connection Pool Configuration

```typescript
const poolConfig = {
  minConnections: 2,
  maxConnections: 10,
  acquireTimeout: 30000,
  idleTimeout: 300000, // 5 minutes
  maxLifetime: 3600000, // 1 hour
  testOnBorrow: true,
  validationQuery: 'SELECT 1'
};
```

### Performance Monitor Configuration

```typescript
const perfConfig = {
  maxMetrics: 10000,
  slowQueryThreshold: 1000, // 1 second
  fastQueryThreshold: 10, // 10ms
  enabled: true
};
```

## Usage Examples

### Document Management

```typescript
import { DocumentService } from './lib/database/examples';

const documentService = new DocumentService(db);

// Create document
const doc = await documentService.createDocument({
  title: 'My Document',
  content: 'Document content here...',
  tags: 'writing,novel'
});

// Update document
const updated = await documentService.updateDocument(doc.id!, {
  content: 'Updated content...'
});

// Search documents
const results = await documentService.searchDocuments('novel');

// Get paginated documents
const { documents, total } = await documentService.getDocuments(1, 20);
```

### Writing Session Tracking

```typescript
import { WritingSessionService } from './lib/database/examples';

const sessionService = new WritingSessionService(db);

// Start session
const session = await sessionService.startSession(documentId);

// End session with stats
await sessionService.endSession(session.id!, 500, 2500);

// Get document statistics
const stats = await sessionService.getDocumentStats(documentId);
console.log(`Total words written: ${stats.totalWordsWritten}`);
```

### AI Interaction Logging

```typescript
import { AIInteractionService } from './lib/database/examples';

const aiService = new AIInteractionService(db);

// Log AI interaction
await aiService.logInteraction({
  document_id: documentId,
  prompt: 'Help me write a compelling opening',
  response: 'Here are some suggestions...',
  model: 'gpt-4',
  tokens_used: 150
});

// Get usage statistics
const usage = await aiService.getUsageStats();
console.log(`Total tokens used: ${usage.totalTokensUsed}`);
```

### Settings Management

```typescript
import { SettingsService } from './lib/database/examples';

const settingsService = new SettingsService(db);

// Set settings
await settingsService.setSetting('theme', 'dark');
await settingsService.setSetting('autoSave', true, 'boolean');
await settingsService.setSetting('preferences', { fontSize: 14, lineHeight: 1.5 }, 'object');

// Get settings
const theme = await settingsService.getSetting('theme', 'light');
const autoSave = await settingsService.getSetting<boolean>('autoSave', false);
const prefs = await settingsService.getSetting('preferences', {});
```

### Transaction Usage

```typescript
// Simple transaction
await db.transaction(async (tx) => {
  await db.execute('INSERT INTO documents (title, content) VALUES (?, ?)', ['Doc 1', 'Content']);
  await db.execute('INSERT INTO writing_sessions (document_id) VALUES (?)', [1]);
});

// Complex transaction with service methods
const result = await transactionService.createDocumentWithSession({
  title: 'New Project',
  content: 'Starting content...'
});
```

## Performance Monitoring

### Real-time Monitoring

```typescript
// Get current performance stats
const stats = db.getPerformanceStats();
console.log(`Average query time: ${stats.averageDuration}ms`);
console.log(`Cache hit rate: ${(stats.cacheHitRate * 100).toFixed(1)}%`);

// Get optimization suggestions
const suggestions = getOptimizationSuggestions();
suggestions.forEach(suggestion => {
  console.log(`${suggestion.priority}: ${suggestion.description}`);
});
```

### Benchmarking

```typescript
// Benchmark operations
const result = await db.benchmark(
  'Document Creation',
  async () => {
    await documentService.createDocument({
      title: 'Test Doc',
      content: 'Test content'
    });
  },
  {
    iterations: 100,
    warmupIterations: 10,
    concurrent: false
  }
);

console.log(`Average time: ${result.averageTime}ms`);
console.log(`Throughput: ${result.throughput} ops/sec`);
```

### Performance Reports

```typescript
// Generate performance report
const monitor = new PerformanceMonitor();
const report = monitor.generateReport();
console.log(report);
```

## Memory Management

### Connection Pooling

```typescript
// Create connection pool
const pool = createConnectionPool('./darkwrite.db', {
  minConnections: 2,
  maxConnections: 10,
  acquireTimeout: 30000
});

// Use pooled connection
const connection = await pool.acquire();
try {
  // Use connection
  const result = connection.database.prepare('SELECT * FROM documents').all();
} finally {
  await pool.release(connection);
}
```

### Memory Monitoring

```typescript
// Get memory statistics
const memStats = getMemoryStats();
console.log(`Heap used: ${(memStats.heapUsed / 1024 / 1024).toFixed(2)}MB`);
console.log(`Total memory: ${(memStats.totalMemory / 1024 / 1024).toFixed(2)}MB`);

// Force cleanup if needed
if (memStats.totalMemory > 100 * 1024 * 1024) { // 100MB
  await forceCleanup();
}
```

## Error Handling

### Custom Error Types

```typescript
import { DatabaseError, DatabaseErrorCode } from './lib/database';

try {
  await db.execute('INVALID SQL');
} catch (error) {
  if (error instanceof DatabaseError) {
    console.log(`Error code: ${error.code}`);
    console.log(`Severity: ${error.severity}`);
    
    if (error.isRecoverable()) {
      // Attempt recovery
      const strategy = error.getRecoveryStrategy();
      if (strategy) {
        await strategy.recover(error.context);
      }
    }
  }
}
```

### Error Recovery

```typescript
// Automatic retry with exponential backoff
const txManager = new TransactionManager(db.getDatabase(), {
  retryAttempts: 3,
  retryDelay: 1000,
  retryBackoff: 2.0
});

await txManager.executeWithRetry(async () => {
  // Operations that might fail
  await db.execute('INSERT INTO documents ...');
});
```

## Testing

### Running Tests

```bash
# Run all tests
npm test

# Run specific test suite
npm test database-manager
npm test prepared-statement-manager
npm test transaction-manager

# Run with coverage
npm test -- --coverage
```

### Test Structure

```
tests/
├── database-manager.test.ts
├── prepared-statement-manager.test.ts
├── transaction-manager.test.ts
├── performance-monitor.test.ts
├── memory-manager.test.ts
├── error-handler.test.ts
└── integration.test.ts
```

## Best Practices

### 1. Connection Management

- Always use the connection pool for multi-connection scenarios
- Release connections promptly after use
- Monitor connection pool statistics

### 2. Query Optimization

- Use prepared statements for repeated queries
- Monitor slow queries and add appropriate indexes
- Use transactions for multiple related operations

### 3. Memory Management

- Enable automatic memory cleanup
- Monitor memory usage in production
- Use connection pooling to limit resource usage

### 4. Error Handling

- Always handle database errors appropriately
- Use recovery strategies for transient errors
- Log errors with sufficient context

### 5. Performance Monitoring

- Enable performance monitoring in production
- Review optimization suggestions regularly
- Benchmark critical operations

## Migration Guide

### From Basic SQLite

```typescript
// Before
import Database from 'better-sqlite3';
const db = new Database('./app.db');
const stmt = db.prepare('SELECT * FROM documents');
const results = stmt.all();

// After
import { initializeDatabase } from './lib/database';
const db = await initializeDatabase('./app.db');
const results = await db.query('SELECT * FROM documents');
```

### From Other ORMs

The database solution provides a lightweight alternative to heavy ORMs while maintaining type safety and performance. See the examples for common patterns.

## Troubleshooting

### Common Issues

1. **Connection Timeout**: Increase `acquireTimeout` in pool configuration
2. **Memory Leaks**: Enable memory management and monitor usage
3. **Slow Queries**: Check optimization suggestions and add indexes
4. **Lock Errors**: Use WAL mode and proper transaction handling

### Debug Mode

```typescript
// Enable debug logging
const db = new DarkwriteDatabase('./app.db');
await db.initialize();

// Check performance stats
const stats = db.getPerformanceStats();
console.log('Performance stats:', stats);

// Generate performance report
const monitor = new PerformanceMonitor();
const report = monitor.generateReport();
console.log(report);
```

## API Reference

### DarkwriteDatabase

Main database service class that integrates all components.

#### Methods

- `initialize(): Promise<void>` - Initialize the database service
- `query<T>(sql: string, params?: any[]): Promise<T[]>` - Execute query returning multiple rows
- `queryOne<T>(sql: string, params?: any[]): Promise<T | null>` - Execute query returning single row
- `execute(sql: string, params?: any[]): Promise<{changes: number, lastInsertRowid: number}>` - Execute update/insert/delete
- `transaction<T>(operations: (tx: TransactionManager) => Promise<T>): Promise<T>` - Execute transaction
- `benchmark(name: string, operation: () => Promise<any>, options?: any): Promise<BenchmarkResult>` - Run benchmark
- `getPerformanceStats(): PerformanceStats` - Get performance statistics
- `getMemoryStats(): MemoryStats` - Get memory statistics
- `shutdown(): Promise<void>` - Shutdown database service

### Utility Functions

- `getDatabase(dbPath?: string): DarkwriteDatabase` - Get global database instance
- `initializeDatabase(dbPath?: string): Promise<DarkwriteDatabase>` - Initialize global database
- `shutdownDatabase(): Promise<void>` - Shutdown global database

## License

This database solution is part of the Darkwrite project and follows the same license terms.

## Contributing

1. Fork the repository
2. Create a feature branch
3. Add tests for new functionality
4. Ensure all tests pass
5. Submit a pull request

## Support

For issues and questions:
1. Check the troubleshooting section
2. Review the examples
3. Open an issue on GitHub