import type { BeaconLogEntry } from '../types/simulator';

export const makeBeaconLog = (partial: Omit<BeaconLogEntry, 'id' | 'timestamp'>): BeaconLogEntry => ({
	id: `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
	timestamp: new Date().toLocaleTimeString('en-GB', { hour12: false }),
	...partial,
});
