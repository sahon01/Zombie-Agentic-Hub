// ─── Full-Text Search Service ─────────────────────────────────────────────────
// SQLite FTS5 powered search for agent and individual memories.
// Uses standalone FTS5 tables with manual indexing for reliability.

import { db } from '@/lib/db';
import { createLogger } from '@/lib/logger';

const logger = createLogger('search-service');

// ─── Types ─────────────────────────────────────────────────────────────────────

export interface SearchResult {
  id: string;
  content: string;
  rank: number;
  source: 'agent' | 'individual';
  agentId?: string;
  agentName?: string;
  topic?: string;
  priority?: string;
  importance?: number;
  memoryType?: string;
  createdAt: string;
}

export interface SearchOptions {
  query: string;
  type?: 'agent' | 'individual' | 'all';
  agentId?: string;
  limit?: number;
}

// ─── FTS5 Table Initialization ─────────────────────────────────────────────────

/**
 * Initialize standalone FTS5 virtual tables if they don't exist.
 * These tables store a copy of the data for full-text search.
 */
async function ensureFtsTables(): Promise<void> {
  try {
    // Standalone FTS5 table for agent memories
    await db.$executeRawUnsafe(`
      CREATE VIRTUAL TABLE IF NOT EXISTS agent_memories_fts
      USING fts5(
        memory_id UNINDEXED,
        content,
        topic,
        agent_id UNINDEXED,
        agent_name,
        priority,
        importance UNINDEXED,
        created_at UNINDEXED
      );
    `);

    // Standalone FTS5 table for individual memories
    await db.$executeRawUnsafe(`
      CREATE VIRTUAL TABLE IF NOT EXISTS individual_memories_fts
      USING fts5(
        memory_id UNINDEXED,
        content,
        memory_type,
        importance UNINDEXED,
        created_at UNINDEXED
      );
    `);

    logger.debug('FTS5 virtual tables verified');
  } catch (error) {
    // Tables may already exist — IF NOT EXISTS handles this for most cases
    logger.warn('FTS5 table initialization warning', { error: String(error) });
  }
}

/**
 * Drop existing FTS tables and recreate them, then re-index all data.
 */
export async function rebuildFtsIndexes(): Promise<void> {
  try {
    // Drop existing tables (ignore errors if they don't exist)
    try { await db.$executeRawUnsafe('DROP TABLE IF EXISTS agent_memories_fts;'); } catch { /* ignore */ }
    try { await db.$executeRawUnsafe('DROP TABLE IF EXISTS individual_memories_fts;'); } catch { /* ignore */ }

    // Recreate tables
    await ensureFtsTables();

    // Index all existing agent memories
    const agentMemories = await db.agentMemory.findMany({
      include: { agent: { select: { name: true } } },
    });

    if (agentMemories.length > 0) {
      for (const mem of agentMemories) {
        try {
          await db.$executeRawUnsafe(
            `INSERT INTO agent_memories_fts(memory_id, content, topic, agent_id, agent_name, priority, importance, created_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?);`,
            mem.id,
            mem.content,
            mem.topic || '',
            mem.agentId,
            mem.agent?.name || '',
            mem.priority || 'normal',
            mem.importance,
            mem.createdAt.toISOString()
          );
        } catch (err) {
          logger.warn('Failed to index agent memory during rebuild', { id: mem.id, error: String(err) });
        }
      }
    }

    // Index all existing individual memories
    const indivMemories = await db.individualMemory.findMany();

    if (indivMemories.length > 0) {
      for (const mem of indivMemories) {
        try {
          await db.$executeRawUnsafe(
            `INSERT INTO individual_memories_fts(memory_id, content, memory_type, importance, created_at) VALUES (?, ?, ?, ?, ?);`,
            mem.id,
            mem.content,
            mem.memoryType || 'general',
            mem.importance,
            mem.createdAt.toISOString()
          );
        } catch (err) {
          logger.warn('Failed to index individual memory during rebuild', { id: mem.id, error: String(err) });
        }
      }
    }

    logger.info('FTS5 indexes rebuilt successfully', {
      agentMemories: agentMemories.length,
      individualMemories: indivMemories.length,
    });
  } catch (error) {
    logger.error('Failed to rebuild FTS5 indexes', error as Error);
    throw new Error('Failed to rebuild search indexes');
  }
}

