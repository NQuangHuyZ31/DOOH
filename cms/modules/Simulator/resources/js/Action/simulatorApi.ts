import { http } from '@core/Action/api';
import type { PaginatedResponse } from '@core/types/api';
import { calcOrientation } from '@core/utils/mediaExtractor';
import type { BatchSyncFailedItem, BatchSyncResult, CreateLocalScreenPayload, ParsedVastResult, SimulatorPlaylistData, SimulatorScreenItem, SimulatorScreenMeta, VastMediaFile } from '../types/simulator';

interface ApiEnvelope<T> {
	status: string;
	message: string;
	data: T;
}

interface NodeBatchResponse {
	total: number;
	created_count: number;
	failed_count: number;
	created: Array<{ index: number; code: string; secret_key: string }>;
	failed: BatchSyncFailedItem[];
}

const buildPartnerPayload = (s: SimulatorScreenItem): Record<string, unknown> => ({
	name: s.name,
	location_name: s.location_name,
	city: s.city,
	...(s.sub_location ? { sub_location: s.sub_location } : {}),
	screen_type: s.screen_type,
	resolution_width: s.resolution_width,
	resolution_height: s.resolution_height,
	has_audio: s.has_audio,
	loop_duration_seconds: s.loop_duration_seconds,
	default_slot_seconds: s.default_slot_seconds,
	...(s.opening_time ? { opening_time: s.opening_time } : {}),
	...(s.closing_time ? { closing_time: s.closing_time } : {}),
	is_24_7: Boolean(s.is_24_7),
	...(s.hardware_device_uid ? { hardware_device_uid: s.hardware_device_uid } : {}),
});

// Player-side IAB VAST media selection: orientation -> MIME -> aspect ratio -> closest resolution -> bitrate
export const selectBestVastMedia = (mediaFiles: VastMediaFile[], screenWidth: number, screenHeight: number): VastMediaFile | null => {
	if (mediaFiles.length === 0) return null;
	const screenOrientation = calcOrientation(screenWidth, screenHeight);
	const matched = mediaFiles.filter((m) => m.width > 0 && m.height > 0 && calcOrientation(m.width, m.height) === screenOrientation);
	if (matched.length === 0) return null;

	const mp4Files = matched.filter((m) => m.type.toLowerCase().includes('mp4'));
	const candidates = mp4Files.length > 0 ? mp4Files : matched.filter((m) => m.type.toLowerCase().startsWith('video/'));
	const pool = candidates.length > 0 ? candidates : matched;
	const targetRatio = screenWidth / Math.max(1, screenHeight);
	const targetPixels = screenWidth * screenHeight;

	return [...pool].sort((a, b) => {
		const ratioDiffA = Math.abs(a.width / Math.max(1, a.height) - targetRatio);
		const ratioDiffB = Math.abs(b.width / Math.max(1, b.height) - targetRatio);
		if (Math.abs(ratioDiffA - ratioDiffB) > 0.05) return ratioDiffA - ratioDiffB;

		const resDiffA = Math.abs(a.width * a.height - targetPixels);
		const resDiffB = Math.abs(b.width * b.height - targetPixels);
		if (resDiffA !== resDiffB) return resDiffA - resDiffB;

		return (b.bitrate || 0) - (a.bitrate || 0);
	})[0];
};

export const toScreenMeta = (s: SimulatorScreenItem): SimulatorScreenMeta => ({
	id: s.id,
	code: s.code || '',
	name: s.name,
	secret_key: s.secret_key || undefined,
	resolution_width: s.resolution_width,
	resolution_height: s.resolution_height,
	orientation: s.orientation,
	aspect_ratio: s.aspect_ratio || '16:9',
	has_audio: s.has_audio,
	loop_duration_seconds: s.loop_duration_seconds,
	default_slot_seconds: s.default_slot_seconds,
	status: 'active',
});

const NODE_FETCH_TIMEOUT_MS = 10000;

const fetchWithTimeout = (url: string, init: RequestInit, timeoutMs = NODE_FETCH_TIMEOUT_MS): Promise<Response> => {
	const controller = new AbortController();
	const timer = window.setTimeout(() => controller.abort(), timeoutMs);
	return fetch(url, { ...init, signal: controller.signal }).finally(() => window.clearTimeout(timer));
};

