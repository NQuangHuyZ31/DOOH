import { describe, it, before, after } from 'node:test';
import assert from 'node:assert/strict';
import http from 'node:http';
import type { AddressInfo } from 'node:net';
import { Router } from '@core/router/router.js';
import { createApp } from '@core/app.js';
import { createMemoryStore, issueScreenKey, TEST_MASTER_SECRET } from '@core/tests/testHelpers.js';
import { sendSuccess } from '@core/utils/httpUtil.js';
import { RedisKeyHelper } from '@database';
import { AuthService } from '../services/authService.js';
import { buildDefaultAuthRules, createAuthGuard } from '../middlewares/authGuard.js';
import { RateLimiter } from '../utils/rateLimiter.js';
import { sha256Hex, verifyScopedKey } from '../utils/hmacUtil.js';
import type { AuthContext, ScreenAuthRecord, VendorAuthRecord } from '../types/auth.types.js';

const MASTER_SECRET = TEST_MASTER_SECRET;

describe('Auth Module - HMAC & Scoped Key Parity', () => {
	it('verifies scoped keys with base64 master secret and rejects tampering', () => {
		const key = issueScreenKey('SCR-HN-01');
		assert.equal(key.length, 64);
		assert.equal(verifyScopedKey(key, 'screen', 'SCR-HN-01', MASTER_SECRET), true);
		assert.equal(verifyScopedKey(key, 'screen', 'SCR-HN-02', MASTER_SECRET), false);
		assert.equal(verifyScopedKey(key, 'vendor', 'SCR-HN-01', MASTER_SECRET), false);
		assert.equal(verifyScopedKey(key.slice(0, -2) + 'ff', 'screen', 'SCR-HN-01', MASTER_SECRET), false);
		assert.equal(verifyScopedKey('short', 'screen', 'SCR-HN-01', MASTER_SECRET), false);
	});

	it('builds auth route rules dynamically from configurable API prefix', () => {
		const v2Rules = buildDefaultAuthRules('/api/v2/');
		assert.ok(v2Rules.some((r) => r.prefix === '/api/v2/venue/screens' && r.exact === true && r.policy === 'vendor'));
		assert.ok(v2Rules.some((r) => r.prefix === '/api/v2/venue/screens/batch' && r.exact === true && r.policy === 'vendor'));
		assert.ok(v2Rules.some((r) => r.prefix === '/api/v2/venue/screens/' && r.policy === 'screen'));
		assert.ok(v2Rules.some((r) => r.prefix === '/api/v2/venue/' && r.policy === 'screen_or_vendor'));
		assert.ok(v2Rules.some((r) => r.prefix === '/api/v2/log/' && r.policy === 'public'));
	});
});

describe('Auth Module - AuthService Layer 1 & Layer 2', () => {
	it('blocks forged screen key at Layer 1 without touching Redis', async () => {
		const mem = createMemoryStore();
		const service = new AuthService({ store: mem.store, masterSecret: MASTER_SECRET });

		const result = await service.authenticateScreen('a'.repeat(64), 'SCR-HN-01');
		assert.equal(result.ok, false);
		assert.equal(mem.getCalls(), 0);
	});

	it('authenticates valid screen key from Redis cache and rejects rotated key', async () => {
		const validKey = issueScreenKey('SCR-HN-01');
		const oldKey = issueScreenKey('SCR-HN-01');
		const screen: ScreenAuthRecord = { screen_id: 10, venue_id: 2, vendor_id: 1, code: 'SCR-HN-01', secret_key: validKey, status: 'active' };
		const mem = createMemoryStore({ [RedisKeyHelper.screenAuth('SCR-HN-01')]: screen });
		const service = new AuthService({ store: mem.store, masterSecret: MASTER_SECRET });

		const okRes = await service.authenticateScreen(validKey, 'scr-hn-01');
		assert.equal(okRes.ok, true);
		if (okRes.ok && okRes.auth.type === 'screen') assert.equal(okRes.auth.screen.screen_id, 10);

		const rotatedRes = await service.authenticateScreen(oldKey, 'SCR-HN-01');
		assert.equal(rotatedRes.ok, false);
	});

	it('supports optional Layer 3 fallback hook on cache miss', async () => {
		const validKey = issueScreenKey('SCR-FALLBACK-01');
		const mem = createMemoryStore();
		const service = new AuthService({
			store: mem.store,
			masterSecret: MASTER_SECRET,
			fallback: {
				resolveScreen: async (code, key) => ({ screen_id: 99, venue_id: 5, vendor_id: 3, code, secret_key: key, status: 'active' }),
			},
		});

		const res = await service.authenticateScreen(validKey, 'SCR-FALLBACK-01');
		assert.equal(res.ok, true);
		if (res.ok && res.auth.type === 'screen') assert.equal(res.auth.screen.screen_id, 99);
		assert.equal(mem.has(RedisKeyHelper.screenAuth('SCR-FALLBACK-01')), true);
	});

	it('authenticates vendor key via sha256 cache lookup and rejects inactive vendor', async () => {
		const activeKey = 'dooh_live_active1234567890';
		const inactiveKey = 'dooh_live_inactive1234567890';
		const activeVendor: VendorAuthRecord = { vendor_id: 7, name: 'Ureka', status: 'active', rate_limit_per_min: 120 };
		const inactiveVendor: VendorAuthRecord = { vendor_id: 8, name: 'Blocked', status: 'suspended' };

		const mem = createMemoryStore({
			[RedisKeyHelper.vendorAuth(sha256Hex(activeKey))]: activeVendor,
			[RedisKeyHelper.vendorAuth(sha256Hex(inactiveKey))]: inactiveVendor,
		});
		const service = new AuthService({ store: mem.store, masterSecret: MASTER_SECRET });

		const okRes = await service.authenticateVendor(activeKey);
		assert.equal(okRes.ok, true);
		const badRes = await service.authenticateVendor(inactiveKey);
		assert.equal(badRes.ok, false);
		const badPrefix = await service.authenticateVendor('invalid_prefix_key');
		assert.equal(badPrefix.ok, false);
	});
});

