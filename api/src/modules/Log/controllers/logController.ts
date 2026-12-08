import type { IncomingMessage, ServerResponse } from 'node:http';
import type { RouteContext } from '@core/router/router.js';
import { extractClientIp, readJsonBody, sendError, sendNoContent, sendSuccess, verifySecretKey } from '@core/utils/httpUtil.js';
import { LogService, defaultLogService } from '../services/logService.js';
import type { LogEventType } from '../types/log.types.js';
import { config } from '@core/config/config.js';
import { LogFlushWorker, defaultLogFlushWorker } from '../workers/logFlushWorker.js';

const isVerifyInternal = () => config.internal.isVerify;
const isActiveLogStash = () => config.logstash.enabled;

export const createLogController = (service: LogService = defaultLogService, worker: LogFlushWorker = defaultLogFlushWorker) => {
	const handleBeacon =
		(eventType: LogEventType) =>
		async (req: IncomingMessage, res: ServerResponse, ctx: RouteContext): Promise<void> => {
			const hash = ctx.params.hash || '';
			const userAgent = typeof req.headers['user-agent'] === 'string' ? req.headers['user-agent'] : '';

			const status = await service.ingestBeacon({ eventType, hash, ip: extractClientIp(req), userAgent });
			if (status === 'invalid_or_expired') {
				sendError(res, 404, 'Tracking link is invalid or expired');
				return;
			}
			sendNoContent(res);
		};

	const recordBulkLogs = async (req: IncomingMessage, res: ServerResponse): Promise<void> => {
		if (!isActiveLogStash()) return sendError(res, 503, 'Logstash bulk ingestion is disabled');

		if (isVerifyInternal() && !verifySecretKey(req.headers['x-internal-token'])) {
			sendError(res, 401, 'Invalid internal token');
			return;
		}

		let body: unknown;
		try {
			body = await readJsonBody(req);
		} catch (err: unknown) {
			const msg = err instanceof Error ? err.message : '';
			return sendError(res, msg.startsWith('PAYLOAD_TOO_LARGE') ? 413 : 400, msg.startsWith('PAYLOAD_TOO_LARGE') ? 'Payload too large' : 'Invalid JSON body');
		}
		if (!Array.isArray(body) || body.length > 2000) return sendError(res, 400, 'Invalid body format');

		try {
			const result = await worker.persistEvents(body);
			return sendSuccess(res, { status: 'ok', ...result });
		} catch {
			return sendError(res, 503, 'Failed to process bulk logs');
		}
	};

	return {
		recordImpression: handleBeacon('imp'),
		recordComplete: handleBeacon('complete'),
		recordBulkLogs,
	};
};
