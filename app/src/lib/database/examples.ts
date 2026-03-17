/**
 * Usage Examples for Darkwrite Database Integration
 * 
 * This file demonstrates how to use the robust SQLite database solution
 * in various scenarios within the Darkwrite application.
 */

import { 
  getDatabase, 
  initializeDatabase, 
  DarkwriteDatabase,
  benchmark,
  getPerformanceStats 
} from './index';

// Example interfaces for Darkwrite entities
interface Document {
  id?: number;
  title: string;
  content: string;
  created_at?: string;
  updated_at?: string;
  word_count?: number;
  character_count?: number;
  tags?: string;
  is_deleted?: boolean;
}

interface WritingSession {
  id?: number;
  document_id: number;
  start_time?: string;
  end_time?: string;
  words_written?: number;
  characters_written?: number;
}

interface AIInteraction {
  id?: number;
  document_id: number;
  prompt: string;
  response: string;
  model?: string;
  tokens_used?: number;
  created_at?: string;
}

/**
 * Example 1: Basic Document Operations
 */
export class DocumentService {
  private db: DarkwriteDatabase;

  constructor(db: DarkwriteDatabase) {
    this.db = db;
  }

  /**
   * Create a new document
   */
  async createDocument(document: Omit<Document, 'id' | 'created_at' | 'updated_at'>): Promise<Document> {
    const wordCount = document.content.split(/\s+/).length;
    const characterCount = document.content.length;

    const result = await this.db.execute(
      `INSERT INTO documents (title, content, word_count, character_count, tags)
       VALUES (?, ?, ?, ?, ?)`,
      [document.title, document.content, wordCount, characterCount, document.tags || '']
    );

    return this.getDocumentById(result.lastInsertRowid);
  }

  /**
   * Get document by ID
   */
  async getDocumentById(id: number): Promise<Document> {
    const document = await this.db.queryOne<Document>(
      'SELECT * FROM documents WHERE id = ? AND is_deleted = FALSE',
      [id]
    );

    if (!document) {
      throw new Error(`Document with id ${id} not found`);
    }

    return document;
  }

  /**
   * Update document content
   */
  async updateDocument(id: number, updates: Partial<Document>): Promise<Document> {
    const setClause = [];
    const params = [];

    if (updates.title !== undefined) {
      setClause.push('title = ?');
      params.push(updates.title);
    }

    if (updates.content !== undefined) {
      setClause.push('content = ?', 'word_count = ?', 'character_count = ?');
      params.push(
        updates.content,
        updates.content.split(/\s+/).length,
        updates.content.length
      );
    }

    if (updates.tags !== undefined) {
      setClause.push('tags = ?');
      params.push(updates.tags);
    }

    setClause.push('updated_at = CURRENT_TIMESTAMP');
    params.push(id);

    await this.db.execute(
      `UPDATE documents SET ${setClause.join(', ')} WHERE id = ?`,
      params
    );

    return this.getDocumentById(id);
  }

  /**
   * Get all documents with pagination
   */
  async getDocuments(page = 1, limit = 20): Promise<{ documents: Document[]; total: number }> {
    const offset = (page - 1) * limit;

    const [documents, totalResult] = await Promise.all([
      this.db.query<Document>(
        `SELECT * FROM documents 
         WHERE is_deleted = FALSE 
         ORDER BY updated_at DESC 
         LIMIT ? OFFSET ?`,
        [limit, offset]
      ),
      this.db.queryOne<{ count: number }>('SELECT COUNT(*) as count FROM documents WHERE is_deleted = FALSE')
    ]);

    return {
      documents,
      total: totalResult?.count || 0
    };
  }

  /**
   * Search documents by title or content
   */
  async searchDocuments(query: string): Promise<Document[]> {
    return this.db.query<Document>(
      `SELECT * FROM documents 
       WHERE (title LIKE ? OR content LIKE ?) 
       AND is_deleted = FALSE 
       ORDER BY updated_at DESC`,
      [`%${query}%`, `%${query}%`]
    );
  }

  /**
   * Soft delete document
   */
  async deleteDocument(id: number): Promise<void> {
    await this.db.execute(
      'UPDATE documents SET is_deleted = TRUE, updated_at = CURRENT_TIMESTAMP WHERE id = ?',
      [id]
    );
  }
}

/**
 * Example 2: Writing Session Tracking
 */
export class WritingSessionService {
  private db: DarkwriteDatabase;

