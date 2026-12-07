import type { IncomingMessage, ServerResponse } from 'node:http';
import type { RouteContext } from '@core/router/router.js';
import { extractClientIp, readJsonBody, sendError, sendNoContent, sendSuccess, verifySecretKey } from '@core/utils/httpUtil.js';
import { LogService, defaultLogService } from '../services/logService.js';
import type { LogEventType } from '../types/log.types.js';
import { config } from '@core/config/config.js';
import { defaultLogFlushWorker } from '../workers/logFlushWorker.js';

const isVerifyInternal = () => {
	return config.internal.isVerify;
};

const isActiveLogStash = () => {
	return config.logstash.enabled;
};

export const createLogController = (service: LogService = defaultLogService) => {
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
		if (!isActiveLogStash()) return sendError(res, 500, 'Service is busy, please try again later');

		if (isVerifyInternal() && !verifySecretKey(req.headers['x-internal-token'])) {
			sendError(res, 401, 'Invalid internal token');
			return;
		}

		const body = await readJsonBody(req);
		if (!Array.isArray(body) || body.length > 2000) return sendError(res, 400, 'Invalid body format');

		try {
			const result = await defaultLogFlushWorker.persistEvents(body);
			return sendSuccess(res, { status: 'ok', ...result });
		} catch (error) {
			return sendError(res, 503, 'Failed to process bulk logs');
		}
	};

	return {
		recordImpression: handleBeacon('imp'),
		recordComplete: handleBeacon('complete'),
		recordBulkLogs,
	};
};
