import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import http from 'node:http';
import type { AddressInfo } from 'node:net';
import { createApp } from '../app.js';
import { assertProductionConfig, config, type AppConfig } from '../config/config.js';
import { Router } from '../router/router.js';
import { readJsonBody, sendError, sendSuccess, verifySecretKey } from '../utils/httpUtil.js';

describe('Core Module - Config, HTTP Body & Secret Utilities', () => {
	it('assertProductionConfig is a no-op outside production and fails fast in production when vars are missing', () => {
		const nonProd: AppConfig = { ...config, isProduction: false, appKey: '' };
		assert.doesNotThrow(() => assertProductionConfig(nonProd));

		const missingProd: AppConfig = {
			...config,
			isProduction: true,
			appUrl: '',
			appKey: '',
			internal: { ...config.internal, internalToken: '' },
		};
		assert.throws(() => assertProductionConfig(missingProd), /APP_URL, APP_KEY.*INTERNAL_SECRET/);

		const validProd: AppConfig = {
			...config,
			isProduction: true,
			appUrl: 'https://api.dooh.test',
			appKey: '0'.repeat(64),
			screenMasterSecret: 'master-secret',
			redis: { ...config.redis, host: '127.0.0.1' },
			mongodb: { ...config.mongodb, uri: 'mongodb://127.0.0.1:27017/dooh' },
			cms: { ...config.cms, baseUrl: 'https://cms.dooh.test' },
			internal: { ...config.internal, internalToken: 'secret-token' },
		};
		assert.doesNotThrow(() => assertProductionConfig(validProd));
	});

	it('verifySecretKey validates constant-time match against config.internal.internalToken', () => {
		const original = config.internal.internalToken;
		config.internal.internalToken = 'secret-internal-123';
		try {
			assert.equal(verifySecretKey('secret-internal-123'), true);
			assert.equal(verifySecretKey('secret-internal-124'), false);
			assert.equal(verifySecretKey('short'), false);
			assert.equal(verifySecretKey(undefined), false);
			assert.equal(verifySecretKey(['secret-internal-123']), false);
		} finally {
			config.internal.internalToken = original;
		}
	});

	it('readJsonBody handles valid JSON, empty body, invalid JSON, and oversized payloads', async () => {
		const server = http.createServer(async (req, res) => {
			try {
				const body = await readJsonBody<Record<string, unknown>>(req, 32);
				sendSuccess(res, body);
			} catch (err: unknown) {
				const msg = err instanceof Error ? err.message : '';
				if (msg.startsWith('PAYLOAD_TOO_LARGE')) {
					sendError(res, 413, 'Payload too large');
					return;
				}
				sendError(res, 400, 'Invalid JSON');
			}
		});

		await new Promise<void>((resolve) => server.listen(0, () => resolve()));
		const baseUrl = `http://127.0.0.1:${(server.address() as AddressInfo).port}`;

		try {
			const okRes = await fetch(baseUrl, { method: 'POST', body: JSON.stringify({ ok: true }) });
			assert.equal(okRes.status, 200);
			assert.deepEqual(((await okRes.json()) as { data: unknown }).data, { ok: true });

			const emptyRes = await fetch(baseUrl, { method: 'POST' });
			assert.equal(emptyRes.status, 200);
			assert.deepEqual(((await emptyRes.json()) as { data: unknown }).data, {});

			const badRes = await fetch(baseUrl, { method: 'POST', body: '{bad-json' });
			assert.equal(badRes.status, 400);

			const largeRes = await fetch(baseUrl, { method: 'POST', body: JSON.stringify({ pad: 'x'.repeat(128) }) });
			assert.equal(largeRes.status, 413);
		} finally {
			await new Promise<void>((resolve) => server.close(() => resolve()));
		}
	});

	it('createApp handles malformed Host header without 500 and sets proper CORS + Vary headers', async () => {
		const prevOrigins = config.allowedOrigins;
		const router = new Router();
		router.get('/api/v1/ping', (_req, res) => sendSuccess(res, { pong: true }));
		const server = http.createServer(createApp(router));
		await new Promise<void>((resolve) => server.listen(0, () => resolve()));
		const baseUrl = `http://127.0.0.1:${(server.address() as AddressInfo).port}`;

		try {
			// Literal '*' without reflecting Origin when wildcard is configured
			config.allowedOrigins = ['*'];
			const wildcardRes = await fetch(`${baseUrl}/api/v1/ping`, { headers: { Origin: 'https://evil.example', Host: 'bad host:invalid' } });
			assert.equal(wildcardRes.status, 200);
			assert.equal(wildcardRes.headers.get('access-control-allow-origin'), '*');

			// Allowlisted origin reflects exact origin + Vary: Origin
			config.allowedOrigins = ['https://cms.dooh.test'];
			const allowedRes = await fetch(`${baseUrl}/api/v1/ping`, { headers: { Origin: 'https://cms.dooh.test' } });
			assert.equal(allowedRes.status, 200);
			assert.equal(allowedRes.headers.get('access-control-allow-origin'), 'https://cms.dooh.test');
			assert.equal(allowedRes.headers.get('vary'), 'Origin');
		} finally {
			config.allowedOrigins = prevOrigins;
			await new Promise<void>((resolve) => server.close(() => resolve()));
		}
	});
});
