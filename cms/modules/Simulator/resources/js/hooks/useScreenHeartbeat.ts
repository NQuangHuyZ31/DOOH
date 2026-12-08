import { useEffect } from 'react';
import { useAppDispatch } from '@core/store/hooks';
import { simulatorApi } from '../Action/simulatorApi';
import { appendBeaconLog } from '../store/simulatorSlice';
import type { SimulatorScreenItem } from '../types/simulator';
import { makeBeaconLog } from '../utils/beaconLog';

const HEARTBEAT_INTERVAL_MS = 60000;

export const useScreenHeartbeat = (selectedScreen: SimulatorScreenItem | null, isOffline: boolean) => {
	const dispatch = useAppDispatch();

	useEffect(() => {
		if (!selectedScreen || selectedScreen.sync_status !== 'synced' || !selectedScreen.code || isOffline) return;
		let cancelled = false;
		const pingHeartbeat = async () => {
			const { statusCode, latencyMs } = await simulatorApi.sendHeartbeat(selectedScreen);
			if (!cancelled) {
				dispatch(appendBeaconLog(makeBeaconLog({ screenCode: selectedScreen.code || undefined, event: 'HEARTBEAT', statusCode, latencyMs, detail: `${selectedScreen.code} → online` })));
			}
		};
		pingHeartbeat();
		const timer = window.setInterval(pingHeartbeat, HEARTBEAT_INTERVAL_MS);
		return () => {
			cancelled = true;
			window.clearInterval(timer);
		};
	}, [selectedScreen, isOffline, dispatch]);
};
