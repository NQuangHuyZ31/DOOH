import { useCallback, useEffect, useState } from 'react';
import { message } from 'antd';
import { useDebounce } from '@core/hooks/useDebounce';
import { useAppDispatch, useAppSelector } from '@core/store/hooks';
import { extractErrorMessage } from '@core/utils/error';
import { batchSyncSimulatorScreensToCms, createLocalSimulatorScreen, deleteLocalSimulatorScreen, fetchNodeDeliveryPlaylist, fetchSimulatorScreens, syncSimulatorScreenToCms } from '../store/simulatorThunk';
import { addActiveScreen, appendBeaconLog, clearActiveScreens, clearBeaconLogs, MAX_ACTIVE_SCREENS, removeActiveScreen, setFocusedScreen, setScreenPagination, setScreenSearch } from '../store/simulatorSlice';
import type { CreateLocalScreenPayload, GlobalPlaybackCommand, SimulatorScreenItem } from '../types/simulator';
import { makeBeaconLog } from '../utils/beaconLog';

export const useSimulatorActions = () => {
	const dispatch = useAppDispatch();
	const state = useAppSelector((s) => s.simulator);
	const [createModalOpen, setCreateModalOpen] = useState(false);
	const [syncTargets, setSyncTargets] = useState<SimulatorScreenItem[]>([]);
	const [globalCommand, setGlobalCommand] = useState<GlobalPlaybackCommand | null>(null);
	const debouncedSearch = useDebounce(state.screenSearch.trim(), 350);

	useEffect(() => {
		dispatch(fetchSimulatorScreens({ page: state.screenPagination.current, per_page: state.screenPagination.pageSize, ...(debouncedSearch ? { search: debouncedSearch } : {}) }));
	}, [dispatch, state.screenPagination.current, state.screenPagination.pageSize, debouncedSearch]);

	const syncedScreens = state.localScreens.filter((s) => s.sync_status === 'synced');
	const activeScreenIds = state.activeScreens.map((s) => s.id);
	const focusedScreen = state.activeScreens.find((s) => s.id === state.focusedScreenId) || state.activeScreens[0] || null;

	const handleFetchNodePlaylist = useCallback(
		async (target: SimulatorScreenItem) => {
			if (target.sync_status !== 'synced') return;
			try {
				const res = await dispatch(fetchNodeDeliveryPlaylist(target)).unwrap();
				dispatch(appendBeaconLog(makeBeaconLog({ screenCode: target.code || undefined, event: 'NODE_PLAYLIST', statusCode: res.statusCode, latencyMs: res.latencyMs, detail: `${res.data.slots_count} slot(s)` })));
			} catch (err: unknown) {
				const msg = extractErrorMessage(err, 'Node Delivery API request failed.');
				dispatch(appendBeaconLog(makeBeaconLog({ screenCode: target.code || undefined, event: 'NODE_PLAYLIST', statusCode: 'ERR', latencyMs: 0, detail: msg })));
				message.error(msg);
			}
		},
		[dispatch],
	);

	const handleAddScreen = useCallback(
		(screen: SimulatorScreenItem) => {
			const alreadyActive = state.activeScreens.some((s) => s.id === screen.id);
			if (!alreadyActive && state.activeScreens.length >= MAX_ACTIVE_SCREENS) {
				message.warning(`Maximum ${MAX_ACTIVE_SCREENS} simultaneous screens reached. Remove one before adding another.`);
				return;
			}
			dispatch(addActiveScreen(screen));
			if (!alreadyActive || !state.playlistsByScreenId[screen.id]) {
				handleFetchNodePlaylist(screen);
			}
		},
		[dispatch, handleFetchNodePlaylist, state.activeScreens, state.playlistsByScreenId],
	);

	const handleRemoveScreen = useCallback((screenId: number) => dispatch(removeActiveScreen(screenId)), [dispatch]);
	const handleFocusScreen = useCallback((screenId: number) => dispatch(setFocusedScreen(screenId)), [dispatch]);
	const handleClearWall = useCallback(() => dispatch(clearActiveScreens()), [dispatch]);
	const handleRefreshAll = useCallback(() => {
		state.activeScreens.forEach((screen) => handleFetchNodePlaylist(screen));
	}, [handleFetchNodePlaylist, state.activeScreens]);

	const triggerGlobalCommand = useCallback((type: 'play' | 'pause') => {
		setGlobalCommand((prev) => ({ type, seq: (prev?.seq || 0) + 1 }));
	}, []);

	const handleConfirmSync = async (partnerApiKey: string) => {
		if (syncTargets.length === 0) return;
		const started = performance.now();
		try {
			if (syncTargets.length === 1) {
				const synced = await dispatch(syncSimulatorScreenToCms({ screen: syncTargets[0], partnerApiKey })).unwrap();
				dispatch(appendBeaconLog(makeBeaconLog({ screenCode: synced.code || undefined, event: 'CMS_SYNC', statusCode: 201, latencyMs: Math.round(performance.now() - started), detail: `Registered ${synced.code}` })));
				message.success(`Synced "${synced.name}" as ${synced.code}.`);
				setSyncTargets([]);
				await handleFetchNodePlaylist(synced);
				return;
			}
			const res = await dispatch(batchSyncSimulatorScreensToCms({ screens: syncTargets, partnerApiKey })).unwrap();
			dispatch(appendBeaconLog(makeBeaconLog({ event: 'CMS_SYNC', statusCode: 200, latencyMs: Math.round(performance.now() - started), detail: `Batch ${res.synced_count}/${res.total} synced` })));
			if (res.failed_count > 0) message.warning(`Synced ${res.synced_count}/${res.total} screens (${res.failed_count} failed).`);
			else message.success(`Synced all ${res.synced_count} screens successfully.`);
			setSyncTargets([]);
		} catch (err: unknown) {
			message.error(extractErrorMessage(err, 'Failed to sync screens to CMS.'));
		}
	};

	const handleCreateLocalScreen = async (values: CreateLocalScreenPayload) => {
		try {
			const created = await dispatch(createLocalSimulatorScreen(values)).unwrap();
			message.success(`Local screen "${created.name}" added (Unsynced). Click "Sync to CMS" to register.`);
			setCreateModalOpen(false);
		} catch (err: unknown) {
			message.error(extractErrorMessage(err, 'Failed to create local screen.'));
		}
	};

	const handleDeleteScreen = async (id: number) => {
		try {
			await dispatch(deleteLocalSimulatorScreen(id)).unwrap();
			message.success('Simulator screen removed.');
		} catch (err: unknown) {
			message.error(extractErrorMessage(err, 'Failed to delete screen.'));
		}
	};

	return {
		...state,
		syncedScreens,
		activeScreenIds,
		focusedScreen,
		globalCommand,
		search: state.screenSearch,
		setSearch: (val: string) => dispatch(setScreenSearch(val)),
		handlePageChange: (current: number, pageSize: number) => dispatch(setScreenPagination({ current, pageSize })),
		createModalOpen,
		setCreateModalOpen,
		syncTargets,
		setSyncTargets,
		handleFetchNodePlaylist,
		handleAddScreen,
		handleRemoveScreen,
		handleFocusScreen,
		handleClearWall,
		handleRefreshAll,
		triggerGlobalCommand,
		handleConfirmSync,
		handleCreateLocalScreen,
		handleDeleteScreen,
		handleClearLogs: () => dispatch(clearBeaconLogs()),
	};
};
