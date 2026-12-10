import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { Readable } from 'node:stream';
import type { IncomingMessage, ServerResponse } from 'node:http';
import type { Db } from 'mongodb';
import { config } from '@core/config/config.js';
import { createLogController } from '../controllers/logController.js';
import { createMongoSink } from '../workers/logFlushStores.js';
import { aggregateTrackingEvents, LogFlushWorker } from '../workers/logFlushWorker.js';
import type { DailyAggregatedDelta, LogFlushMongoSink, LogFlushQueueStore, RawTrackingLogEvent } from '../types/log.types.js';

const makeEvent = (overrides: Partial<RawTrackingLogEvent> & { client_hash: string }): RawTrackingLogEvent => ({
	event_type: 'imp',
	venue_id: 5,
	screen_id: 12,
	line_item_id: 101,
	creative_id: 22,
	timestamp: '2026-11-27T08:00:00.000Z',
	epoch_ms: Date.parse('2026-11-27T08:00:00.000Z'),
	ip: '192.168.1.0',
	user_agent: 'DOOH-Player/1.0',
	...overrides,
});

const createInMemoryPipeline = (initial: string[] = []) => {
	let queue = [...initial];
	const rawDocs = new Map<string, RawTrackingLogEvent & { aggregated: boolean }>();
	const dailyReports = new Map<string, DailyAggregatedDelta>();
	let indexesEnsured = 0;

	const queueStore: LogFlushQueueStore = {
		peekBatch: async (_key, count) => queue.slice(0, count),
		trimBatch: async (_key, count) => {
			queue = queue.slice(count);
		},
	};

	const mongoSink: LogFlushMongoSink = {
		ensureIndexes: async () => {
			indexesEnsured += 1;
		},
		insertRawLogs: async (events) => {
			const inserted = new Set<number>();
			events.forEach((ev, idx) => {
				if (!rawDocs.has(ev.client_hash)) {
					rawDocs.set(ev.client_hash, { ...ev, aggregated: false });
					inserted.add(idx);
				}
			});
			return inserted;
		},
		findUnaggregatedHashes: async (hashes) => new Set(hashes.filter((h) => rawDocs.get(h)?.aggregated === false)),
		upsertDailyAggregates: async (deltas) => {
			for (const d of deltas) {
				const k = `${d.date}:${d.line_item_id}:${d.venue_id}:${d.screen_id}`;
				const cur = dailyReports.get(k) ?? { ...d, impressions: 0, completes: 0 };
				cur.impressions += d.impressions;
				cur.completes += d.completes;
				dailyReports.set(k, cur);
			}
		},
		markAggregated: async (hashes) => {
			for (const h of hashes) {
				const doc = rawDocs.get(h);
				if (doc) doc.aggregated = true;
			}
		},
	};

	return { queueStore, mongoSink, getQueue: () => queue, rawDocs, dailyReports, getIndexesEnsured: () => indexesEnsured };
};

