export interface ScheduleLineItem {
	id: number;
	code: string;
	name: string;
	campaign_id: number;
	campaign_name: string;
	start_date: string;
	end_date: string;
	status: string;
}

export interface ScheduleScreen {
	id: number;
	code: string;
	name: string;
	venue_id: number;
	venue_name: string;
	operating_hours: string;
	items: ScheduleLineItem[];
}

export interface ScheduleQueryParams {
	month: string;
	screen_id?: number;
}

export interface ScheduleResponseData {
	month: string;
	days_in_month: number;
	screens: ScheduleScreen[];
}

export type ScheduleViewMode = 'timeline' | 'calendar';

export interface ScheduleDrawerState {
	date: string;
	screenId?: number;
}
