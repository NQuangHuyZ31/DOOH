export type ReportGroupBy = 'line_item' | 'campaign' | 'venue' | 'screen' | 'city' | 'creative';
export type ReportExportMode = 'summary' | 'daily_detail';

export interface ReportFilters {
	date_from?: string;
	date_to?: string;
	campaign_id?: number;
	line_item_id?: number;
	venue_id?: number;
	screen_id?: number;
	group_by?: ReportGroupBy;
	export_mode?: ReportExportMode;
	search?: string;
}

export interface ReportSummary {
	total_impressions: number;
	total_completes: number;
	completion_rate: number;
	active_screens: number;
	active_line_items: number;
	impressions_growth_percent: number | null;
	completes_growth_percent: number | null;
	completion_rate_delta: number | null;
	date_from: string;
	date_to: string;
}

export interface DailyTrendPoint {
	date: string;
	impressions: number;
	completes: number;
	completion_rate: number;
}

export interface HourlyTrendPoint {
	hour: number;
	label: string;
	impressions: number;
	completes: number;
	completion_rate: number;
}

export interface ReportOverviewData {
	summary: ReportSummary;
	daily_trend: DailyTrendPoint[];
	hourly_trend: HourlyTrendPoint[];
}

export interface ReportBreakdownRow {
	id: number;
	code: string;
	name: string;
	secondary_label: string | null;
	impressions: number;
	completes: number;
	completion_rate: number;
	target_impressions: number | null;
	progress_percent: number | null;
	estimated_spend: number | null;
}

export interface ReportApiEnvelope<T> {
	status: string;
	message: string;
	data: T;
}
