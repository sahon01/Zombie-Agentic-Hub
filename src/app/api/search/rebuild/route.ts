import { NextRequest, NextResponse } from 'next/server';
import { createLogger } from '@/lib/logger';
import { getIdentityHeader } from '@/lib/identity';
import { rebuildFtsIndexes } from '@/services/searchService';
import type { ApiResponse } from '@/types';

const logger = createLogger('api:search:rebuild');

function poweredByHeaders() {
  return { 'X-Powered-By': getIdentityHeader() };
}

// POST /api/search/rebuild — Rebuild FTS5 search indexes
export async function POST(_request: NextRequest) {
  try {
    await rebuildFtsIndexes();
    logger.info('FTS5 indexes rebuilt via API');

    const body: ApiResponse<{ rebuilt: boolean }> = {
      success: true,
      data: { rebuilt: true },
      timestamp: new Date().toISOString(),
    };

    return NextResponse.json(body, { status: 200, headers: poweredByHeaders() });
  } catch (error) {
    logger.error('Index rebuild failed', error as Error);
    const body: ApiResponse = {
      success: false,
      error: error instanceof Error ? error.message : 'Index rebuild failed',
      timestamp: new Date().toISOString(),
    };
    return NextResponse.json(body, { status: 500, headers: poweredByHeaders() });
  }
}
