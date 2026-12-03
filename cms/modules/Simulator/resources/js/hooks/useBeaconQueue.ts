import { useCallback, useEffect, useRef } from 'react';
import { useAppDispatch } from '@core/store/hooks';
import { simulatorApi } from '../Action/simulatorApi';
import { appendBeaconLog } from '../store/simulatorSlice';
import { makeBeaconLog } from '../utils/beaconLog';

export interface QueuedBeacon {
	url: string;
	event: 'IMP' | 'COMPLETE' | 'VAST_IMP' | 'VAST_COMPLETE';
	lineItemId?: number;
	lineItemName?: string;
}

export const useBeaconQueue = (isOffline: boolean, screenCode?: string) => {
	const dispatch = useAppDispatch();
	const offlineQueueRef = useRef<QueuedBeacon[]>([]);

	const sendBeacon = useCallback(
		async (item: QueuedBeacon) => {
			if (isOffline || !navigator.onLine) {
				offlineQueueRef.current.push(item);
				dispatch(appendBeaconLog(makeBeaconLog({ screenCode, event: item.event, lineItemId: item.lineItemId, lineItemName: item.lineItemName, url: item.url, statusCode: 'OFFLINE', latencyMs: 0, detail: 'Queued for online replay' })));
				return;
			}
			const { statusCode, latencyMs } = await simulatorApi.fireBeacon(item.url);
			dispatch(appendBeaconLog(makeBeaconLog({ screenCode, event: item.event, lineItemId: item.lineItemId, lineItemName: item.lineItemName, url: item.url, statusCode, latencyMs })));
		},
		[dispatch, isOffline, screenCode],
	);

	useEffect(() => {
		const replayOfflineQueue = async () => {
			if (isOffline || offlineQueueRef.current.length === 0) return;
			const pending = [...offlineQueueRef.current];
			offlineQueueRef.current = [];
			for (const entry of pending) {
				await sendBeacon(entry);
			}
		};
		replayOfflineQueue();
		window.addEventListener('online', replayOfflineQueue);
		return () => window.removeEventListener('online', replayOfflineQueue);
	}, [isOffline, sendBeacon]);

	return { sendBeacon, offlineQueuedCount: offlineQueueRef.current.length };
};