export const simulatorApi = {
	listScreens: async (params?: { page?: number; per_page?: number; search?: string }): Promise<PaginatedResponse<SimulatorScreenItem>> => {
		const res = await http.get<PaginatedResponse<SimulatorScreenItem>>('/simulator/screen', { params: { per_page: 10, ...params } });
		return res.data;
	},

	createLocalScreen: async (payload: CreateLocalScreenPayload): Promise<SimulatorScreenItem> => {
		const res = await http.post<ApiEnvelope<SimulatorScreenItem>>('/simulator/screen', payload);
		return res.data.data;
	},

	// Direct Partner S2S call to Node Venue API (avoids single-threaded PHP server deadlock)
	syncScreenToCms: async (screen: SimulatorScreenItem, partnerApiKey: string): Promise<SimulatorScreenItem> => {
		const nodeUrl = `${screen.node_api_url.replace(/\/+$/, '')}/venue/screens`;
		const nodeRes = await fetchWithTimeout(nodeUrl, {
			method: 'POST',
			headers: { Accept: 'application/json', 'Content-Type': 'application/json', 'X-DOOH-API-KEY': partnerApiKey },
			body: JSON.stringify(buildPartnerPayload(screen)),
		});
		const nodeJson = (await nodeRes.json()) as ApiEnvelope<{ code: string; secret_key: string }>;
		if (!nodeRes.ok || nodeJson.status !== 'success' || !nodeJson.data?.code) {
			throw new Error(nodeJson.message || `Node Venue API error (HTTP ${nodeRes.status})`);
		}

		const saved = await http.post<ApiEnvelope<SimulatorScreenItem>>(`/simulator/screen/${screen.id}/sync`, {
			code: nodeJson.data.code,
			secret_key: nodeJson.data.secret_key,
		});
		return saved.data.data;
	},

	batchSyncScreensToCms: async (screens: SimulatorScreenItem[], partnerApiKey: string): Promise<BatchSyncResult> => {
		if (screens.length === 0) {
			return { total: 0, synced_count: 0, failed_count: 0, synced: [], failed: [] };
		}
		const nodeUrl = `${screens[0].node_api_url.replace(/\/+$/, '')}/venue/screens/batch`;
		const nodeRes = await fetchWithTimeout(nodeUrl, {
			method: 'POST',
			headers: { Accept: 'application/json', 'Content-Type': 'application/json', 'X-DOOH-API-KEY': partnerApiKey },
			body: JSON.stringify({ screens: screens.map(buildPartnerPayload) }),
		}, 20000);
		const nodeJson = (await nodeRes.json()) as ApiEnvelope<NodeBatchResponse>;
		if (!nodeRes.ok || nodeJson.status !== 'success' || !nodeJson.data) {
			throw new Error(nodeJson.message || `Node Venue Batch API error (HTTP ${nodeRes.status})`);
		}

		const itemsToSave = (nodeJson.data.created || [])
			.map((entry) => {
				const target = screens[entry.index];
				return target && entry.code ? { id: target.id, code: entry.code, secret_key: entry.secret_key } : null;
			})
			.filter((x): x is { id: number; code: string; secret_key: string } => x !== null);

		const synced = itemsToSave.length > 0 ? (await http.post<ApiEnvelope<SimulatorScreenItem[]>>('/simulator/screen/batch-sync', { items: itemsToSave })).data.data : [];

		return {
			total: nodeJson.data.total,
			synced_count: synced.length,
			failed_count: nodeJson.data.failed_count,
			synced,
			failed: nodeJson.data.failed || [],
		};
	},

	deleteLocalScreen: async (id: number): Promise<void> => {
		await http.delete(`/simulator/screen/${id}`);
	},

	// Direct Edge Player call to Node Delivery API using synced X-DOOH-SCREEN-KEY
	fetchNodePlaylist: async (screen: SimulatorScreenItem): Promise<{ data: SimulatorPlaylistData; statusCode: number; latencyMs: number }> => {
		const code = screen.code || '';
		const url = `${screen.node_api_url.replace(/\/+$/, '')}/delivery/playlist?screen_code=${encodeURIComponent(code)}`;
		const started = performance.now();
		const res = await fetchWithTimeout(url, {
			method: 'GET',
			headers: { Accept: 'application/json', 'X-DOOH-SCREEN-KEY': screen.secret_key || '' },
		});
		const latencyMs = Math.round(performance.now() - started);
		const json = (await res.json()) as ApiEnvelope<Omit<SimulatorPlaylistData, 'source' | 'screen'>>;
		if (!res.ok || json.status !== 'success') {
			throw new Error(json.message || `Node Delivery API error (HTTP ${res.status})`);
		}

		return {
			statusCode: res.status,
			latencyMs,
			data: { ...json.data, source: 'node_api', screen: toScreenMeta(screen) },
		};
	},

	parseVast: async (url: string): Promise<ParsedVastResult> => {
		const res = await http.post<ApiEnvelope<ParsedVastResult>>('/simulator/parse-vast', { url });
		return res.data.data;
	},

	fireBeacon: async (url: string): Promise<{ statusCode: number | 'ERR'; latencyMs: number }> => {
		const started = performance.now();
		try {
			const res = await fetchWithTimeout(url, { method: 'GET', keepalive: true }, 5000);
			return { statusCode: res.status, latencyMs: Math.round(performance.now() - started) };
		} catch {
			return { statusCode: 'ERR', latencyMs: Math.round(performance.now() - started) };
		}
	},

	sendHeartbeat: async (screen: SimulatorScreenItem): Promise<{ statusCode: number | 'ERR'; latencyMs: number }> => {
		const code = encodeURIComponent(screen.code || '');
		const url = `${screen.node_api_url.replace(/\/+$/, '')}/venue/screens/${code}/heartbeat`;
		const started = performance.now();
		try {
			const res = await fetchWithTimeout(url, {
				method: 'POST',
				headers: { Accept: 'application/json', 'Content-Type': 'application/json', 'X-DOOH-SCREEN-KEY': screen.secret_key || '' },
				body: JSON.stringify({ player_app_version: 'simulator-web-1.0.0', storage_free_mb: 4096 }),
			}, 5000);
			return { statusCode: res.status, latencyMs: Math.round(performance.now() - started) };
		} catch {
			return { statusCode: 'ERR', latencyMs: Math.round(performance.now() - started) };
		}
	},
};
