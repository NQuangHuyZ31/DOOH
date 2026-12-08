import { config } from '@core/config/config.js';
import { formatBusinessDate } from '@core/utils/dateUtil.js';
import type { DailyAggregatedDelta, RawTrackingLogEvent } from '../types/log.types.js';

const isPositiveInt = (v: unknown): v is number => typeof v === 'number' && Number.isInteger(v) && v > 0;
const isOptionalNonNegInt = (v: unknown): boolean => v === undefined || (typeof v === 'number' && Number.isInteger(v) && v >= 0);

export const sanitizeTrackingEvent = (ev: RawTrackingLogEvent): RawTrackingLogEvent => ({
	event_type: ev.event_type,
	venue_id: ev.venue_id,
	...(ev.screen_id !== undefined ? { screen_id: ev.screen_id } : {}),
	line_item_id: ev.line_item_id,
	...(ev.creative_id !== undefined ? { creative_id: ev.creative_id } : {}),
	timestamp: typeof ev.timestamp === 'string' ? ev.timestamp : '',
	epoch_ms: typeof ev.epoch_ms === 'number' && Number.isFinite(ev.epoch_ms) ? ev.epoch_ms : 0,
	client_hash: ev.client_hash,
	ip: typeof ev.ip === 'string' ? ev.ip : '',
	user_agent: typeof ev.user_agent === 'string' ? ev.user_agent : '',
});

export const isValidTrackingEvent = (item: unknown): item is RawTrackingLogEvent => {
	if (!item || typeof item !== 'object' || Array.isArray(item)) return false;
	const ev = item as Partial<RawTrackingLogEvent>;
	return (
		typeof ev.client_hash === 'string' &&
		ev.client_hash.trim().length > 0 &&
		(ev.event_type === 'imp' || ev.event_type === 'complete') &&
		isPositiveInt(ev.line_item_id) &&
		isPositiveInt(ev.venue_id) &&
		isOptionalNonNegInt(ev.screen_id) &&
		isOptionalNonNegInt(ev.creative_id) &&
		(ev.epoch_ms === undefined || (typeof ev.epoch_ms === 'number' && Number.isFinite(ev.epoch_ms)))
	);
};

export const aggregateTrackingEvents = (events: RawTrackingLogEvent[], timeZone: string = config.timezone): DailyAggregatedDelta[] => {
	const buckets = new Map<string, DailyAggregatedDelta>();
	for (const ev of events) {
		const date = formatBusinessDate(ev.epoch_ms || ev.timestamp, timeZone);
		if (!date || !ev.line_item_id || !ev.venue_id) continue;
		const screenId = ev.screen_id ?? 0;
		const key = `${date}:${ev.line_item_id}:${ev.venue_id}:${screenId}`;
		const bucket = buckets.get(key) ?? { date, line_item_id: ev.line_item_id, venue_id: ev.venue_id, screen_id: screenId, impressions: 0, completes: 0 };
		if (ev.event_type === 'imp') bucket.impressions += 1;
		else if (ev.event_type === 'complete') bucket.completes += 1;
		buckets.set(key, bucket);
	}
	return [...buckets.values()];
};
