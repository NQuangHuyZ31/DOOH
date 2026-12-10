import { http } from '@core/Action/api';
import type { ApiResponse } from '@core/types/api';
import type { ScheduleQueryParams, ScheduleResponseData } from '../types/schedule';

export const scheduleApi = {
	getSchedule: (params: ScheduleQueryParams) => http.get<ApiResponse<ScheduleResponseData>>('/schedule', { params }),
};