/**
 * Index a single agent memory into the FTS table.
 */
export async function indexAgentMemory(data: {
  id: string;
  content: string;
  topic: string | null;
  agentId: string;
  agentName: string;
  priority: string;
  importance: number;
  createdAt?: Date;
}): Promise<void> {
  try {
    await ensureFtsTables();

    // Remove existing entry if any
    await db.$executeRawUnsafe(
      `DELETE FROM agent_memories_fts WHERE memory_id = ?;`,
      data.id
    );

    await db.$executeRawUnsafe(
      `INSERT INTO agent_memories_fts(memory_id, content, topic, agent_id, agent_name, priority, importance, created_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?);`,
      data.id,
      data.content,
      data.topic || '',
      data.agentId,
      data.agentName,
      data.priority,
      data.importance,
      (data.createdAt || new Date()).toISOString()
    );
  } catch (error) {
    logger.warn('Failed to index agent memory', { error: String(error), memoryId: data.id });
  }
}

/**
 * Index a single individual memory into the FTS table.
 */
export async function indexIndividualMemory(data: {
  id: string;
  content: string;
  memoryType: string;
  importance: number;
  createdAt?: Date;
}): Promise<void> {
  try {
    await ensureFtsTables();

    await db.$executeRawUnsafe(
      `DELETE FROM individual_memories_fts WHERE memory_id = ?;`,
      data.id
    );

    await db.$executeRawUnsafe(
      `INSERT INTO individual_memories_fts(memory_id, content, memory_type, importance, created_at) VALUES (?, ?, ?, ?, ?);`,
      data.id,
      data.content,
      data.memoryType,
      data.importance,
      (data.createdAt || new Date()).toISOString()
    );
  } catch (error) {
    logger.warn('Failed to index individual memory', { error: String(error), memoryId: data.id });
  }
}

/**
 * Remove a memory from the FTS index.
 */
export async function removeMemoryFromIndex(id: string, source: 'agent' | 'individual'): Promise<void> {
  try {
    const table = source === 'agent' ? 'agent_memories_fts' : 'individual_memories_fts';
    await db.$executeRawUnsafe(`DELETE FROM ${table} WHERE memory_id = ?;`, id);
  } catch (error) {
    logger.warn('Failed to remove memory from index', { error: String(error), memoryId: id });
  }
}

// ─── Search Functions ──────────────────────────────────────────────────────────

/**
 * Sanitize FTS5 query to prevent syntax errors and injection.
 * Wraps in quotes for phrase matching.
 */
