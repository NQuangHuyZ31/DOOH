import { getReadyRedis, RedisKeyHelper } from '@database';
import { config } from '@core/config/config.js';

const RATE_LIMIT_LUA = `
local current = redis.call('INCR', KEYS[1])
if current == 1 then
	redis.call('EXPIRE', KEYS[1], tonumber(ARGV[1]))
end
return current
`;

export type RateLimitScope = 'vendor' | 'screen' | 'ip';

export interface RateLimitStore {
	increment(key: string, windowSeconds: number): Promise<number>;
}

export interface RateLimitDecision {
	allowed: boolean;
	limit: number;
	remaining: number;
	resetSeconds: number;
}

export interface RateLimiterOptions {
	store?: RateLimitStore;
	enabled?: boolean;
	windowSeconds?: number;
	vendorMax?: number;
	screenMax?: number;
	publicIpMax?: number;
}

const defaultRedisRateLimitStore: RateLimitStore = {
	increment: async (key: string, windowSeconds: number): Promise<number> => {
		try {
			const client = await getReadyRedis();
			if (!client) return 0; // Fail-open when Redis is unavailable
			const res = await client.eval(RATE_LIMIT_LUA, 1, key, String(windowSeconds));
			return Number(res) || 0;
		} catch {
			return 0;
		}
	},
};

export class RateLimiter {
	private store: RateLimitStore;
	private enabled: boolean;
	private windowSeconds: number;
	private limits: Record<RateLimitScope, number>;

	constructor(options: RateLimiterOptions = {}) {
		this.store = options.store ?? defaultRedisRateLimitStore;
		this.enabled = options.enabled ?? config.rateLimit.enabled;
		this.windowSeconds = options.windowSeconds ?? config.rateLimit.windowSeconds;
		this.limits = {
			vendor: options.vendorMax ?? config.rateLimit.vendorMax,
			screen: options.screenMax ?? config.rateLimit.screenMax,
			ip: options.publicIpMax ?? config.rateLimit.publicIpMax,
		};
	}

	public async check(scope: RateLimitScope, identifier: string | number): Promise<RateLimitDecision> {
		const limit = this.limits[scope];
		if (!this.enabled) {
			return { allowed: true, limit, remaining: limit, resetSeconds: this.windowSeconds };
		}

		const count = await this.store.increment(RedisKeyHelper.rateLimit(scope, identifier), this.windowSeconds);
		if (count <= 0) {
			return { allowed: true, limit, remaining: limit, resetSeconds: this.windowSeconds };
		}

		return {
			allowed: count <= limit,
			limit,
			remaining: Math.max(0, limit - count),
			resetSeconds: this.windowSeconds,
		};
	}
}

export const defaultRateLimiter = new RateLimiter();
