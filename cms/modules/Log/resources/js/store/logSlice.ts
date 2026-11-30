import { createSlice } from '@reduxjs/toolkit';
import type { TrackingLogItem, TrackingLogPagination } from '../types/log';
import { fetchTrackingLogs } from './logThunk';

export interface LogState {
	items: TrackingLogItem[];
	pagination: TrackingLogPagination;
	loading: boolean;
	error: string | null;
}

const initialState: LogState = {
	items: [],
	pagination: { total: 0, current_page: 1, per_page: 25, last_page: 1 },
	loading: false,
	error: null,
};

export const logSlice = createSlice({
	name: 'log',
	initialState,
	reducers: {},
	extraReducers: (builder) => {
		builder
			.addCase(fetchTrackingLogs.pending, (state) => {
				state.loading = true;
				state.error = null;
			})
			.addCase(fetchTrackingLogs.fulfilled, (state, action) => {
				state.loading = false;
				state.items = action.payload.data || [];
				if (action.payload.pagination) {
					state.pagination = action.payload.pagination;
				}
			})
			.addCase(fetchTrackingLogs.rejected, (state, action) => {
				state.loading = false;
				state.error = action.payload || 'Failed to load tracking logs.';
			});
	},
});

export default logSlice.reducer;
