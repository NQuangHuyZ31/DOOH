import { http } from '@core/Action/api';
import type { ApiResponse } from '@core/types/api';
import type { ReportBreakdownRow, ReportFilters, ReportOverviewData } from '../types/report';

export const reportApi = {
	getOverview: async (params: ReportFilters): Promise<ReportOverviewData> => {
		const res = await http.get<ApiResponse<ReportOverviewData>>('/report/overview', { params });
		return res.data.data;
	},

	getBreakdown: async (params: ReportFilters): Promise<ReportBreakdownRow[]> => {
		const res = await http.get<ApiResponse<ReportBreakdownRow[]>>('/report/breakdown', { params });
		return res.data.data || [];
	},

	exportCsv: async (params: ReportFilters): Promise<Blob> => {
		const res = await http.get<Blob>('/report/export', { params, responseType: 'blob' });
		return res.data;
	},
};