describe('Auth Module - Central AuthGuard HTTP Integration', () => {
	let server: http.Server;
	let baseUrl: string;
	const screenCode = 'SCR-SG-01';
	const screenKey = issueScreenKey(screenCode);
	const vendorKey = 'dooh_live_partnerkey999999';

	before(async () => {
		const screen: ScreenAuthRecord = { screen_id: 42, venue_id: 12, vendor_id: 7, code: screenCode, secret_key: screenKey, status: 'active' };
		const vendor: VendorAuthRecord = { vendor_id: 7, name: 'Partner A', status: 'active' };
		const mem = createMemoryStore({
			[RedisKeyHelper.screenAuth(screenCode)]: screen,
			[RedisKeyHelper.vendorAuth(sha256Hex(vendorKey))]: vendor,
		});
		const service = new AuthService({ store: mem.store, masterSecret: MASTER_SECRET });

		const router = new Router();
		router.get('/api/v1/log/imp/:hash', (_req, res) => sendSuccess(res, { beacon: true }));
		router.get('/api/v1/venue/:code', (_req, res, ctx) => sendSuccess(res, { code: ctx.params.code, auth: ctx.auth as AuthContext }));
		router.get('/api/v1/venue/screens', (_req, res, ctx) => sendSuccess(res, { auth: ctx.auth as AuthContext }));
		router.get('/api/v1/venue/screens/:code/config', (_req, res, ctx) => sendSuccess(res, { auth: ctx.auth as AuthContext }));

		const app = createApp(router, [createAuthGuard({ service })]);
		server = http.createServer(app);
		await new Promise<void>((resolve) => {
			server.listen(0, () => {
				const addr = server.address() as AddressInfo;
				baseUrl = `http://127.0.0.1:${addr.port}`;
				resolve();
			});
		});
	});

	after(async () => {
		await new Promise<void>((resolve) => server.close(() => resolve()));
	});

	it('allows public beacon routes without auth headers', async () => {
		const res = await fetch(`${baseUrl}/api/v1/log/imp/somehash`);
		assert.equal(res.status, 200);
	});

	it('protects /api/v1/venue/:code via AuthGuard without Venue doing any auth', async () => {
		const unauth = await fetch(`${baseUrl}/api/v1/venue/${screenCode}`);
		assert.equal(unauth.status, 401);

		const withScreen = await fetch(`${baseUrl}/api/v1/venue/${screenCode}`, { headers: { 'X-DOOH-SCREEN-KEY': screenKey } });
		assert.equal(withScreen.status, 200);
		const body = (await withScreen.json()) as { data: { code: string; auth: AuthContext } };
		assert.equal(body.data.code, screenCode);
		assert.equal(body.data.auth.type, 'screen');

		const withVendor = await fetch(`${baseUrl}/api/v1/venue/${screenCode}`, { headers: { 'X-DOOH-API-KEY': vendorKey } });
		assert.equal(withVendor.status, 200);
	});

	it('enforces strict dual-key separation on /venue/screens and /venue/screens/:code/config routes', async () => {
		const screenOnVendorRoute = await fetch(`${baseUrl}/api/v1/venue/screens`, { headers: { 'X-DOOH-SCREEN-KEY': screenKey } });
		assert.equal(screenOnVendorRoute.status, 401);

		const vendorOnVendorRoute = await fetch(`${baseUrl}/api/v1/venue/screens`, { headers: { 'X-DOOH-API-KEY': vendorKey } });
		assert.equal(vendorOnVendorRoute.status, 200);

		const vendorOnScreenRoute = await fetch(`${baseUrl}/api/v1/venue/screens/${screenCode}/config`, { headers: { 'X-DOOH-API-KEY': vendorKey } });
		assert.equal(vendorOnScreenRoute.status, 401);

		const screenOnScreenRoute = await fetch(`${baseUrl}/api/v1/venue/screens/${screenCode}/config`, { headers: { 'X-DOOH-SCREEN-KEY': screenKey } });
		assert.equal(screenOnScreenRoute.status, 200);
	});

	it('enforces per-vendor, per-screen, and public IP rate limits with 429 and Retry-After', async () => {
		const counts = new Map<string, number>();
		const rateLimiter = new RateLimiter({
			enabled: true,
			windowSeconds: 60,
			vendorMax: 2,
			screenMax: 1,
			publicIpMax: 2,
			store: {
				increment: async (key: string) => {
					const next = (counts.get(key) ?? 0) + 1;
					counts.set(key, next);
					return next;
				},
			},
		});

		const mem = createMemoryStore({
			[RedisKeyHelper.screenAuth(screenCode)]: { screen_id: 42, venue_id: 12, vendor_id: 5, code: screenCode, secret_key: screenKey, status: 'active' },
			[RedisKeyHelper.vendorAuth(sha256Hex(vendorKey))]: { vendor_id: 5, name: 'Test Media Owner', status: 'active' },
		});
		const rlService = new AuthService({ store: mem.store, masterSecret: MASTER_SECRET });
		const router = new Router();
		router.get('/api/v1/log/imp/:hash', (_req, res) => sendSuccess(res, { ok: true }));
		router.get('/api/v1/venue/screens', (_req, res) => sendSuccess(res, { ok: true }));
		router.get('/api/v1/venue/screens/:code/config', (_req, res) => sendSuccess(res, { ok: true }));

		const rlServer = http.createServer(createApp(router, [createAuthGuard({ service: rlService, rateLimiter })]));
		await new Promise<void>((resolve) => rlServer.listen(0, () => resolve()));
		const rlUrl = `http://127.0.0.1:${(rlServer.address() as AddressInfo).port}`;

		try {
			// Vendor limit = 2 -> 3rd returns 429
			assert.equal((await fetch(`${rlUrl}/api/v1/venue/screens`, { headers: { 'X-DOOH-API-KEY': vendorKey } })).status, 200);
			assert.equal((await fetch(`${rlUrl}/api/v1/venue/screens`, { headers: { 'X-DOOH-API-KEY': vendorKey } })).status, 200);
			const vendorBlocked = await fetch(`${rlUrl}/api/v1/venue/screens`, { headers: { 'X-DOOH-API-KEY': vendorKey } });
			assert.equal(vendorBlocked.status, 429);
			assert.equal(vendorBlocked.headers.get('retry-after'), '60');
			assert.equal(vendorBlocked.headers.get('x-ratelimit-limit'), '2');

			// Screen limit = 1 -> 2nd returns 429
			assert.equal((await fetch(`${rlUrl}/api/v1/venue/screens/${screenCode}/config`, { headers: { 'X-DOOH-SCREEN-KEY': screenKey } })).status, 200);
			assert.equal((await fetch(`${rlUrl}/api/v1/venue/screens/${screenCode}/config`, { headers: { 'X-DOOH-SCREEN-KEY': screenKey } })).status, 429);

			// Public IP limit = 2 -> 3rd returns 429, while /health remains exempt
			assert.equal((await fetch(`${rlUrl}/api/v1/log/imp/abc`, { headers: { 'x-forwarded-for': '203.0.113.9' } })).status, 200);
			assert.equal((await fetch(`${rlUrl}/api/v1/log/imp/abc`, { headers: { 'x-forwarded-for': '203.0.113.9' } })).status, 200);
			assert.equal((await fetch(`${rlUrl}/api/v1/log/imp/abc`, { headers: { 'x-forwarded-for': '203.0.113.9' } })).status, 429);
		} finally {
			await new Promise<void>((resolve) => rlServer.close(() => resolve()));
		}
	});

	it('fails open in RateLimiter when store returns 0 or Redis is unavailable', async () => {
		const limiter = new RateLimiter({
			enabled: true,
			windowSeconds: 60,
			vendorMax: 5,
			store: { increment: async () => 0 },
		});

		const decision = await limiter.check('vendor', 99);
		assert.equal(decision.allowed, true);
		assert.equal(decision.limit, 5);
		assert.equal(decision.remaining, 5);
	});
});
