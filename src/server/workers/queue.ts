import { getRedis } from "../config/redis.js";

export type JobTopic = "email:send" | "whatsapp:send" | "booking:reminder" | "webhook:retry";

export interface QueuedJob<T = Record<string, unknown>> {
  id: string;
  topic: JobTopic;
  tenantId: string | null;
  payload: T;
  attempts: number;
  maxAttempts: number;
  createdAt: string;
}

type JobProcessor = (job: QueuedJob) => Promise<void>;

const QUEUE_KEY = "tripbone:jobs:pending";
const DEAD_LETTER_KEY = "tripbone:jobs:dlq";
const processors = new Map<JobTopic, JobProcessor>();
let workerTimer: ReturnType<typeof setInterval> | null = null;
let isDraining = false;

export function registerJobProcessor(topic: JobTopic, processor: JobProcessor): void {
  processors.set(topic, processor);
}

/**
 * Enqueues a background job onto Redis (LPUSH) when REDIS_URL is configured,
 * or executes asynchronously in-process as a graceful fallback when Redis is absent.
 */
export async function enqueueJob<T extends Record<string, unknown>>(
  topic: JobTopic,
  payload: T,
  tenantId: string | null = null,
  maxAttempts = 3
): Promise<string> {
  const job: QueuedJob<T> = {
    id: `job_${Date.now()}_${Math.random().toString(36).slice(2, 10)}`,
    topic,
    tenantId,
    payload,
    attempts: 0,
    maxAttempts,
    createdAt: new Date().toISOString(),
  };

  const redis = getRedis();
  if (redis) {
    await redis.lpush(QUEUE_KEY, JSON.stringify(job));
    return job.id;
  }

  // Fallback inline async execution when Redis is not configured
  const handler = processors.get(topic);
  if (handler) {
    setImmediate(() => {
      handler(job).catch((err) => {
        console.error(`[Worker Fallback] Job ${job.id} (${topic}) failed:`, err);
      });
    });
  }
  return job.id;
}

async function drainRedisQueueOnce(): Promise<void> {
  if (isDraining) return;
  const redis = getRedis();
  if (!redis) return;

  isDraining = true;
  try {
    for (let i = 0; i < 10; i++) {
      const raw = await redis.rpop(QUEUE_KEY);
      if (!raw) break;

      let job: QueuedJob;
      try {
        job = JSON.parse(raw) as QueuedJob;
      } catch {
        continue;
      }

      const handler = processors.get(job.topic);
      if (!handler) continue;

      try {
        await handler(job);
      } catch (err) {
        job.attempts += 1;
        console.error(`[Worker] Job ${job.id} (${job.topic}) attempt ${job.attempts} failed:`, err);
        if (job.attempts < job.maxAttempts) {
          await redis.lpush(QUEUE_KEY, JSON.stringify(job));
        } else {
          await redis.lpush(DEAD_LETTER_KEY, JSON.stringify({ ...job, failedAt: new Date().toISOString() }));
        }
      }
    }
  } finally {
    isDraining = false;
  }
}

export function startBackgroundWorker(pollIntervalMs = 2000): void {
  if (workerTimer || !getRedis()) return;
  workerTimer = setInterval(() => {
    drainRedisQueueOnce().catch((err) => {
      console.error("[Worker] Queue poll error:", err);
    });
  }, pollIntervalMs);
  console.log("[Worker] Redis background job worker started.");
}

export function stopBackgroundWorker(): void {
  if (workerTimer) {
    clearInterval(workerTimer);
    workerTimer = null;
  }
}
