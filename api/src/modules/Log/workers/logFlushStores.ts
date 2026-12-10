import type { Db } from 'mongodb';
import { getMongoDb, getReadyRedis } from '@database';
import type { DailyAggregatedDelta, LogFlushMongoSink, LogFlushQueueStore, RawTrackingLogEvent } from '../types/log.types.js';
import { sanitizeTrackingEvent } from '../utils/logEventHelper.js';

const RAW_LOGS_COLLECTION = 'tracking_logs';
const DAILY_REPORTS_COLLECTION = 'daily_aggregated_reports';
const MONGO_DUPLICATE_KEY_CODE = 11000;

interface BulkWriteErrorLike {
	writeErrors?: Array<{ index?: number; code?: number }> | { index?: number; code?: number };
	writeConcernErrors?: unknown[];
	result?: { upsertedIds?: Record<string, unknown> };
}

// Returns failed op indices ONLY when every failure in the bulk write is E11000 (duplicate key)
const extractDuplicateKeyErrorIndices = (err: unknown): number[] | null => {
	if (!err || typeof err !== 'object') return null;
	const bulkErr = err as BulkWriteErrorLike;
	if (Array.isArray(bulkErr.writeConcernErrors) && bulkErr.writeConcernErrors.length > 0) return null;
	const rawErrors = Array.isArray(bulkErr.writeErrors) ? bulkErr.writeErrors : bulkErr.writeErrors ? [bulkErr.writeErrors] : [];
	if (rawErrors.length === 0 || !rawErrors.every((entry) => entry?.code === MONGO_DUPLICATE_KEY_CODE)) return null;
	return rawErrors.map((entry) => Number(entry.index)).filter((idx) => Number.isInteger(idx) && idx >= 0);
};

export const defaultRedisQueueStore: LogFlushQueueStore = {
	peekBatch: async (queueKey: string, count: number): Promise<string[]> => {
		const client = await getReadyRedis();
		return client ? client.lrange(queueKey, 0, count - 1) : [];
	},
	trimBatch: async (queueKey: string, count: number): Promise<void> => {
		const client = await getReadyRedis();
		if (client && count > 0) await client.ltrim(queueKey, count, -1);
	},
};

export const createMongoSink = (getDb: () => Promise<Db> = getMongoDb): LogFlushMongoSink => ({
	ensureIndexes: async (): Promise<void> => {
		const db = await getDb();
		await Promise.all([
			db.collection(RAW_LOGS_COLLECTION).createIndex({ client_hash: 1 }, { unique: true }),
			db.collection(RAW_LOGS_COLLECTION).createIndex({ epoch_ms: -1 }),
			db.collection(RAW_LOGS_COLLECTION).createIndex({ line_item_id: 1, epoch_ms: -1 }),
			db.collection(RAW_LOGS_COLLECTION).createIndex({ venue_id: 1, epoch_ms: -1 }),
			db.collection(RAW_LOGS_COLLECTION).createIndex({ screen_id: 1, epoch_ms: -1 }),
			db.collection(DAILY_REPORTS_COLLECTION).createIndex({ date: 1, line_item_id: 1, venue_id: 1, screen_id: 1 }, { unique: true }),
			db.collection(DAILY_REPORTS_COLLECTION).createIndex({ date: 1, venue_id: 1 }),
		]);
	},
	insertRawLogs: async (events: RawTrackingLogEvent[]): Promise<Set<number>> => {
		if (events.length === 0) return new Set();
		const db = await getDb();
		const now = new Date();
		const ops = events.map((ev) => ({
			updateOne: {
				filter: { client_hash: ev.client_hash },
				update: { $setOnInsert: { ...sanitizeTrackingEvent(ev), aggregated: false, created_at: now } },
				upsert: true,
			},
		}));
		try {
			const res = await db.collection(RAW_LOGS_COLLECTION).bulkWrite(ops, { ordered: false });
			return new Set(Object.keys(res.upsertedIds).map(Number));
		} catch (err: unknown) {
			if (!extractDuplicateKeyErrorIndices(err)) throw err;
			const upsertedIds = (err as BulkWriteErrorLike).result?.upsertedIds ?? {};
			return new Set(Object.keys(upsertedIds).map(Number));
		}
	},
	findUnaggregatedHashes: async (hashes: string[]): Promise<Set<string>> => {
		if (hashes.length === 0) return new Set();
		const db = await getDb();
		const docs = await db
			.collection(RAW_LOGS_COLLECTION)
			.find({ client_hash: { $in: hashes }, aggregated: false }, { projection: { _id: 0, client_hash: 1 } })
			.toArray();
		return new Set(docs.map((d) => String(d.client_hash)));
	},
	upsertDailyAggregates: async (deltas: DailyAggregatedDelta[]): Promise<void> => {
		if (deltas.length === 0) return;
		const db = await getDb();
		const now = new Date();
		const ops = deltas.map((d) => ({
			updateOne: {
				filter: { date: d.date, line_item_id: d.line_item_id, venue_id: d.venue_id, screen_id: d.screen_id },
				update: {
					$inc: { impressions: d.impressions, completes: d.completes },
					$set: { updated_at: now },
					$setOnInsert: { created_at: now },
				},
				upsert: true,
			},
		}));
		try {
			await db.collection(DAILY_REPORTS_COLLECTION).bulkWrite(ops, { ordered: false });
		} catch (err: unknown) {
			const dupIndices = extractDuplicateKeyErrorIndices(err);
			if (!dupIndices || dupIndices.length === 0) throw err;
			const retryOps = dupIndices.map((idx) => ops[idx]).filter((op): op is (typeof ops)[number] => Boolean(op));
			if (retryOps.length === 0) throw err;
			await db.collection(DAILY_REPORTS_COLLECTION).bulkWrite(retryOps, { ordered: false });
		}
	},
	markAggregated: async (hashes: string[]): Promise<void> => {
		if (hashes.length === 0) return;
		const db = await getDb();
		await db.collection(RAW_LOGS_COLLECTION).updateMany({ client_hash: { $in: hashes }, aggregated: false }, { $set: { aggregated: true } });
	},
});

export const defaultMongoSink: LogFlushMongoSink = createMongoSink();
