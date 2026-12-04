import { isDatabaseConnected } from '../config/database.js';
import { MemoryStore } from './memoryStore.js';
import { MongoStore } from './mongoStore.js';
import type { SafeCircleRepository } from './storeInterface.js';

let repository: SafeCircleRepository = new MemoryStore();

export async function initRepository(): Promise<SafeCircleRepository> {
  repository = isDatabaseConnected() ? new MongoStore() : new MemoryStore();
  await repository.init();
  return repository;
}

export function getRepository(): SafeCircleRepository {
  return repository;
}
