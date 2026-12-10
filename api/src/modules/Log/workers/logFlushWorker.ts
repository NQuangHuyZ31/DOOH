import { RedisKeyHelper } from '@database';
import { config } from '@core/config/config.js';
import type { LogFlushMongoSink, LogFlushQueueStore, LogFlushResult, RawTrackingLogEvent } from '../types/log.types.js';
import { aggregateTrackingEvents, isValidTrackingEvent, sanitizeTrackingEvent } from '../utils/logEventHelper.js';
import { defaultMongoSink, defaultRedisQueueStore } from './logFlushStores.js';

export { aggregateTrackingEvents, sanitizeTrackingEvent };

const MAX_DRAIN_ROUNDS = 10;

export interface LogFlushWorkerOptions {
	queueStore?: LogFlushQueueStore;
	mongoSink?: LogFlushMongoSink;
	intervalMs?: number;
	batchSize?: number;
	queueKey?: string;
	timeZone?: string;
}

export class LogFlushWorker {
	private queueStore: LogFlushQueueStore;
	private mongoSink: LogFlushMongoSink;
	private intervalMs: number;
	private batchSize: number;
	private queueKey: string;
	private timeZone: string;
	private timer: NodeJS.Timeout | null = null;
	private indexesReady = false;
	private activeFlush: Promise<LogFlushResult> | null = null;

	constructor(options: LogFlushWorkerOptions = {}) {
		this.queueStore = options.queueStore ?? defaultRedisQueueStore;
		this.mongoSink = options.mongoSink ?? defaultMongoSink;
		this.intervalMs = options.intervalMs ?? config.worker.flushIntervalMs;
		this.batchSize = options.batchSize ?? config.worker.flushBatchSize;
		this.queueKey = options.queueKey ?? RedisKeyHelper.rawQueue();
		this.timeZone = options.timeZone ?? config.timezone;
	}

	public start(): void {
		if (this.timer) return;
		this.timer = setInterval(() => {
			void this.drainSafely();
		}, this.intervalMs);
		this.timer.unref();
		void this.drainSafely();
	}

	public async stop(): Promise<void> {
		if (this.timer) {
			clearInterval(this.timer);
			this.timer = null;
		}
		if (this.activeFlush) {
			await this.activeFlush.catch(() => {});
		}
	}

	public async flushOnce(): Promise<LogFlushResult> {
		if (this.activeFlush) return this.activeFlush;
		this.activeFlush = this.runSingleBatch().finally(() => {
			this.activeFlush = null;
		});
		return this.activeFlush;
	}

	private async drainSafely(): Promise<void> {
		try {
			for (let round = 0; round < MAX_DRAIN_ROUNDS; round++) {
				const res = await this.flushOnce();
				if (res.popped < this.batchSize) break;
			}
		} catch (err: unknown) {
			if (!config.isTest) {
				console.error('[LogFlushWorker] Flush cycle failed (will retry next interval):', err instanceof Error ? err.message : err);
			}
		}
	}

	private async runSingleBatch(): Promise<LogFlushResult> {
		const rawItems = await this.queueStore.peekBatch(this.queueKey, this.batchSize);
		if (rawItems.length === 0) {
			return { popped: 0, insertedRaw: 0, skippedDuplicates: 0, aggregatedBuckets: 0 };
		}

		const parsed: RawTrackingLogEvent[] = [];
		for (const raw of rawItems) {
			try {
				parsed.push(JSON.parse(raw) as RawTrackingLogEvent);
			} catch {
				// Skip malformed JSON entry so it cannot block the queue
			}
		}

		const persisted = await this.persistEvents(parsed);
		// Trim Redis queue ONLY after MongoDB writes succeed
		await this.queueStore.trimBatch(this.queueKey, rawItems.length);

		return { popped: rawItems.length, ...persisted };
	}

	public async persistEvents(events: RawTrackingLogEvent[]): Promise<Omit<LogFlushResult, 'popped'>> {
		const valid = events.filter(isValidTrackingEvent).map(sanitizeTrackingEvent);
		if (valid.length === 0) return { insertedRaw: 0, skippedDuplicates: 0, aggregatedBuckets: 0 };

		const uniqueMap = new Map<string, RawTrackingLogEvent>();
		for (const ev of valid) {
			if (!uniqueMap.has(ev.client_hash)) uniqueMap.set(ev.client_hash, ev);
		}
		const uniqueEvents = Array.from(uniqueMap.values());

		if (!this.indexesReady) {
			await this.mongoSink.ensureIndexes();
			this.indexesReady = true;
		}

		const insertedIndices = await this.mongoSink.insertRawLogs(uniqueEvents);
		const pendingEvents = await this.resolvePendingAggregateEvents(uniqueEvents, insertedIndices);

		const deltas = aggregateTrackingEvents(pendingEvents, this.timeZone);
		if (deltas.length > 0) await this.mongoSink.upsertDailyAggregates(deltas);
		if (this.mongoSink.markAggregated && pendingEvents.length > 0) {
			await this.mongoSink.markAggregated(pendingEvents.map((e) => e.client_hash));
		}

		return { insertedRaw: insertedIndices.size, skippedDuplicates: valid.length - insertedIndices.size, aggregatedBuckets: deltas.length };
	}

	private async resolvePendingAggregateEvents(valid: RawTrackingLogEvent[], insertedIndices: Set<number>): Promise<RawTrackingLogEvent[]> {
		if (!this.mongoSink.findUnaggregatedHashes) {
			return valid.filter((_, idx) => insertedIndices.has(idx));
		}

		const pendingHashes = await this.mongoSink.findUnaggregatedHashes(valid.map((e) => e.client_hash));
		const seen = new Set<string>();
		return valid.filter((e) => {
			if (!pendingHashes.has(e.client_hash) || seen.has(e.client_hash)) return false;
			seen.add(e.client_hash);
			return true;
		});
	}
}

export const defaultLogFlushWorker = new LogFlushWorker();
