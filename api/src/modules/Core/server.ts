import http from 'node:http';
import { coreRouter, createApp } from './app.js';
import { assertProductionConfig, config } from './config/config.js';
import { closeRedisConnection, closeMongoConnection } from '@database';
import { createAuthGuard } from '@modules/Auth/index.js';
import { createDeliveryRouter } from '@modules/Delivery/index.js';
import { createLogRouter, defaultLogFlushWorker } from '@modules/Log/index.js';
import { createVenueRouter } from '@modules/Venue/index.js';

assertProductionConfig();
coreRouter.mount(`${config.apiPrefix}/delivery`, createDeliveryRouter());
coreRouter.mount(`${config.apiPrefix}/log`, createLogRouter());
coreRouter.mount(`${config.apiPrefix}/venue`, createVenueRouter());

const app = createApp(coreRouter, [createAuthGuard()]);
const server = http.createServer(app);
server.requestTimeout = 10_000;
server.headersTimeout = 5_000;
server.keepAliveTimeout = 65_000;

server.listen(config.port, () => {
	console.log(`[DOOH Tracking API Core] Listening on port ${config.port} (${config.nodeEnv})`);
	if (config.worker.enabled && !config.logstash.enabled) {
		defaultLogFlushWorker.start();
	}
});

let isShuttingDown = false;
const handleShutdown = async (signal: string) => {
	if (isShuttingDown) return;
	isShuttingDown = true;
	console.log(`[DOOH Tracking API Core] Received ${signal}. Closing gracefully...`);
	server.close(async () => {
		await defaultLogFlushWorker.stop();
		await closeRedisConnection();
		await closeMongoConnection();
		console.log('[DOOH Tracking API Core] Closed remaining connections and pools.');
		process.exit(0);
	});
	server.closeIdleConnections();

	setTimeout(() => {
		console.error('[DOOH Tracking API Core] Force shutdown after 10s timeout');
		process.exit(1);
	}, 10000).unref();
};

process.on('SIGTERM', () => handleShutdown('SIGTERM'));
process.on('SIGINT', () => handleShutdown('SIGINT'));
