import { createAsyncThunk } from '@reduxjs/toolkit';
import { extractErrorMessage } from '@core/utils/error';
import { logApi } from '../Action/logApi';
import type { TrackingLogFilters, TrackingLogListResponse } from '../types/log';

export const fetchTrackingLogs = createAsyncThunk<TrackingLogListResponse, TrackingLogFilters, { rejectValue: string }>('log/fetchTrackingLogs', async (filters, { rejectWithValue }) => {
	try {
		return await logApi.getTrackingLogs(filters);
	} catch (err: unknown) {
		return rejectWithValue(extractErrorMessage(err, 'Failed to load tracking logs.'));
	}
});
