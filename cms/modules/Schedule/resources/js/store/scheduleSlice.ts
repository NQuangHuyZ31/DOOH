import { createSlice, type PayloadAction } from '@reduxjs/toolkit';
import dayjs from 'dayjs';
import type { ScheduleDrawerState, ScheduleScreen, ScheduleViewMode } from '../types/schedule';
import { fetchSchedule } from './scheduleThunk';

interface ScheduleState {
	month: string;
	daysInMonth: number;
	screens: ScheduleScreen[];
	selectedScreenId?: number;
	viewMode: ScheduleViewMode;
	drawer: ScheduleDrawerState | null;
	loading: boolean;
	error: string | null;
}

const initialState: ScheduleState = {
	month: dayjs().format('YYYY-MM'),
	daysInMonth: dayjs().daysInMonth(),
	screens: [],
	selectedScreenId: undefined,
	viewMode: 'timeline',
	drawer: null,
	loading: false,
	error: null,
};

const scheduleSlice = createSlice({
	name: 'schedule',
	initialState,
	reducers: {
		setScheduleMonth: (state, action: PayloadAction<string>) => {
			state.month = action.payload;
			state.daysInMonth = dayjs(`${action.payload}-01`).daysInMonth();
		},
		setSelectedScreenId: (state, action: PayloadAction<number | undefined>) => {
			state.selectedScreenId = action.payload;
		},
		setScheduleViewMode: (state, action: PayloadAction<ScheduleViewMode>) => {
			state.viewMode = action.payload;
		},
		setScheduleDrawer: (state, action: PayloadAction<ScheduleDrawerState | null>) => {
			state.drawer = action.payload;
		},
	},
	extraReducers: (builder) => {
		builder
			.addCase(fetchSchedule.pending, (state) => {
				state.loading = true;
				state.error = null;
			})
			.addCase(fetchSchedule.fulfilled, (state, action) => {
				state.loading = false;
				state.daysInMonth = action.payload.days_in_month;
				state.screens = action.payload.screens;
			})
			.addCase(fetchSchedule.rejected, (state, action) => {
				state.loading = false;
				state.error = action.payload ?? 'Failed to fetch screen schedule.';
			});
	},
});

export const { setScheduleMonth, setSelectedScreenId, setScheduleViewMode, setScheduleDrawer } = scheduleSlice.actions;
export default scheduleSlice.reducer;
