export type TrackingEventType = 'imp' | 'complete';

export interface TrackingLogFilters {
	date_from?: string;
	date_to?: string;
	event_type?: TrackingEventType;
	line_item_id?: number;
	screen_id?: number;
	creative_id?: number;
	search?: string;
	page?: number;
	per_page?: number;
}

export interface TrackingLogItem {
	id: string;
	played_at: string;
	timestamp: string;
	event_type: TrackingEventType;
	line_item_id: number;
	line_item_code: string;
	line_item_name: string;
	venue_id: number;
	venue_name: string;
	screen_id: number;
	screen_code: string;
	screen_name: string;
	creative_id: number | null;
	creative_name: string | null;
	creative_type: string | null;
	ip: string;
	user_agent: string;
	client_hash: string;
}

export interface TrackingLogPagination {
	total: number;
	current_page: number;
	per_page: number;
	last_page: number;
}

export interface TrackingLogListResponse {
	status: string;
	message: string;
	data: TrackingLogItem[];
	pagination: TrackingLogPagination;
}
