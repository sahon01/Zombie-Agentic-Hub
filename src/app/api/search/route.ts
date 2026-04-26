import { NextRequest, NextResponse } from 'next/server';
import { createLogger } from '@/lib/logger';
import { getIdentityHeader } from '@/lib/identity';
import { searchMemories } from '@/services/searchService';
import type { ApiResponse } from '@/types';

const logger = createLogger('api:search');

function poweredByHeaders() {
  return { 'X-Powered-By': getIdentityHeader() };
}

// GET /api/search?q=search+text&type=agent|individual|all&agentId=xxx&limit=10
export async function GET(request: NextRequest) {
  try {
    const searchParams = request.nextUrl.searchParams;
    const query = searchParams.get('q');
    const type = searchParams.get('type') || 'all';
    const agentId = searchParams.get('agentId') || undefined;
    const limitParam = searchParams.get('limit');
    const limit = limitParam ? Math.min(Math.max(Number.parseInt(limitParam, 10), 1), 100) : 10;

    if (!query || query.trim().length === 0) {
      const body: ApiResponse = {
        success: false,
        error: 'Missing required query parameter: q',
        timestamp: new Date().toISOString(),
      };
      return NextResponse.json(body, { status: 400, headers: poweredByHeaders() });
    }

    if (type !== 'agent' && type !== 'individual' && type !== 'all') {
      const body: ApiResponse = {
        success: false,
        error: 'Invalid type parameter. Must be one of: agent, individual, all',
        timestamp: new Date().toISOString(),
      };
      return NextResponse.json(body, { status: 400, headers: poweredByHeaders() });
    }

    logger.info('Search request', { query, type, agentId, limit });

    const results = await searchMemories({
      query: query.trim(),
      type: type as 'agent' | 'individual' | 'all',
      agentId,
      limit,
    });

    const body: ApiResponse<{
      results: typeof results;
      query: string;
      type: string;
      total: number;
    }> = {
      success: true,
      data: {
        results,
        query: query.trim(),
        type,
        total: results.length,
      },
      timestamp: new Date().toISOString(),
    };

    return NextResponse.json(body, { status: 200, headers: poweredByHeaders() });
  } catch (error) {
    logger.error('Search failed', error as Error);
    const body: ApiResponse = {
      success: false,
      error: error instanceof Error ? error.message : 'Search failed',
      timestamp: new Date().toISOString(),
    };
    return NextResponse.json(body, { status: 500, headers: poweredByHeaders() });
  }
}
