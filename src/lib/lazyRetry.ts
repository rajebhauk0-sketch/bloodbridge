import { ComponentType, lazy } from 'react';

const RELOAD_GUARD_KEY = 'sahyadri_chunk_reload_at';

export function isChunkLoadError(err: unknown): boolean {
  const msg = err instanceof Error ? err.message : String(err ?? '');
  return (
    msg.includes('Failed to fetch dynamically imported module') ||
    msg.includes('Importing a module script failed') ||
    msg.includes('Loading chunk') ||
    msg.includes('ChunkLoadError')
  );
}

export function lazyWithRetry<T extends ComponentType<any>>(
  importer: () => Promise<{ default: T }>
) {
  return lazy(async () => {
    try {
      return await importer();
    } catch (firstErr) {
      if (isChunkLoadError(firstErr) && typeof window !== 'undefined') {
        await new Promise((r) => window.setTimeout(r, 250));
        try {
          return await importer();
        } catch (secondErr) {
          const lastReload = Number(sessionStorage.getItem(RELOAD_GUARD_KEY) || '0');
          if (Date.now() - lastReload > 10000) {
            sessionStorage.setItem(RELOAD_GUARD_KEY, String(Date.now()));
            window.location.reload();
          }
          throw secondErr;
        }
      }
      throw firstErr;
    }
  });
}
