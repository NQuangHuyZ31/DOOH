import { createSlice, type PayloadAction } from '@reduxjs/toolkit';
import type { BeaconLineItemStat, BeaconLogEntry, SimulatorPlaylistData, SimulatorScreenItem } from '../types/simulator';
import { batchSyncSimulatorScreensToCms, createLocalSimulatorScreen, deleteLocalSimulatorScreen, fetchNodeDeliveryPlaylist, fetchSimulatorScreens, syncSimulatorScreenToCms } from './simulatorThunk';

export const MAX_ACTIVE_SCREENS = 4;

export interface SimulatorState {
	localScreens: SimulatorScreenItem[];
	screenPagination: { current: number; pageSize: number; total: number };
	screenSearch: string;
	activeScreens: SimulatorScreenItem[];
	focusedScreenId: number | null;
	playlistsByScreenId: Record<number, SimulatorPlaylistData | null>;
	loadingPlaylistIds: number[];
	loadingScreens: boolean;
	submitting: boolean;
	syncingScreenId: number | null;
	batchSyncing: boolean;
	error: string | null;
	beaconLogs: BeaconLogEntry[];
	beaconStats: Record<number, BeaconLineItemStat>;
}

const initialState: SimulatorState = {
	localScreens: [],
	screenPagination: { current: 1, pageSize: 10, total: 0 },
	screenSearch: '',
	activeScreens: [],
	focusedScreenId: null,
	playlistsByScreenId: {},
	loadingPlaylistIds: [],
	loadingScreens: false,
	submitting: false,
	syncingScreenId: null,
	batchSyncing: false,
	error: null,
	beaconLogs: [],
	beaconStats: {},
};

