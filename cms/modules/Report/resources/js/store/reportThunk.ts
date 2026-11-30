import { createAsyncThunk } from '@reduxjs/toolkit';
import { extractErrorMessage } from '@core/utils/error';
import { reportApi } from '../Action/reportApi';
import type { ReportBreakdownRow, ReportFilters, ReportOverviewData } from '../types/report';

export const fetchReportOverview = createAsyncThunk<ReportOverviewData, ReportFilters, { rejectValue: string }>(
	'report/fetchOverview',
	async (filters, { rejectWithValue }) => {
		try {
			return await reportApi.getOverview(filters);
		} catch (err: unknown) {
			return rejectWithValue(extractErrorMessage(err, 'Failed to load report overview.'));
		}
	},
);

export const fetchReportBreakdown = createAsyncThunk<ReportBreakdownRow[], ReportFilters, { rejectValue: string }>(
	'report/fetchBreakdown',
	async (filters, { rejectWithValue }) => {
		try {
			return await reportApi.getBreakdown(filters);
		} catch (err: unknown) {
			return rejectWithValue(extractErrorMessage(err, 'Failed to load report breakdown.'));
		}
	},
);
