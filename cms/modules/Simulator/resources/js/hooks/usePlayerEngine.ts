import { useCallback, useEffect, useRef, useState } from 'react';
import { useAppDispatch } from '@core/store/hooks';
import { selectBestVastMedia, simulatorApi } from '../Action/simulatorApi';
import { appendBeaconLog } from '../store/simulatorSlice';
import type { GlobalPlaybackCommand, ParsedVastResult, SimulatorPlaylistData, SimulatorScreenItem, SimulatorSlot } from '../types/simulator';
import { makeBeaconLog } from '../utils/beaconLog';
import { useBeaconQueue } from './useBeaconQueue';
import { useScreenHeartbeat } from './useScreenHeartbeat';

const VIDEO_HARD_CUT_GRACE_SECONDS = 2;

export const usePlayerEngine = (playlistData: SimulatorPlaylistData | null, onAutoRefresh: () => void, selectedScreen: SimulatorScreenItem | null = null, globalCommand: GlobalPlaybackCommand | null = null) => {
	const dispatch = useAppDispatch();
	const [activePlaylist, setActivePlaylist] = useState<SimulatorPlaylistData | null>(playlistData);
	const [controls, setControls] = useState({ isPlaying: false, isMuted: true, isOffline: false });
	const [cursor, setCursor] = useState({ slotCursor: 0, playCycle: 0 });
	const [timers, setTimers] = useState({ remainingSeconds: 0, refreshCountdown: 0 });
	const [resolvedVast, setResolvedVast] = useState<ParsedVastResult | null>(null);
	const screenCode = selectedScreen?.code || undefined;

	const { sendBeacon, offlineQueuedCount } = useBeaconQueue(controls.isOffline, screenCode);
	useScreenHeartbeat(selectedScreen, controls.isOffline);

	const activePlaylistRef = useRef<SimulatorPlaylistData | null>(activePlaylist);
	const isPlayingRef = useRef(controls.isPlaying);
	const onAutoRefreshRef = useRef(onAutoRefresh);
	const remainingRef = useRef(0);
	const refreshRef = useRef(0);
	const pendingPlaylistRef = useRef<SimulatorPlaylistData | null>(null);
	const impressionSentRef = useRef(false);
	const completeSentRef = useRef(false);

	activePlaylistRef.current = activePlaylist;
	isPlayingRef.current = controls.isPlaying;
	onAutoRefreshRef.current = onAutoRefresh;

	const slots = activePlaylist?.playlist || [];
	const activeIndex = slots.length > 0 ? cursor.slotCursor % slots.length : 0;
	const activeSlot: SimulatorSlot | null = slots.length > 0 ? slots[activeIndex] : null;

	// Deferred Playlist Refresh: swap immediately on screen switch / idle / empty, otherwise defer until active slot ends
	useEffect(() => {
		const nextRefresh = playlistData?.refresh_seconds || 120;
		refreshRef.current = playlistData ? nextRefresh : 0;
		setTimers((t) => ({ ...t, refreshCountdown: refreshRef.current }));

		const current = activePlaylistRef.current;
		const isSameScreen = Boolean(playlistData?.screen.code && current?.screen.code === playlistData.screen.code);
		const canDefer = Boolean(isSameScreen && (isPlayingRef.current || impressionSentRef.current) && current && current.playlist.length > 0 && playlistData && playlistData.playlist.length > 0);

		if (canDefer) {
			pendingPlaylistRef.current = playlistData;
			return;
		}

		pendingPlaylistRef.current = null;
		impressionSentRef.current = false;
		completeSentRef.current = false;
		setActivePlaylist(playlistData);
		setCursor((c) => ({ slotCursor: 0, playCycle: c.playCycle + 1 }));
		if (!playlistData || playlistData.playlist.length === 0) {
			setControls((c) => ({ ...c, isPlaying: false }));
			remainingRef.current = 0;
			setTimers((t) => ({ ...t, remainingSeconds: 0 }));
		}
	}, [playlistData]);

	const nextSlot = useCallback(() => {
		impressionSentRef.current = false;
		completeSentRef.current = false;
		setResolvedVast(null);

		if (pendingPlaylistRef.current) {
			const nextPlaylist = pendingPlaylistRef.current;
			pendingPlaylistRef.current = null;
			setActivePlaylist(nextPlaylist);
			setCursor((c) => ({ slotCursor: 0, playCycle: c.playCycle + 1 }));
			return;
		}

		if (slots.length === 0) return;
		setCursor((c) => ({ slotCursor: (c.slotCursor + 1) % slots.length, playCycle: c.playCycle + 1 }));
	}, [slots.length]);

	const fireImpression = useCallback(() => {
		if (!activeSlot || impressionSentRef.current) return;
		impressionSentRef.current = true;
		if (activeSlot.tracking?.impression_url) {
			sendBeacon({ url: activeSlot.tracking.impression_url, event: 'IMP', lineItemId: activeSlot.line_item_id, lineItemName: activeSlot.line_item_name });
		}
		resolvedVast?.impressions?.forEach((url) => sendBeacon({ url, event: 'VAST_IMP', lineItemId: activeSlot.line_item_id, lineItemName: activeSlot.line_item_name }));
	}, [activeSlot, resolvedVast, sendBeacon]);

	const fireCompleteAndAdvance = useCallback(() => {
		if (!activeSlot) return;
		if (impressionSentRef.current && !completeSentRef.current) {
			completeSentRef.current = true;
			if (activeSlot.tracking?.complete_url) {
				sendBeacon({ url: activeSlot.tracking.complete_url, event: 'COMPLETE', lineItemId: activeSlot.line_item_id, lineItemName: activeSlot.line_item_name });
			}
			resolvedVast?.tracking_events?.complete?.forEach((url) => sendBeacon({ url, event: 'VAST_COMPLETE', lineItemId: activeSlot.line_item_id, lineItemName: activeSlot.line_item_name }));
		}
		nextSlot();
	}, [activeSlot, resolvedVast, sendBeacon, nextSlot]);

	const handleMediaError = useCallback(
		(reason: string) => {
			if (activeSlot) {
				dispatch(appendBeaconLog(makeBeaconLog({ screenCode, event: 'SKIP', lineItemId: activeSlot.line_item_id, lineItemName: activeSlot.line_item_name, statusCode: 'ERR', latencyMs: 0, detail: reason })));
			}
			nextSlot();
		},
		[activeSlot, dispatch, nextSlot, screenCode],
	);

	// Respond to global Play All / Pause All broadcast commands
	useEffect(() => {
		if (!globalCommand) return;
		if (globalCommand.type === 'play' && (activePlaylistRef.current?.playlist.length || 0) > 0) {
			setControls((c) => ({ ...c, isPlaying: true }));
		} else if (globalCommand.type === 'pause') {
			setControls((c) => ({ ...c, isPlaying: false }));
		}
	}, [globalCommand]);

	const fireCompleteRef = useRef(fireCompleteAndAdvance);
	const handleErrorRef = useRef(handleMediaError);
	const resolvedVastRef = useRef<ParsedVastResult | null>(resolvedVast);
	const initSlotKeyRef = useRef<string | null>(null);
	fireCompleteRef.current = fireCompleteAndAdvance;
	handleErrorRef.current = handleMediaError;
	resolvedVastRef.current = resolvedVast;

	// Initialize slot duration & resolve VAST once per slot cycle (never reset on pause/resume)
	useEffect(() => {
		if (!controls.isPlaying || !activeSlot) return;
		const slotKey = `${cursor.playCycle}-${activeSlot.line_item_id}-${activeSlot.creative_id ?? activeIndex}`;
		if (initSlotKeyRef.current === slotKey) return;
		initSlotKeyRef.current = slotKey;

		const initialDuration = activeSlot.duration || 15;
		remainingRef.current = initialDuration;
		setTimers((t) => ({ ...t, remainingSeconds: initialDuration }));
		setResolvedVast(null);

		if (activeSlot.type !== 'vast') return;
		let cancelled = false;

		simulatorApi
			.parseVast(activeSlot.media_url)
			.then((parsed) => {
				if (cancelled) return;
				const mediaFiles = parsed.media_files || [];
				const screenW = selectedScreen?.resolution_width || 1920;
				const screenH = selectedScreen?.resolution_height || 1080;
				const bestMedia = selectBestVastMedia(mediaFiles, screenW, screenH);
				const resolvedUrl = mediaFiles.length > 0 ? bestMedia?.url : parsed.primary_media_url;
				if (!resolvedUrl) {
					handleErrorRef.current(mediaFiles.length > 0 ? `VAST MediaFile orientation mismatch for ${screenW}×${screenH} screen` : 'Empty VAST XML (no playable MediaFile)');
					return;
				}
				setResolvedVast({ ...parsed, primary_media_url: resolvedUrl });
				if (parsed.duration_seconds && parsed.duration_seconds > 0) {
					remainingRef.current = parsed.duration_seconds;
					setTimers((t) => ({ ...t, remainingSeconds: parsed.duration_seconds! }));
				}
			})
			.catch(() => {
				if (!cancelled) handleErrorRef.current('Failed to fetch or parse VAST XML');
			});

		return () => {
			cancelled = true;
		};
	}, [controls.isPlaying, cursor.playCycle, activeIndex, activeSlot, selectedScreen]);

	useEffect(() => {
		if (!controls.isPlaying || !activeSlot) return;
		const isTimedMedia = activeSlot.type === 'image' || activeSlot.type === 'html5';
		const timer = window.setInterval(() => {
			if (document.hidden) return;
			if (activeSlot.type === 'vast' && !resolvedVastRef.current) return;
			remainingRef.current -= 1;
			if (isTimedMedia && remainingRef.current <= 0) {
				setTimers((t) => ({ ...t, remainingSeconds: 0 }));
				fireCompleteRef.current();
				return;
			}
			if (!isTimedMedia && remainingRef.current <= -VIDEO_HARD_CUT_GRACE_SECONDS) {
				setTimers((t) => ({ ...t, remainingSeconds: 0 }));
				handleErrorRef.current('Video stalled past slot duration');
				return;
			}
			setTimers((t) => ({ ...t, remainingSeconds: Math.max(0, remainingRef.current) }));
		}, 1000);

		return () => window.clearInterval(timer);
	}, [controls.isPlaying, cursor.playCycle, activeSlot]);

	useEffect(() => {
		if (!selectedScreen || selectedScreen.sync_status !== 'synced' || controls.isOffline || !playlistData) return;
		const resetSeconds = playlistData.refresh_seconds || 120;
		const timer = window.setInterval(() => {
			if (document.hidden) return;
			if (refreshRef.current <= 1) {
				refreshRef.current = resetSeconds;
				setTimers((t) => ({ ...t, refreshCountdown: resetSeconds }));
				onAutoRefreshRef.current();
				return;
			}
			refreshRef.current -= 1;
			setTimers((t) => ({ ...t, refreshCountdown: refreshRef.current }));
		}, 1000);

		return () => window.clearInterval(timer);
	}, [selectedScreen, controls.isOffline, playlistData]);

	const jumpToSlot = useCallback((idx: number) => {
		impressionSentRef.current = false;
		completeSentRef.current = false;
		setResolvedVast(null);
		setCursor((c) => ({ slotCursor: idx, playCycle: c.playCycle + 1 }));
	}, []);

	const togglePlay = useCallback(() => setControls((c) => ({ ...c, isPlaying: !c.isPlaying })), []);
	const toggleMute = useCallback(() => setControls((c) => ({ ...c, isMuted: !c.isMuted })), []);
	const toggleOffline = useCallback(() => setControls((c) => ({ ...c, isOffline: !c.isOffline })), []);

	return {
		...controls,
		activeIndex,
		playCycle: cursor.playCycle,
		activeSlot,
		resolvedVast,
		remainingSeconds: Math.max(0, timers.remainingSeconds),
		refreshCountdown: timers.refreshCountdown,
		offlineQueuedCount,
		togglePlay,
		toggleMute,
		toggleOffline,
		fireImpression,
		fireCompleteAndAdvance,
		handleMediaError,
		nextSlot,
		jumpToSlot,
	};
};

export type PlayerEngine = ReturnType<typeof usePlayerEngine>;
