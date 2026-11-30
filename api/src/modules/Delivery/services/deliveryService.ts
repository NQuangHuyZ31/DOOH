import { defaultCacheStore, readCacheJson, RedisKeyHelper, writeCacheJson, type CacheStore } from '@database';
import { config } from '@core/config/config.js';
import { formatBusinessDate } from '@core/utils/dateUtil.js';
import { CmsClient, defaultCmsClient } from '@core/utils/cmsClient.js';
import type { AuthContext, ScreenAuthRecord } from '@modules/Auth/types/auth.types.js';
import { buildTrackingUrls } from '@modules/Log/index.js';
import type { CachedPlaylist, CachedPlaylistSlot, DeliveredPlaylistSlot, DeliveryFallbackResolver, DeliveryResult, TrackingUrlBuilder } from '../types/delivery.types.js';

const NEAR_CAP_REFRESH_SECONDS = 60;
const NEAR_CAP_RATIO = 0.9;

export interface DeliveryServiceOptions {
	store?: CacheStore;
	fallback?: DeliveryFallbackResolver;
	cmsClient?: CmsClient;
	trackingUrlBuilder?: TrackingUrlBuilder;
	timeZone?: string;
	nowProvider?: () => Date;
}

const createCmsDeliveryFallback = (cms: CmsClient): DeliveryFallbackResolver => ({
	fetchPlaylist: ({ screenId, venueId }) => cms.getJson<CachedPlaylist>('/delivery/playlist', { screen_id: screenId, venue_id: venueId }),
	resolveScreen: (screenCode: string) => cms.getJson<ScreenAuthRecord>('/auth/screen', { code: screenCode }),
});

export class DeliveryService {
	private store: CacheStore;
	private fallback: DeliveryFallbackResolver;
	private buildTracking: TrackingUrlBuilder;
	private timeZone: string;
	private nowProvider: () => Date;

	constructor(options: DeliveryServiceOptions = {}) {
		this.store = options.store ?? defaultCacheStore;
		this.fallback = options.fallback ?? createCmsDeliveryFallback(options.cmsClient ?? defaultCmsClient);
		this.buildTracking = options.trackingUrlBuilder ?? ((input) => buildTrackingUrls(input));
		this.timeZone = options.timeZone ?? config.timezone;
		this.nowProvider = options.nowProvider ?? (() => new Date());
	}

	public async getPlaylist(auth: AuthContext, query: { screenCode?: string | null }): Promise<DeliveryResult> {
		const target = await this.resolveTarget(auth, query);
		if (!target.ok) return target;

		const { screenId, venueId } = target;
		const playlistData = await this.readPlaylist(screenId, venueId);
		const defaultRefresh = config.cache.playlistDefaultRefreshSeconds;
		if (!playlistData || playlistData.playlist.length === 0) {
			return {
				ok: true,
				data: { screen_id: screenId, venue_id: venueId, orientation: playlistData?.orientation, refresh_seconds: defaultRefresh, total_duration_seconds: 0, slots_count: 0, playlist: [] },
			};
		}

		const { eligibleSlots, nearCap } = await this.filterByCaps(playlistData.playlist);
		const baseRefresh = playlistData.refresh_seconds && playlistData.refresh_seconds > 0 ? playlistData.refresh_seconds : defaultRefresh;
		const refreshSeconds = nearCap ? Math.min(baseRefresh, NEAR_CAP_REFRESH_SECONDS) : baseRefresh;
		const ttlSeconds = refreshSeconds + config.cache.tokenGraceSeconds;

		const delivered: DeliveredPlaylistSlot[] = eligibleSlots.map((slot) => ({
			line_item_id: slot.line_item_id,
			line_item_name: slot.line_item_name,
			campaign_id: slot.campaign_id,
			creative_id: slot.creative_id,
			type: slot.type,
			media_url: slot.media_url,
			duration: slot.duration,
			tracking: this.buildTracking({ venue_id: venueId, screen_id: screenId, line_item_id: slot.line_item_id, creative_id: slot.creative_id, duration: slot.duration, ttlSeconds }),
		}));

		const totalDuration = delivered.reduce((sum, s) => sum + s.duration, 0);
		return {
			ok: true,
			data: {
				screen_id: screenId,
				venue_id: venueId,
				orientation: playlistData.orientation,
				refresh_seconds: refreshSeconds,
				total_duration_seconds: totalDuration,
				slots_count: delivered.length,
				playlist: delivered,
			},
		};
	}