  constructor(db: DarkwriteDatabase) {
    this.db = db;
  }

  /**
   * Start a new writing session
   */
  async startSession(documentId: number): Promise<WritingSession> {
    const result = await this.db.execute(
      'INSERT INTO writing_sessions (document_id) VALUES (?)',
      [documentId]
    );

    return this.getSessionById(result.lastInsertRowid);
  }

  /**
   * End a writing session
   */
  async endSession(sessionId: number, wordsWritten: number, charactersWritten: number): Promise<WritingSession> {
    await this.db.execute(
      `UPDATE writing_sessions 
       SET end_time = CURRENT_TIMESTAMP, words_written = ?, characters_written = ?
       WHERE id = ?`,
      [wordsWritten, charactersWritten, sessionId]
    );

    return this.getSessionById(sessionId);
  }

  /**
   * Get session by ID
   */
  async getSessionById(id: number): Promise<WritingSession> {
    const session = await this.db.queryOne<WritingSession>(
      'SELECT * FROM writing_sessions WHERE id = ?',
      [id]
    );

    if (!session) {
      throw new Error(`Writing session with id ${id} not found`);
    }

    return session;
  }

  /**
   * Get writing statistics for a document
   */
  async getDocumentStats(documentId: number): Promise<{
    totalSessions: number;
    totalWordsWritten: number;
    totalTimeSpent: number;
    averageSessionLength: number;
  }> {
    const stats = await this.db.queryOne<{
      total_sessions: number;
      total_words: number;
      avg_duration: number;
    }>(
      `SELECT 
         COUNT(*) as total_sessions,
         COALESCE(SUM(words_written), 0) as total_words,
         COALESCE(AVG(
           CASE 
             WHEN end_time IS NOT NULL 
             THEN (julianday(end_time) - julianday(start_time)) * 24 * 60 
             ELSE 0 
           END
         ), 0) as avg_duration
       FROM writing_sessions 
       WHERE document_id = ?`,
      [documentId]
    );

    return {
      totalSessions: stats?.total_sessions || 0,
      totalWordsWritten: stats?.total_words || 0,
      totalTimeSpent: stats?.avg_duration || 0,
      averageSessionLength: stats?.avg_duration || 0
    };
  }
}

/**
 * Example 3: AI Interaction Logging
 */
export class AIInteractionService {
  private db: DarkwriteDatabase;

  constructor(db: DarkwriteDatabase) {
    this.db = db;
  }

  /**
   * Log an AI interaction
   */
  async logInteraction(interaction: Omit<AIInteraction, 'id' | 'created_at'>): Promise<AIInteraction> {
    const result = await this.db.execute(
      `INSERT INTO ai_interactions (document_id, prompt, response, model, tokens_used)
       VALUES (?, ?, ?, ?, ?)`,
      [
        interaction.document_id,
        interaction.prompt,
        interaction.response,
        interaction.model || 'unknown',
        interaction.tokens_used || 0
      ]
    );

    return this.getInteractionById(result.lastInsertRowid);
  }

  /**
   * Get interaction by ID
   */
  async getInteractionById(id: number): Promise<AIInteraction> {
    const interaction = await this.db.queryOne<AIInteraction>(
      'SELECT * FROM ai_interactions WHERE id = ?',
      [id]
    );

    if (!interaction) {
      throw new Error(`AI interaction with id ${id} not found`);
    }

    return interaction;
  }

  /**
   * Get AI usage statistics
   */
  async getUsageStats(documentId?: number): Promise<{
    totalInteractions: number;
    totalTokensUsed: number;
    averageTokensPerInteraction: number;
    modelUsage: Record<string, number>;
  }> {
    const whereClause = documentId ? 'WHERE document_id = ?' : '';
    const params = documentId ? [documentId] : [];

    const [stats, modelStats] = await Promise.all([
      this.db.queryOne<{
        total_interactions: number;
        total_tokens: number;
        avg_tokens: number;
      }>(
        `SELECT 
           COUNT(*) as total_interactions,
           COALESCE(SUM(tokens_used), 0) as total_tokens,
           COALESCE(AVG(tokens_used), 0) as avg_tokens
         FROM ai_interactions ${whereClause}`,
        params
      ),
      this.db.query<{ model: string; count: number }>(
        `SELECT model, COUNT(*) as count 
         FROM ai_interactions ${whereClause}
         GROUP BY model`,
        params
      )
    ]);

    const modelUsage: Record<string, number> = {};
    modelStats.forEach(stat => {
      modelUsage[stat.model] = stat.count;
    });

    return {
      totalInteractions: stats?.total_interactions || 0,
      totalTokensUsed: stats?.total_tokens || 0,
      averageTokensPerInteraction: stats?.avg_tokens || 0,
      modelUsage
    };
  }
}

