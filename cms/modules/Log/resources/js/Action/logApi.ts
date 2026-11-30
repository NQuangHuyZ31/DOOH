import { http } from '@core/Action/api';
import type { TrackingLogFilters, TrackingLogListResponse } from '../types/log';

export const logApi = {
	getTrackingLogs: async (params: TrackingLogFilters): Promise<TrackingLogListResponse> => {
		const res = await http.get<TrackingLogListResponse>('/log/tracking', { params });
		return res.data;
	},

	exportCsv: async (params: TrackingLogFilters): Promise<Blob> => {
		const res = await http.get<Blob>('/log/export', { params, responseType: 'blob' });
		return res.data;
	},
};