function sanitizeFtsQuery(query: string): string {
  // Remove characters that could break FTS5 syntax
  const sanitized = query
    .replace(/["*()\\:]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();

  if (!sanitized) {
    throw new Error('Search query cannot be empty');
  }

  return `"${sanitized}"`;
}

/**
 * Search agent memories using FTS5 full-text search.
 * Returns results ranked by relevance (bm25).
 */
export async function searchAgentMemories(
  query: string,
  agentId?: string,
  limit: number = 10
): Promise<SearchResult[]> {
  await ensureFtsTables();

  const ftsQuery = sanitizeFtsQuery(query);

  try {
    let sql: string;
    let params: unknown[];

    if (agentId) {
      sql = `
        SELECT
          memory_id as id,
          content,
          bm25(agent_memories_fts) as rank,
          agent_id as agentId,
          agent_name as agentName,
          topic,
          priority,
          importance,
          created_at as createdAt
        FROM agent_memories_fts
        WHERE agent_memories_fts MATCH ?
          AND agent_id = ?
        ORDER BY rank
        LIMIT ?
      `;
      params = [ftsQuery, agentId, limit];
    } else {
      sql = `
        SELECT
          memory_id as id,
          content,
          bm25(agent_memories_fts) as rank,
          agent_id as agentId,
          agent_name as agentName,
          topic,
          priority,
          importance,
          created_at as createdAt
        FROM agent_memories_fts
        WHERE agent_memories_fts MATCH ?
        ORDER BY rank
        LIMIT ?
      `;
      params = [ftsQuery, limit];
    }

    const rows = await db.$queryRawUnsafe<(Record<string, unknown>)[]>(sql, ...params);

    return rows.map((row) => ({
      id: String(row.id),
      content: String(row.content),
      rank: Number(row.rank),
      source: 'agent' as const,
      agentId: row.agentId ? String(row.agentId) : undefined,
      agentName: row.agentName ? String(row.agentName) : undefined,
      topic: row.topic ? String(row.topic) : undefined,
      priority: row.priority ? String(row.priority) : undefined,
      importance: row.importance ? Number(row.importance) : undefined,
      createdAt: row.createdAt ? String(row.createdAt) : new Date().toISOString(),
    }));
  } catch (error) {
    logger.error('Agent memory search failed', error as Error);
    return [];
  }
}

/**
 * Search individual memories using FTS5 full-text search.
 * Returns results ranked by relevance (bm25).
 */
export async function searchIndividualMemories(
  query: string,
  limit: number = 10
): Promise<SearchResult[]> {
  await ensureFtsTables();

  const ftsQuery = sanitizeFtsQuery(query);

  try {
    const sql = `
      SELECT
        memory_id as id,
        content,
        bm25(individual_memories_fts) as rank,
        memory_type as memoryType,
        importance,
        created_at as createdAt
      FROM individual_memories_fts
      WHERE individual_memories_fts MATCH ?
      ORDER BY rank
      LIMIT ?
    `;

    const rows = await db.$queryRawUnsafe<(Record<string, unknown>)[]>(sql, ftsQuery, limit);

    return rows.map((row) => ({
      id: String(row.id),
      content: String(row.content),
      rank: Number(row.rank),
      source: 'individual' as const,
      memoryType: row.memoryType ? String(row.memoryType) : undefined,
      importance: row.importance ? Number(row.importance) : undefined,
      createdAt: row.createdAt ? String(row.createdAt) : new Date().toISOString(),
    }));
  } catch (error) {
    logger.error('Individual memory search failed', error as Error);
    return [];
  }
}

/**
 * Unified search across agent and individual memories.
 * Automatically rebuilds indexes if no results found (handles cold start).
 */
export async function searchMemories(options: SearchOptions): Promise<SearchResult[]> {
  const { query, type = 'all', agentId, limit = 10 } = options;

  let results: SearchResult[] = [];

  if (type === 'agent' || type === 'all') {
    const agentResults = await searchAgentMemories(query, agentId, limit);
    results.push(...agentResults);
  }

  if (type === 'individual' || type === 'all') {
    const individualResults = await searchIndividualMemories(query, limit);
    results.push(...individualResults);
  }

  // If no results and FTS tables are empty, try rebuilding indexes (cold start)
  if (results.length === 0) {
    logger.info('No search results, attempting index rebuild');
    try {
      await rebuildFtsIndexes();

      // Retry search after rebuild
      if (type === 'agent' || type === 'all') {
        const agentResults = await searchAgentMemories(query, agentId, limit);
        results.push(...agentResults);
      }

      if (type === 'individual' || type === 'all') {
        const individualResults = await searchIndividualMemories(query, limit);
        results.push(...individualResults);
      }
    } catch {
      // Rebuild failed, return empty results
    }
  }

  // Sort by rank (lower bm25 = better match)
  results.sort((a, b) => a.rank - b.rank);

  // Trim to limit
  return results.slice(0, limit);
}
