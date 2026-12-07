import dotenv from 'dotenv';

dotenv.config();

const envStr = (key: string, fallback = ''): string => process.env[key] || fallback;
const envNum = (key: string, fallback: number): number => Number(process.env[key] || fallback);

export const normalizePathPrefix = (raw: string): string => (raw ? '/' + raw.replace(/^\/+|\/+$/g, '') : '');

const nodeEnv = envStr('NODE_ENV', 'development');
const isProduction = nodeEnv === 'production';
const isTest = nodeEnv === 'test' || process.execArgv.includes('--test') || Boolean(process.env.NODE_TEST_CONTEXT);

export const config = {
	port: envNum('PORT', 3000),
	nodeEnv,
	timezone: envStr('APP_TIMEZONE', 'Asia/Ho_Chi_Minh'),
	isProduction,
	isTest,
	appUrl: envStr('APP_URL').replace(/\/+$/, ''),
	apiPrefix: normalizePathPrefix(envStr('API_PREFIX', '/api/v1')),
	appKey: envStr('APP_KEY'),
	screenMasterSecret: envStr('SCREEN_MASTER_SECRET'),
	hmacMaxSkewSeconds: envNum('HMAC_MAX_SKEW_SECONDS', 300),
	redis: {
		host: envStr('REDIS_HOST'),
		port: envNum('REDIS_PORT', 6379),
		username: process.env.REDIS_USERNAME || undefined,
		password: process.env.REDIS_PASSWORD || undefined,
		db: envNum('REDIS_DB', 0),
		connectTimeoutMs: envNum('REDIS_CONNECT_TIMEOUT_MS', 5000),
	},
	mongodb: { uri: envStr('MONGODB_URI'), dbName: envStr('MONGODB_DB') },
	cms: {
		baseUrl: envStr('CMS_BASE_URL').replace(/\/+$/, ''),
		internalPrefix: normalizePathPrefix(envStr('CMS_INTERNAL_PREFIX', '/admin/api/internal')),
		timeoutMs: envNum('CMS_TIMEOUT_MS', 3000),
	},
	cache: {
		authTtlSeconds: envNum('AUTH_CACHE_TTL_SECONDS', isProduction ? 600 : 300),
		playlistTtlSeconds: envNum('PLAYLIST_CACHE_TTL_SECONDS', isProduction ? 1800 : 120),
		playlistDefaultRefreshSeconds: envNum('PLAYLIST_DEFAULT_REFRESH_SECONDS', 120),
		tokenGraceSeconds: envNum('TOKEN_GRACE_SECONDS', 300),
		dedupTtlSeconds: envNum('DEDUP_TTL_SECONDS', 10),
		statTtlSeconds: envNum('STAT_TTL_SECONDS', 172800),
	},
	worker: {
		enabled: process.env.LOG_FLUSH_WORKER_ENABLED !== 'false' && !isTest,
		flushIntervalMs: Math.max(1000, envNum('LOG_FLUSH_INTERVAL_MS', 5000)),
		flushBatchSize: Math.min(2000, Math.max(10, envNum('LOG_FLUSH_BATCH_SIZE', 500))),
	},
	logstash: {
		enabled: process.env.LOGSTASH_ENABLED !== 'false',
	},
	internal: {
		isVerify: process.env.IS_VERIFY_INTERNAL_SECRET !== 'false',
		internalToken: envStr('INTERNAL_SECRET'),
	},
	rateLimit: {
		enabled: process.env.RATE_LIMIT_ENABLED !== 'false' && !isTest,
		windowSeconds: Math.max(1, envNum('RATE_LIMIT_WINDOW_SECONDS', 60)),
		vendorMax: Math.max(1, envNum('RATE_LIMIT_VENDOR_MAX', 120)),
		screenMax: Math.max(1, envNum('RATE_LIMIT_SCREEN_MAX', 60)),
		publicIpMax: Math.max(1, envNum('RATE_LIMIT_PUBLIC_IP_MAX', 300)),
	},
	allowedOrigins: envStr('ALLOWED_ORIGINS')
		.split(',')
		.map((o) => o.trim())
		.filter(Boolean),
};

export type AppConfig = typeof config;

export const assertProductionConfig = (cfg: AppConfig = config): void => {
	if (!cfg.isProduction) return;
	const required: [string, string][] = [
		['APP_URL', cfg.appUrl],
		['APP_KEY', cfg.appKey],
		['SCREEN_MASTER_SECRET', cfg.screenMasterSecret],
		['REDIS_HOST', cfg.redis.host],
		['MONGODB_URI', cfg.mongodb.uri],
		['CMS_BASE_URL', cfg.cms.baseUrl],
		['INTERNAL_SECRET', cfg.internal.internalToken],
	];
	const missing = required.filter(([, val]) => !val).map(([name]) => name);
	if (missing.length > 0) throw new Error(`Missing required production environment variables: ${missing.join(', ')}`);
};
