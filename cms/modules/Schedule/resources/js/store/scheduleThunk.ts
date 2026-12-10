import { createAsyncThunk } from '@reduxjs/toolkit';
import { extractErrorMessage } from '@core/utils/error';
import { scheduleApi } from '../Action/scheduleApi';
import type { ScheduleQueryParams, ScheduleResponseData } from '../types/schedule';

export const fetchSchedule = createAsyncThunk<ScheduleResponseData, ScheduleQueryParams, { rejectValue: string }>(
	'schedule/fetchSchedule',
	async (params, { rejectWithValue }) => {
		try {
			const res = await scheduleApi.getSchedule(params);
			return res.data.data;
		} catch (err: unknown) {
			return rejectWithValue(extractErrorMessage(err, 'Failed to fetch screen schedule.'));
		}
	},
);
