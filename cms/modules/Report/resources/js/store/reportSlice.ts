import { createSlice, type PayloadAction } from '@reduxjs/toolkit';
import type { DailyTrendPoint, HourlyTrendPoint, ReportBreakdownRow, ReportGroupBy, ReportSummary } from '../types/report';
import { fetchReportBreakdown, fetchReportOverview } from './reportThunk';

export interface ReportState {
	summary: ReportSummary | null;
	dailyTrend: DailyTrendPoint[];
	hourlyTrend: HourlyTrendPoint[];
	breakdown: ReportBreakdownRow[];
	groupBy: ReportGroupBy;
	loadingOverview: boolean;
	loadingBreakdown: boolean;
	error: string | null;
}

const initialState: ReportState = {
	summary: null,
	dailyTrend: [],
	hourlyTrend: [],
	breakdown: [],
	groupBy: 'line_item',
	loadingOverview: false,
	loadingBreakdown: false,
	error: null,
};

export const reportSlice = createSlice({
	name: 'report',
	initialState,
	reducers: {
		setReportGroupBy(state, action: PayloadAction<ReportGroupBy>) {
			state.groupBy = action.payload;
		},
	},
	extraReducers: (builder) => {
		builder
			.addCase(fetchReportOverview.pending, (state) => {
				state.loadingOverview = true;
				state.error = null;
			})
			.addCase(fetchReportOverview.fulfilled, (state, action) => {
				state.loadingOverview = false;
				state.summary = action.payload.summary;
				state.dailyTrend = action.payload.daily_trend || [];
				state.hourlyTrend = action.payload.hourly_trend || [];
			})
			.addCase(fetchReportOverview.rejected, (state, action) => {
				state.loadingOverview = false;
				state.error = action.payload || 'Failed to load report overview.';
			})
			.addCase(fetchReportBreakdown.pending, (state) => {
				state.loadingBreakdown = true;
				state.error = null;
			})
			.addCase(fetchReportBreakdown.fulfilled, (state, action) => {
				state.loadingBreakdown = false;
				state.breakdown = action.payload;
			})
			.addCase(fetchReportBreakdown.rejected, (state, action) => {
				state.loadingBreakdown = false;
				state.error = action.payload || 'Failed to load report breakdown.';
			});
	},
});

export const { setReportGroupBy } = reportSlice.actions;
export default reportSlice.reducer;