export const simulatorSlice = createSlice({
	name: 'simulator',
	initialState,
	reducers: {
		setScreenPagination(state, action: PayloadAction<{ current: number; pageSize: number }>) {
			state.screenPagination.current = action.payload.current;
			state.screenPagination.pageSize = action.payload.pageSize;
		},
		setScreenSearch(state, action: PayloadAction<string>) {
			state.screenSearch = action.payload;
			state.screenPagination.current = 1;
		},
		addActiveScreen(state, action: PayloadAction<SimulatorScreenItem>) {
			const screen = action.payload;
			const exists = state.activeScreens.some((s) => s.id === screen.id);
			if (!exists && state.activeScreens.length < MAX_ACTIVE_SCREENS) {
				state.activeScreens.push(screen);
			}
			state.focusedScreenId = screen.id;
			state.error = null;
		},
		removeActiveScreen(state, action: PayloadAction<number>) {
			const id = action.payload;
			state.activeScreens = state.activeScreens.filter((s) => s.id !== id);
			delete state.playlistsByScreenId[id];
			state.loadingPlaylistIds = state.loadingPlaylistIds.filter((x) => x !== id);
			if (state.focusedScreenId === id) {
				state.focusedScreenId = state.activeScreens[0]?.id ?? null;
			}
		},
		setFocusedScreen(state, action: PayloadAction<number | null>) {
			state.focusedScreenId = action.payload;
		},
		clearActiveScreens(state) {
			state.activeScreens = [];
			state.playlistsByScreenId = {};
			state.loadingPlaylistIds = [];
			state.focusedScreenId = null;
		},
		appendBeaconLog(state, action: PayloadAction<BeaconLogEntry>) {
			const entry = action.payload;
			state.beaconLogs = [entry, ...state.beaconLogs].slice(0, 80);

			if ((entry.event === 'IMP' || entry.event === 'COMPLETE') && entry.lineItemId) {
				const existing = state.beaconStats[entry.lineItemId] || {
					lineItemId: entry.lineItemId,
					lineItemName: entry.lineItemName || `LineItem #${entry.lineItemId}`,
					imp: 0,
					complete: 0,
					failed: 0,
				};
				if (entry.statusCode === 204 || entry.statusCode === 200 || entry.statusCode === 'OK') {
					if (entry.event === 'IMP') existing.imp += 1;
					else existing.complete += 1;
				} else if (entry.statusCode === 'ERR' || (typeof entry.statusCode === 'number' && entry.statusCode >= 400)) {
					existing.failed += 1;
				}
				state.beaconStats[entry.lineItemId] = existing;
			}
		},
		clearBeaconLogs(state) {
			state.beaconLogs = [];
			state.beaconStats = {};
		},
	},
	extraReducers: (builder) => {
		builder
			.addCase(fetchSimulatorScreens.pending, (state) => {
				state.loadingScreens = true;
			})
			.addCase(fetchSimulatorScreens.fulfilled, (state, action) => {
				state.loadingScreens = false;
				state.localScreens = action.payload.data || [];
				if (action.payload.pagination) {
					state.screenPagination = {
						current: action.payload.pagination.current_page,
						pageSize: action.payload.pagination.per_page,
						total: action.payload.pagination.total,
					};
				}
			})
			.addCase(fetchSimulatorScreens.rejected, (state, action) => {
				state.loadingScreens = false;
				state.error = (action.payload as string) || 'Failed to load simulator screens.';
			})
			.addCase(createLocalSimulatorScreen.pending, (state) => {
				state.submitting = true;
				state.error = null;
			})
			.addCase(createLocalSimulatorScreen.fulfilled, (state, action) => {
				state.submitting = false;
				state.localScreens = [action.payload, ...state.localScreens];
				state.screenPagination.total += 1;
			})
			.addCase(createLocalSimulatorScreen.rejected, (state, action) => {
				state.submitting = false;
				state.error = (action.payload as string) || 'Failed to create local screen.';
			})
			.addCase(syncSimulatorScreenToCms.pending, (state, action) => {
				state.syncingScreenId = action.meta.arg.screen.id;
				state.error = null;
			})
			.addCase(syncSimulatorScreenToCms.fulfilled, (state, action) => {
				state.syncingScreenId = null;
				state.localScreens = state.localScreens.map((s) => (s.id === action.payload.id ? action.payload : s));
				const exists = state.activeScreens.some((s) => s.id === action.payload.id);
				if (exists) {
					state.activeScreens = state.activeScreens.map((s) => (s.id === action.payload.id ? action.payload : s));
				} else if (state.activeScreens.length < MAX_ACTIVE_SCREENS) {
					state.activeScreens.push(action.payload);
				}
				state.focusedScreenId = action.payload.id;
			})
			.addCase(syncSimulatorScreenToCms.rejected, (state, action) => {
				state.syncingScreenId = null;
				state.error = (action.payload as string) || 'Failed to sync screen to CMS.';
			})
			.addCase(batchSyncSimulatorScreensToCms.pending, (state) => {
				state.batchSyncing = true;
				state.error = null;
			})
			.addCase(batchSyncSimulatorScreensToCms.fulfilled, (state, action) => {
				state.batchSyncing = false;
				const updatedMap = new Map(action.payload.synced.map((s) => [s.id, s]));
				state.localScreens = state.localScreens.map((s) => updatedMap.get(s.id) || s);
			})
			.addCase(batchSyncSimulatorScreensToCms.rejected, (state, action) => {
				state.batchSyncing = false;
				state.error = (action.payload as string) || 'Failed to batch sync screens to CMS.';
			})
			.addCase(deleteLocalSimulatorScreen.fulfilled, (state, action) => {
				const id = action.payload;
				state.localScreens = state.localScreens.filter((s) => s.id !== id);
				state.screenPagination.total = Math.max(0, state.screenPagination.total - 1);
				state.activeScreens = state.activeScreens.filter((s) => s.id !== id);
				delete state.playlistsByScreenId[id];
				state.loadingPlaylistIds = state.loadingPlaylistIds.filter((x) => x !== id);
				if (state.focusedScreenId === id) {
					state.focusedScreenId = state.activeScreens[0]?.id ?? null;
				}
			})
			.addCase(fetchNodeDeliveryPlaylist.pending, (state, action) => {
				const id = action.meta.arg.id;
				if (!state.loadingPlaylistIds.includes(id)) state.loadingPlaylistIds.push(id);
				state.error = null;
			})
			.addCase(fetchNodeDeliveryPlaylist.fulfilled, (state, action) => {
				const id = action.meta.arg.id;
				state.loadingPlaylistIds = state.loadingPlaylistIds.filter((x) => x !== id);
				state.playlistsByScreenId[id] = action.payload.data;
				const currentFocusedSlots = state.focusedScreenId ? state.playlistsByScreenId[state.focusedScreenId]?.slots_count ?? 0 : 0;
				if ((action.payload.data.slots_count || 0) > 0 && currentFocusedSlots === 0) {
					state.focusedScreenId = id;
				}
			})
			.addCase(fetchNodeDeliveryPlaylist.rejected, (state, action) => {
				const id = action.meta.arg.id;
				state.loadingPlaylistIds = state.loadingPlaylistIds.filter((x) => x !== id);
				state.error = (action.payload as string) || 'Failed to fetch playlist from Node API.';
			});
	},
});

export const { setScreenPagination, setScreenSearch, addActiveScreen, removeActiveScreen, setFocusedScreen, clearActiveScreens, appendBeaconLog, clearBeaconLogs } = simulatorSlice.actions;
export default simulatorSlice.reducer;