describe('LogFlushWorker - Redis to MongoDB Batch Pipeline', () => {
	it('flushes mixed imp/complete events, aggregates by (date, line_item, venue, screen), and trims queue', async () => {
		const events = [
			makeEvent({ client_hash: 'h1', event_type: 'imp', line_item_id: 101, screen_id: 12 }),
			makeEvent({ client_hash: 'h2', event_type: 'complete', line_item_id: 101, screen_id: 12 }),
			makeEvent({ client_hash: 'h3', event_type: 'imp', line_item_id: 101, screen_id: 12 }),
			makeEvent({ client_hash: 'h4', event_type: 'imp', line_item_id: 102, screen_id: 15 }),
		];
		const mem = createInMemoryPipeline(events.map((e) => JSON.stringify(e)));
		const worker = new LogFlushWorker({ queueStore: mem.queueStore, mongoSink: mem.mongoSink, batchSize: 100 });

		const res = await worker.flushOnce();
		assert.deepEqual(res, { popped: 4, insertedRaw: 4, skippedDuplicates: 0, aggregatedBuckets: 2 });
		assert.equal(mem.getQueue().length, 0);
		assert.equal(mem.rawDocs.size, 4);
		assert.equal(mem.getIndexesEnsured(), 1);
		assert.deepEqual(mem.dailyReports.get('2026-11-27:101:5:12'), { date: '2026-11-27', line_item_id: 101, venue_id: 5, screen_id: 12, impressions: 2, completes: 1 });
		assert.deepEqual(mem.dailyReports.get('2026-11-27:102:5:15'), { date: '2026-11-27', line_item_id: 102, venue_id: 5, screen_id: 15, impressions: 1, completes: 0 });
	});

	it('is idempotent on crash recovery: re-reading same batch never double-counts daily aggregates', async () => {
		const events = [
			makeEvent({ client_hash: 'retry-1', event_type: 'imp' }),
			makeEvent({ client_hash: 'retry-2', event_type: 'complete' }),
		];
		const mem = createInMemoryPipeline(events.map((e) => JSON.stringify(e)));
		let failTrimOnce = true;
		const flakyQueue: LogFlushQueueStore = {
			peekBatch: mem.queueStore.peekBatch,
			trimBatch: async (k, c) => {
				if (failTrimOnce) {
					failTrimOnce = false;
					throw new Error('Simulated crash before LTRIM');
				}
				await mem.queueStore.trimBatch(k, c);
			},
		};

		const worker = new LogFlushWorker({ queueStore: flakyQueue, mongoSink: mem.mongoSink, batchSize: 100 });
		await assert.rejects(() => worker.flushOnce(), /Simulated crash before LTRIM/);
		assert.equal(mem.getQueue().length, 2);

		// Retry after crash: Mongo already has retry-1 and retry-2 -> 0 newly inserted, daily totals remain 1/1
		const retryRes = await worker.flushOnce();
		assert.deepEqual(retryRes, { popped: 2, insertedRaw: 0, skippedDuplicates: 2, aggregatedBuckets: 0 });
		assert.equal(mem.getQueue().length, 0);
		assert.deepEqual(mem.dailyReports.get('2026-11-27:101:5:12'), { date: '2026-11-27', line_item_id: 101, venue_id: 5, screen_id: 12, impressions: 1, completes: 1 });
	});

	it('preserves Redis queue when MongoDB write fails and skips malformed JSON safely', async () => {
		const validEv = makeEvent({ client_hash: 'ok-1', event_type: 'imp' });
		const mem = createInMemoryPipeline(['{bad-json', JSON.stringify(validEv)]);

		let mongoDown = true;
		const flakyMongo: LogFlushMongoSink = {
			ensureIndexes: mem.mongoSink.ensureIndexes,
			insertRawLogs: async (events) => {
				if (mongoDown) throw new Error('MongoDB timeout');
				return mem.mongoSink.insertRawLogs(events);
			},
			upsertDailyAggregates: mem.mongoSink.upsertDailyAggregates,
		};

		const worker = new LogFlushWorker({ queueStore: mem.queueStore, mongoSink: flakyMongo, batchSize: 100 });
		await assert.rejects(() => worker.flushOnce(), /MongoDB timeout/);
		assert.equal(mem.getQueue().length, 2);

		mongoDown = false;
		const recovered = await worker.flushOnce();
		assert.deepEqual(recovered, { popped: 2, insertedRaw: 1, skippedDuplicates: 0, aggregatedBuckets: 1 });
		assert.equal(mem.getQueue().length, 0);
		assert.equal(aggregateTrackingEvents([validEv]).length, 1);
	});

	it('buckets daily_aggregated_reports using business timezone (Asia/Ho_Chi_Minh) across UTC midnight', () => {
		const events = [
			makeEvent({ client_hash: 'tz-1', event_type: 'imp', timestamp: '2026-11-29T16:59:59.000Z', epoch_ms: Date.parse('2026-11-29T16:59:59.000Z') }),
			makeEvent({ client_hash: 'tz-2', event_type: 'imp', timestamp: '2026-11-29T17:30:00.000Z', epoch_ms: Date.parse('2026-11-29T17:30:00.000Z') }),
			makeEvent({ client_hash: 'tz-3', event_type: 'complete', timestamp: '2026-11-29T17:30:15.000Z', epoch_ms: Date.parse('2026-11-29T17:30:15.000Z') }),
		];

		const deltas = aggregateTrackingEvents(events, 'Asia/Ho_Chi_Minh');
		assert.equal(deltas.length, 2);
		assert.deepEqual(deltas.find((d) => d.date === '2026-11-29'), { date: '2026-11-29', line_item_id: 101, venue_id: 5, screen_id: 12, impressions: 1, completes: 0 });
		assert.deepEqual(deltas.find((d) => d.date === '2026-11-30'), { date: '2026-11-30', line_item_id: 101, venue_id: 5, screen_id: 12, impressions: 1, completes: 1 });
	});

	it('persistEvents filters invalid records and skips duplicate client_hash without double-counting', async () => {
		const mem = createInMemoryPipeline();
		const worker = new LogFlushWorker({ queueStore: mem.queueStore, mongoSink: mem.mongoSink });
		const first = await worker.persistEvents([makeEvent({ client_hash: 'bulk-1', event_type: 'imp' }), { bad: true } as unknown as RawTrackingLogEvent]);
		assert.deepEqual(first, { insertedRaw: 1, skippedDuplicates: 0, aggregatedBuckets: 1 });

		const second = await worker.persistEvents([makeEvent({ client_hash: 'bulk-1', event_type: 'imp' }), makeEvent({ client_hash: 'bulk-2', event_type: 'complete' })]);
		assert.deepEqual(second, { insertedRaw: 1, skippedDuplicates: 1, aggregatedBuckets: 1 });
		assert.deepEqual(mem.dailyReports.get('2026-11-27:101:5:12'), { date: '2026-11-27', line_item_id: 101, venue_id: 5, screen_id: 12, impressions: 1, completes: 1 });
	});

	it('recordBulkLogs enforces internal token, validates body, returns 200 on valid batch and 503 on sink error', async () => {
		const prevEnabled = config.logstash.enabled;
		const prevVerify = config.internal.isVerify;
		const prevToken = config.internal.internalToken;
		config.logstash.enabled = true;
		config.internal.isVerify = true;
		config.internal.internalToken = 'secret-test-token';

		const invoke = async (body: string, token?: string, sinkOverride?: LogFlushMongoSink) => {
			const mem = createInMemoryPipeline();
			const worker = new LogFlushWorker({ queueStore: mem.queueStore, mongoSink: sinkOverride ?? mem.mongoSink });
			const controller = createLogController(undefined, worker);
			const req = Object.assign(Readable.from([Buffer.from(body)]), { headers: token ? { 'x-internal-token': token } : {} }) as unknown as IncomingMessage;
			let statusCode = 0;
			let rawBody = '';
			const res = {
				writeHead: (code: number) => {
					statusCode = code;
				},
				end: (chunk?: string) => {
					rawBody = chunk ?? '';
				},
			} as unknown as ServerResponse;
			await controller.recordBulkLogs(req, res);
			return { statusCode, json: rawBody ? JSON.parse(rawBody) : null };
		};

		try {
			assert.equal((await invoke('[]', 'wrong-token')).statusCode, 401);
			assert.equal((await invoke('{"not":"array"}', 'secret-test-token')).statusCode, 400);
			assert.equal((await invoke('{bad-json', 'secret-test-token')).statusCode, 400);
			assert.equal((await invoke(`[{"pad":"${'x'.repeat(1048577)}"}]`, 'secret-test-token')).statusCode, 413);

			const ok = await invoke(JSON.stringify([makeEvent({ client_hash: 'http-1', event_type: 'imp' })]), 'secret-test-token');
			assert.equal(ok.statusCode, 200);
			assert.equal(ok.json?.data?.insertedRaw, 1);

			const failingSink: LogFlushMongoSink = {
				ensureIndexes: async () => {},
				insertRawLogs: async () => {
					throw new Error('Mongo unavailable');
				},
				upsertDailyAggregates: async () => {},
			};
			assert.equal((await invoke(JSON.stringify([makeEvent({ client_hash: 'http-2' })]), 'secret-test-token', failingSink)).statusCode, 503);
		} finally {
			config.logstash.enabled = prevEnabled;
			config.internal.isVerify = prevVerify;
			config.internal.internalToken = prevToken;
		}
	});

	it('recovers daily_aggregated_reports without data loss when upsertDailyAggregates fails mid-batch', async () => {
		const events = [
			makeEvent({ client_hash: 'partial-1', event_type: 'imp' }),
			makeEvent({ client_hash: 'partial-2', event_type: 'complete' }),
		];
		const mem = createInMemoryPipeline(events.map((e) => JSON.stringify(e)));

		let failAggOnce = true;
		const flakyAggSink: LogFlushMongoSink = {
			...mem.mongoSink,
			upsertDailyAggregates: async (deltas) => {
				if (failAggOnce) {
					failAggOnce = false;
					throw new Error('Aggregate timeout');
				}
				await mem.mongoSink.upsertDailyAggregates!(deltas);
			},
		};

		const worker = new LogFlushWorker({ queueStore: mem.queueStore, mongoSink: flakyAggSink, batchSize: 100 });
		await assert.rejects(() => worker.flushOnce(), /Aggregate timeout/);
		assert.equal(mem.getQueue().length, 2);
		assert.equal(mem.rawDocs.size, 2);
		assert.equal(mem.dailyReports.size, 0);

		const retry = await worker.flushOnce();
		assert.deepEqual(retry, { popped: 2, insertedRaw: 0, skippedDuplicates: 2, aggregatedBuckets: 1 });
		assert.equal(mem.getQueue().length, 0);
		assert.deepEqual(mem.dailyReports.get('2026-11-27:101:5:12'), { date: '2026-11-27', line_item_id: 101, venue_id: 5, screen_id: 12, impressions: 1, completes: 1 });
	});

	it('rejects malformed types and strips unexpected fields before writing to MongoDB', async () => {
		const mem = createInMemoryPipeline();
		const worker = new LogFlushWorker({ queueStore: mem.queueStore, mongoSink: mem.mongoSink });

		const dirty = {
			...makeEvent({ client_hash: 'clean-1', event_type: 'imp' }),
			extra_malicious: 'drop-me',
			$set: { hacked: true },
		} as unknown as RawTrackingLogEvent;
		const badTypes = {
			...makeEvent({ client_hash: 'bad-type', event_type: 'imp' }),
			line_item_id: '101' as unknown as number,
		};

		const res = await worker.persistEvents([dirty, badTypes]);
		assert.deepEqual(res, { insertedRaw: 1, skippedDuplicates: 0, aggregatedBuckets: 1 });
		const stored = mem.rawDocs.get('clean-1') as Record<string, unknown> | undefined;
		assert.ok(stored);
		assert.equal('extra_malicious' in stored, false);
		assert.equal('$set' in stored, false);
		assert.equal(mem.rawDocs.has('bad-type'), false);
	});

	it('deduplicates repeated client_hash within the same batch before calling insertRawLogs', async () => {
		const mem = createInMemoryPipeline();
		let receivedCount = 0;
		const spySink: LogFlushMongoSink = {
			...mem.mongoSink,
			insertRawLogs: async (events) => {
				receivedCount = events.length;
				return mem.mongoSink.insertRawLogs(events);
			},
		};

		const worker = new LogFlushWorker({ queueStore: mem.queueStore, mongoSink: spySink });
		const res = await worker.persistEvents([
			makeEvent({ client_hash: 'dup-in-batch', event_type: 'imp' }),
			makeEvent({ client_hash: 'dup-in-batch', event_type: 'imp' }),
			makeEvent({ client_hash: 'unique-in-batch', event_type: 'complete' }),
		]);

		assert.equal(receivedCount, 2);
		assert.deepEqual(res, { insertedRaw: 2, skippedDuplicates: 1, aggregatedBuckets: 1 });
		assert.deepEqual(mem.dailyReports.get('2026-11-27:101:5:12'), { date: '2026-11-27', line_item_id: 101, venue_id: 5, screen_id: 12, impressions: 1, completes: 1 });
	});

	it('createMongoSink.insertRawLogs tolerates E11000-only bulk race and rethrows non-11000 errors', async () => {
		let mode: 'e11000' | 'mixed' = 'e11000';
		const mockDb = {
			collection: () => ({
				bulkWrite: async () => {
					if (mode === 'e11000') {
						throw { writeErrors: [{ index: 1, code: 11000 }], result: { upsertedIds: { 0: 'oid-0' } } };
					}
					throw { writeErrors: [{ index: 0, code: 11000 }, { index: 1, code: 50 }] };
				},
			}),
		} as unknown as Db;

		const sink = createMongoSink(async () => mockDb);
		const inserted = await sink.insertRawLogs([makeEvent({ client_hash: 'race-0' }), makeEvent({ client_hash: 'race-1' })]);
		assert.deepEqual(Array.from(inserted), [0]);

		mode = 'mixed';
		await assert.rejects(() => sink.insertRawLogs([makeEvent({ client_hash: 'race-0' }), makeEvent({ client_hash: 'race-1' })]));
	});

	it('createMongoSink.upsertDailyAggregates retries only E11000-failed buckets without double-incrementing succeeded ones', async () => {
		const bulkCalls: unknown[][] = [];
		const mockDb = {
			collection: () => ({
				bulkWrite: async (ops: unknown[]) => {
					bulkCalls.push(ops);
					if (bulkCalls.length === 1) {
						throw { writeErrors: [{ index: 1, code: 11000 }] };
					}
					return { ok: 1 };
				},
			}),
		} as unknown as Db;

		const sink = createMongoSink(async () => mockDb);
		const deltas: DailyAggregatedDelta[] = [
			{ date: '2026-12-10', line_item_id: 101, venue_id: 5, screen_id: 12, impressions: 3, completes: 1 },
			{ date: '2026-12-10', line_item_id: 102, venue_id: 5, screen_id: 13, impressions: 4, completes: 2 },
		];
		await sink.upsertDailyAggregates(deltas);

		assert.equal(bulkCalls.length, 2);
		assert.equal(bulkCalls[0].length, 2);
		assert.equal(bulkCalls[1].length, 1);
		const retriedFilter = (bulkCalls[1][0] as { updateOne: { filter: { line_item_id: number } } }).updateOne.filter;
		assert.equal(retriedFilter.line_item_id, 102);
	});
});