/**
 * Example 4: Settings Management
 */
export class SettingsService {
  private db: DarkwriteDatabase;

  constructor(db: DarkwriteDatabase) {
    this.db = db;
  }

  /**
   * Set a setting value
   */
  async setSetting(key: string, value: any, type = 'string'): Promise<void> {
    const serializedValue = typeof value === 'string' ? value : JSON.stringify(value);

    await this.db.execute(
      `INSERT OR REPLACE INTO settings (key, value, type, updated_at)
       VALUES (?, ?, ?, CURRENT_TIMESTAMP)`,
      [key, serializedValue, type]
    );
  }

  /**
   * Get a setting value
   */
  async getSetting<T = any>(key: string, defaultValue?: T): Promise<T> {
    const setting = await this.db.queryOne<{ value: string; type: string }>(
      'SELECT value, type FROM settings WHERE key = ?',
      [key]
    );

    if (!setting) {
      return defaultValue as T;
    }

    try {
      if (setting.type === 'string') {
        return setting.value as T;
      } else {
        return JSON.parse(setting.value) as T;
      }
    } catch {
      return defaultValue as T;
    }
  }

  /**
   * Get all settings
   */
  async getAllSettings(): Promise<Record<string, any>> {
    const settings = await this.db.query<{ key: string; value: string; type: string }>(
      'SELECT key, value, type FROM settings'
    );

    const result: Record<string, any> = {};
    
    settings.forEach(setting => {
      try {
        if (setting.type === 'string') {
          result[setting.key] = setting.value;
        } else {
          result[setting.key] = JSON.parse(setting.value);
        }
      } catch {
        result[setting.key] = setting.value;
      }
    });

    return result;
  }

  /**
   * Delete a setting
   */
  async deleteSetting(key: string): Promise<void> {
    await this.db.execute('DELETE FROM settings WHERE key = ?', [key]);
  }
}

/**
 * Example 5: Transaction Usage
 */
export class DocumentTransactionService {
  private db: DarkwriteDatabase;
  private documentService: DocumentService;
  private sessionService: WritingSessionService;

  constructor(db: DarkwriteDatabase) {
    this.db = db;
    this.documentService = new DocumentService(db);
    this.sessionService = new WritingSessionService(db);
  }

  /**
   * Create document with initial writing session in a transaction
   */
  async createDocumentWithSession(document: Omit<Document, 'id' | 'created_at' | 'updated_at'>): Promise<{
    document: Document;
    session: WritingSession;
  }> {
    return this.db.transaction(async (tx) => {
      // Create document
      const newDocument = await this.documentService.createDocument(document);
      
      // Start writing session
      const session = await this.sessionService.startSession(newDocument.id!);
      
      return { document: newDocument, session };
    });
  }

  /**
   * Bulk update multiple documents
   */
  async bulkUpdateDocuments(updates: Array<{ id: number; updates: Partial<Document> }>): Promise<Document[]> {
    return this.db.transaction(async (tx) => {
      const results: Document[] = [];
      
      for (const { id, updates: docUpdates } of updates) {
        const updated = await this.documentService.updateDocument(id, docUpdates);
        results.push(updated);
      }
      
      return results;
    });
  }
}

/**
 * Example 6: Performance Monitoring Usage
 */
export class PerformanceExamples {
  private db: DarkwriteDatabase;

  constructor(db: DarkwriteDatabase) {
    this.db = db;
  }

  /**
   * Benchmark document creation
   */
  async benchmarkDocumentCreation(): Promise<void> {
    const documentService = new DocumentService(this.db);

    const result = await this.db.benchmark(
      'Document Creation',
      async () => {
        await documentService.createDocument({
          title: `Test Document ${Date.now()}`,
          content: 'This is a test document for benchmarking purposes.'
        });
      },
      {
        iterations: 100,
        warmupIterations: 10
      }
    );

    console.log('Document Creation Benchmark:', result);
  }

