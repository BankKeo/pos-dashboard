import { createSeedDatabase } from './data';
import type { MockActivityRecord, MockDatabase } from './types';

const STORAGE_KEY = 'coffee-pos.mock-db.v1';

let cache: MockDatabase | null = null;

function isMockDatabase(value: unknown): value is MockDatabase {
  if (!value || typeof value !== 'object') {
    return false;
  }

  const candidate = value as Partial<MockDatabase>;

  return (
    Array.isArray(candidate.users) &&
    Array.isArray(candidate.roles) &&
    Array.isArray(candidate.activity)
  );
}

function persist(): void {
  if (!cache) {
    return;
  }

  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(cache));
  } catch {
    // The in-memory cache still serves the current session.
  }
}

export function getMockDatabase(): MockDatabase {
  if (cache) {
    return cache;
  }

  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);

    if (raw) {
      const parsed: unknown = JSON.parse(raw);

      if (isMockDatabase(parsed)) {
        cache = parsed;

        return cache;
      }
    }
  } catch {
    // Fall through to a fresh seed.
  }

  cache = createSeedDatabase();
  persist();

  return cache;
}

export function saveMockDatabase(): void {
  persist();
}

export function recordMockActivity(input: {
  type: MockActivityRecord['type'];
  actorName: string;
  targetName?: string;
  message: string;
}): void {
  const database = getMockDatabase();

  database.activity.unshift({
    id: crypto.randomUUID(),
    type: input.type,
    actorName: input.actorName,
    targetName: input.targetName,
    message: input.message,
    timestamp: new Date().toISOString(),
  });
  database.activity = database.activity.slice(0, 60);
  persist();
}

export function resetMockDatabase(): void {
  cache = createSeedDatabase();
  persist();
}