	private async resolveTarget(auth: AuthContext, query: { screenCode?: string | null }): Promise<{ ok: true; screenId?: number; venueId: number } | { ok: false; code: number; message: string }> {
		if (auth.type === 'screen') {
			return { ok: true, screenId: auth.screen.screen_id, venueId: auth.screen.venue_id };
		}

		if (query.screenCode && query.screenCode.trim().length > 0) {
			const normalizedCode = query.screenCode.trim().toUpperCase();
			const cacheKey = RedisKeyHelper.screenAuth(normalizedCode);
			let screen = await readCacheJson<ScreenAuthRecord>(this.store, cacheKey);
			if (!screen && this.fallback.resolveScreen) {
				screen = await this.fallback.resolveScreen(normalizedCode);
				if (screen) await writeCacheJson(this.store, cacheKey, config.cache.authTtlSeconds, screen);
			}
			if (!screen || screen.status !== 'active') {
				return { ok: false, code: 404, message: 'Screen not found or inactive' };
			}
			// Prevent a Vendor from accessing another Vendor's screen
			if (screen.vendor_id !== auth.vendor.vendor_id) {
				return { ok: false, code: 403, message: 'Forbidden: screen does not belong to vendor' };
			}
			return { ok: true, screenId: screen.screen_id, venueId: screen.venue_id };
		}

		return { ok: false, code: 400, message: 'Missing required screen_code parameter' };
	}

	private async readPlaylist(screenId: number | undefined, venueId: number): Promise<CachedPlaylist | null> {
		if (screenId) {
			const byScreen = await readCacheJson<CachedPlaylist>(this.store, RedisKeyHelper.playlistScreen(screenId));
			if (byScreen) return byScreen;
		}
		const byVenue = await readCacheJson<CachedPlaylist>(this.store, RedisKeyHelper.playlist(venueId));
		if (byVenue) return byVenue;

		if (!this.fallback.fetchPlaylist) return null;
		const fresh = await this.fallback.fetchPlaylist({ screenId, venueId });
		if (fresh) {
			const cacheKey = screenId ? RedisKeyHelper.playlistScreen(screenId) : RedisKeyHelper.playlist(venueId);
			await writeCacheJson(this.store, cacheKey, config.cache.playlistTtlSeconds, fresh);
		}
		return fresh;
	}

	private async filterByCaps(slots: CachedPlaylistSlot[]): Promise<{ eligibleSlots: CachedPlaylistSlot[]; nearCap: boolean }> {
		const dailyIds = [...new Set(slots.filter((s) => (s.daily_impression_cap ?? 0) > 0).map((s) => s.line_item_id))];
		const lifetimeIds = [...new Set(slots.filter((s) => (s.target_impressions ?? 0) > 0).map((s) => s.line_item_id))];
		if ((dailyIds.length === 0 && lifetimeIds.length === 0) || !this.store.mget) return { eligibleSlots: slots, nearCap: false };

		const today = formatBusinessDate(this.nowProvider(), this.timeZone);
		const keys = [...dailyIds.map((id) => RedisKeyHelper.capDaily(today, id)), ...lifetimeIds.map((id) => RedisKeyHelper.capLifetime(id))];
		const values = await this.store.mget(keys);

		const dailyDelivered = new Map<number, number>();
		dailyIds.forEach((id, idx) => {
			const count = Number(values[idx] ?? 0);
			dailyDelivered.set(id, Number.isFinite(count) ? count : 0);
		});

		const lifetimeDelivered = new Map<number, number>();
		lifetimeIds.forEach((id, idx) => {
			const count = Number(values[dailyIds.length + idx] ?? 0);
			lifetimeDelivered.set(id, Number.isFinite(count) ? count : 0);
		});

		let nearCap = false;
		const eligibleSlots = slots.filter((slot) => {
			const dailyCap = slot.daily_impression_cap ?? 0;
			if (dailyCap > 0) {
				const count = dailyDelivered.get(slot.line_item_id) ?? 0;
				if (count >= dailyCap) return false;
				if (count >= dailyCap * NEAR_CAP_RATIO) nearCap = true;
			}
			const lifetimeCap = slot.target_impressions ?? 0;
			if (lifetimeCap > 0) {
				const count = lifetimeDelivered.get(slot.line_item_id) ?? 0;
				if (count >= lifetimeCap) return false;
				if (count >= lifetimeCap * NEAR_CAP_RATIO) nearCap = true;
			}
			return true;
		});

		return { eligibleSlots, nearCap };
	}
}

export const defaultDeliveryService = new DeliveryService();
