import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { config } from '../config/config.js';
import { encryptToken, decryptToken } from '../utils/tokenCrypto.js';

const TEST_KEY = '0123456789abcdef0123456789abcdef0123456789abcdef0123456789abcdef';

describe('Core Module - Token Crypto AES-256-GCM Tests', () => {
	it('encrypts and decrypts payload successfully', () => {
		const payload = {
			venue_id: 101,
			line_item_id: 202,
			exp: Math.floor(Date.now() / 1000) + 3600,
		};

		const hash = encryptToken(payload, TEST_KEY);
		assert.ok(typeof hash === 'string');
		assert.ok(hash.length > 28);

		const decrypted = decryptToken(hash, TEST_KEY);
		assert.ok(decrypted !== null);
		assert.equal(decrypted.venue_id, 101);
		assert.equal(decrypted.line_item_id, 202);
	});

	it('returns null when token is expired, missing exp, or has non-positive exp', () => {
		const expiredHash = encryptToken({ venue_id: 101, line_item_id: 202, exp: Math.floor(Date.now() / 1000) - 10 }, TEST_KEY);
		assert.equal(decryptToken(expiredHash, TEST_KEY), null);

		const noExpHash = encryptToken({ venue_id: 101, line_item_id: 202 }, TEST_KEY);
		assert.equal(decryptToken(noExpHash, TEST_KEY), null);

		const zeroExpHash = encryptToken({ venue_id: 101, line_item_id: 202, exp: 0 }, TEST_KEY);
		assert.equal(decryptToken(zeroExpHash, TEST_KEY), null);
	});

	it('returns null when hash is tampered or corrupted', () => {
		const hash = encryptToken({ venue_id: 101, line_item_id: 202, exp: Math.floor(Date.now() / 1000) + 60 }, TEST_KEY);
		const tampered = hash.slice(0, -4) + 'zzzz';
		assert.equal(decryptToken(tampered, TEST_KEY), null);
	});

	it('handles non-hex 64-char keys safely and fails fast on empty APP_KEY', () => {
		const nonHex64Key = 'g'.repeat(64);
		const hash = encryptToken({ venue_id: 1, line_item_id: 2, exp: Math.floor(Date.now() / 1000) + 60 }, nonHex64Key);
		assert.equal(decryptToken(hash, nonHex64Key)?.venue_id, 1);

		const prevKey = config.appKey;
		config.appKey = '';
		try {
			assert.throws(() => encryptToken({ venue_id: 1, line_item_id: 2, exp: 9999999999 }, ''), /APP_KEY is required/);
		} finally {
			config.appKey = prevKey;
		}
	});
});
