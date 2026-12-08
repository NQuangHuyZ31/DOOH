import crypto from 'node:crypto';
import type { CacheStore } from '@database';
import { resolveMasterSecret } from '@modules/Auth/utils/hmacUtil.js';

export const TEST_MASTER_SECRET = 'base64:' + Buffer.from('0123456789abcdef0123456789abcdef').toString('base64');

export const issueScreenKey = (code: string, secret = TEST_MASTER_SECRET): string => {
	const nonce = crypto.randomBytes(16).toString('hex');
	const sig = crypto.createHmac('sha256', resolveMasterSecret(secret)).update(`screen:${code}:${nonce}`).digest('hex').slice(0, 32);
	return nonce + sig;
};

export interface MemoryCacheStore {
	store: CacheStore;
	getCalls: () => number;
	has: (key: string) => boolean;
	set: (key: string, value: unknown) => void;
}

export const createMemoryStore = (entries: Record<string, unknown> = {}): MemoryCacheStore => {
	const map = new Map<string, string>(Object.entries(entries).map(([k, v]) => [k, typeof v === 'string' ? v : JSON.stringify(v)]));
	let calls = 0;
	const store: CacheStore = {
		get: async (key: string) => {
			calls += 1;
			return map.get(key) ?? null;
		},
		mget: async (keys: string[]) => keys.map((k) => map.get(k) ?? null),
		setex: async (key: string, _ttl: number, value: string) => {
			map.set(key, value);
		},
	};
	return { store, getCalls: () => calls, has: (k: string) => map.has(k), set: (k: string, v: unknown) => map.set(k, typeof v === 'string' ? v : JSON.stringify(v)) };
};
