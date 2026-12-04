import { EventEmitter } from 'node:events';
import { Redis } from 'ioredis';
import { env } from './env.js';
import { logger } from './logger.js';

export interface PubSubBus {
  publish(channel: string, payload: string): Promise<void>;
  subscribe(channel: string, handler: (payload: string) => void): () => void;
  close(): Promise<void>;
  isRedisBacked(): boolean;
}

class InMemoryPubSub implements PubSubBus {
  private emitter = new EventEmitter();

  async publish(channel: string, payload: string): Promise<void> {
    this.emitter.emit(channel, payload);
  }

  subscribe(channel: string, handler: (payload: string) => void): () => void {
    this.emitter.on(channel, handler);
    return () => {
      this.emitter.off(channel, handler);
    };
  }

  async close(): Promise<void> {
    this.emitter.removeAllListeners();
  }

  isRedisBacked(): boolean {
    return false;
  }
}

class RedisPubSub implements PubSubBus {
  private pub: Redis;
  private sub: Redis;
  private handlers = new Map<string, Set<(payload: string) => void>>();

  constructor(url: string) {
    const opts = {
      lazyConnect: true,
      connectTimeout: 5000,
      maxRetriesPerRequest: 2,
      retryStrategy: (times: number) => (times > 3 ? null : Math.min(times * 500, 2000)),
    };
    this.pub = new Redis(url, opts);
    this.sub = new Redis(url, opts);
    this.pub.on('error', (err) => logger.warn('Redis pub error', { error: err.message }));
    this.sub.on('error', (err) => logger.warn('Redis sub error', { error: err.message }));
    this.sub.on('message', (channel, message) => {
      const set = this.handlers.get(channel);
      if (set) {
        for (const fn of set) fn(message);
      }
    });
  }

  async connect(): Promise<void> {
    await Promise.all([this.pub.connect(), this.sub.connect()]);
  }

  async publish(channel: string, payload: string): Promise<void> {
    await this.pub.publish(channel, payload);
  }

  subscribe(channel: string, handler: (payload: string) => void): () => void {
    let set = this.handlers.get(channel);
    if (!set) {
      set = new Set();
      this.handlers.set(channel, set);
      void this.sub.subscribe(channel);
    }
    set.add(handler);
    return () => {
      const current = this.handlers.get(channel);
      if (!current) return;
      current.delete(handler);
      if (current.size === 0) {
        this.handlers.delete(channel);
        void this.sub.unsubscribe(channel);
      }
    };
  }

  async close(): Promise<void> {
    await Promise.all([this.pub.quit(), this.sub.quit()]);
  }

  isRedisBacked(): boolean {
    return this.pub.status === 'ready';
  }
}

let activeBus: PubSubBus = new InMemoryPubSub();

export async function initPubSub(): Promise<PubSubBus> {
  if (!env.redisUrl || env.isTest) {
    activeBus = new InMemoryPubSub();
    return activeBus;
  }
  const redisBus = new RedisPubSub(env.redisUrl);
  await redisBus.connect();
  activeBus = redisBus;
  logger.info('Connected to Redis Pub/Sub.');
  return activeBus;
}

export function getPubSub(): PubSubBus {
  return activeBus;
}
