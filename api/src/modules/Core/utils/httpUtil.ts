import type { IncomingMessage, ServerResponse } from 'node:http';
import type { RouteContext } from '../router/router.js';
import { config } from '@core/config/config.js';
import { timingSafeEqual } from 'node:crypto';

export interface ApiResponse<T = unknown> {
	status: 'success' | 'error';
	message: string;
	data?: T;
	errors?: Record<string, string[]>;
}

export const sendJson = (res: ServerResponse, statusCode: number, payload: unknown): void => {
	const body = JSON.stringify(payload);
	res.writeHead(statusCode, {
		'Content-Type': 'application/json; charset=utf-8',
		'Content-Length': Buffer.byteLength(body),
	});
	res.end(body);
};

export const sendNoContent = (res: ServerResponse): void => {
	res.writeHead(204, { 'Content-Length': '0' });
	res.end();
};

export const sendSuccess = <T>(res: ServerResponse, data: T, message = 'Success', statusCode = 200): void => {
	sendJson(res, statusCode, { status: 'success', message, data });
};

export const sendError = (res: ServerResponse, statusCode: number, message: string, errors?: Record<string, string[]>): void => {
	sendJson(res, statusCode, { status: 'error', message, errors });
};

export const extractClientIp = (req: IncomingMessage): string => {
	const forwarded = req.headers['x-forwarded-for'];
	if (typeof forwarded === 'string' && forwarded.trim().length > 0) {
		return forwarded.split(',')[0]?.trim() || '';
	}
	return req.socket.remoteAddress || '';
};

export const getAuthContext = <T>(ctx: RouteContext, res: ServerResponse): T | null => {
	if (!ctx.auth) {
		sendError(res, 401, 'Unauthorized');
		return null;
	}
	return ctx.auth as T;
};

export const readJsonBody = async <T = Record<string, unknown>>(req: IncomingMessage, maxBytes = 1048576): Promise<T> => {
	return new Promise((resolve, reject) => {
		let totalBytes = 0;
		let aborted = false;
		const chunks: Buffer[] = [];

		req.on('data', (chunk: Buffer) => {
			if (aborted) return;
			totalBytes += chunk.length;
			if (totalBytes > maxBytes) {
				aborted = true;
				req.pause();
				reject(new Error('PAYLOAD_TOO_LARGE: Request body exceeds maximum allowed size.'));
				return;
			}
			chunks.push(chunk);
		});

		req.on('end', () => {
			if (aborted) return;
			if (chunks.length === 0) {
				resolve({} as T);
				return;
			}
			try {
				const bodyStr = Buffer.concat(chunks).toString('utf8');
				resolve(JSON.parse(bodyStr) as T);
			} catch {
				reject(new Error('INVALID_JSON: Failed to parse request body as JSON.'));
			}
		});

		req.on('error', (err) => {
			if (!aborted) reject(err);
		});
	});
};

export const verifySecretKey = (key: string | string[] | undefined): boolean => {
	const expected = config.internal.internalToken;
	if (!expected || typeof key !== 'string') return false;
	const a = Buffer.from(key);
	const b = Buffer.from(expected);
	return a.length === b.length && timingSafeEqual(a, b);
};
