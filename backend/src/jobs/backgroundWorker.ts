import { REQUEST_EXPIRY_MS } from '../constants/domain.js';
import { logger } from '../config/logger.js';
import { getRepository } from '../repositories/index.js';

let timer: NodeJS.Timeout | null = null;

export async function runMaintenanceTick(nowMs = Date.now()): Promise<{
  expiredRequests: number;
}> {
  const repo = getRepository();
  await repo.purgeExpiredAuthArtifacts(nowMs);

  const pending = await repo.listSupportRequests({ status: 'Offered' });
  let expiredRequests = 0;
  for (const req of pending) {
    if (req.createdAtMs && nowMs - req.createdAtMs > REQUEST_EXPIRY_MS) {
      await repo.updateSupportRequest(req.id, { status: 'Expired' });
      expiredRequests += 1;
    }
  }

  return { expiredRequests };
}

export function startBackgroundWorker(intervalMs = 60_000): void {
  if (timer) return;
  timer = setInterval(() => {
    void runMaintenanceTick().catch((err) => {
      logger.error('Background maintenance tick failed', {
        error: err instanceof Error ? err.message : String(err),
      });
    });
  }, intervalMs);
  timer.unref();
}

export function stopBackgroundWorker(): void {
  if (timer) {
    clearInterval(timer);
    timer = null;
  }
}