  /**
   * Monitor query performance
   */
  async monitorQueryPerformance(): Promise<void> {
    // Execute some queries
    await this.db.query('SELECT COUNT(*) FROM documents');
    await this.db.query('SELECT * FROM documents ORDER BY created_at DESC LIMIT 10');
    await this.db.query('SELECT * FROM writing_sessions WHERE document_id = ?', [1]);

    // Get performance stats
    const stats = this.db.getPerformanceStats();
    console.log('Query Performance Stats:', stats);

    // Get optimization suggestions
    const suggestions = getPerformanceStats();
    console.log('Optimization Suggestions:', suggestions);
  }

  /**
   * Memory usage monitoring
   */
  async monitorMemoryUsage(): Promise<void> {
    const memoryStats = this.db.getMemoryStats();
    console.log('Memory Usage:', memoryStats);

    // Force cleanup if needed
    if (memoryStats.totalMemory > 100 * 1024 * 1024) { // 100MB
      console.log('High memory usage detected, forcing cleanup...');
      // Memory cleanup would be handled automatically by the MemoryManager
    }
  }
}

/**
 * Example 7: Complete Application Integration
 */
export class DarkwriteApp {
  private db: DarkwriteDatabase;
  private documentService: DocumentService;
  private sessionService: WritingSessionService;
  private aiService: AIInteractionService;
  private settingsService: SettingsService;
  private transactionService: DocumentTransactionService;

  constructor() {
    this.db = getDatabase();
    this.documentService = new DocumentService(this.db);
    this.sessionService = new WritingSessionService(this.db);
    this.aiService = new AIInteractionService(this.db);
    this.settingsService = new SettingsService(this.db);
    this.transactionService = new DocumentTransactionService(this.db);
  }

  /**
   * Initialize the application
   */
  async initialize(): Promise<void> {
    await initializeDatabase();
    
    // Load application settings
    const settings = await this.settingsService.getAllSettings();
    console.log('Loaded settings:', settings);
  }

  /**
   * Create a new writing project
   */
  async createProject(title: string, initialContent = ''): Promise<{
    document: Document;
    session: WritingSession;
  }> {
    return this.transactionService.createDocumentWithSession({
      title,
      content: initialContent
    });
  }

  /**
   * Save document and update session
   */
  async saveDocument(documentId: number, content: string, sessionId?: number): Promise<Document> {
    const document = await this.documentService.updateDocument(documentId, { content });
    
    if (sessionId) {
      const originalDoc = await this.documentService.getDocumentById(documentId);
      const wordsWritten = (document.word_count || 0) - (originalDoc.word_count || 0);
      const charactersWritten = (document.character_count || 0) - (originalDoc.character_count || 0);
      
      if (wordsWritten > 0 || charactersWritten > 0) {
        await this.sessionService.endSession(sessionId, wordsWritten, charactersWritten);
      }
    }
    
    return document;
  }

  /**
   * Get application dashboard data
   */
  async getDashboardData(): Promise<{
    recentDocuments: Document[];
    writingStats: any;
    aiUsage: any;
    performanceStats: any;
  }> {
    const [recentDocs, aiUsage, performanceStats] = await Promise.all([
      this.documentService.getDocuments(1, 5),
      this.aiService.getUsageStats(),
      Promise.resolve(this.db.getPerformanceStats())
    ]);

    return {
      recentDocuments: recentDocs.documents,
      writingStats: {}, // Would aggregate from writing sessions
      aiUsage,
      performanceStats
    };
  }

  /**
   * Shutdown the application
   */
  async shutdown(): Promise<void> {
    await this.db.shutdown();
  }
}

// Usage example
export async function exampleUsage(): Promise<void> {
  try {
    // Initialize the application
    const app = new DarkwriteApp();
    await app.initialize();

    // Create a new project
    const project = await app.createProject('My Novel', 'Chapter 1\n\nIt was a dark and stormy night...');
    console.log('Created project:', project);

    // Save some changes
    const updatedDoc = await app.saveDocument(
      project.document.id!,
      'Chapter 1\n\nIt was a dark and stormy night when everything changed...',
      project.session.id
    );
    console.log('Updated document:', updatedDoc);

    // Get dashboard data
    const dashboard = await app.getDashboardData();
    console.log('Dashboard data:', dashboard);

    // Run performance monitoring
    const perfExamples = new PerformanceExamples(app['db']);
    await perfExamples.benchmarkDocumentCreation();
    await perfExamples.monitorQueryPerformance();
    await perfExamples.monitorMemoryUsage();

    // Shutdown
    await app.shutdown();
  } catch (error) {
    console.error('Application error:', error);
  }
}