import React from 'react';
import { DatePicker, Select, Space } from 'antd';
import type { Dayjs } from 'dayjs';
import { DATE_RANGE_PRESETS } from '@core/configs/datePresets';
import type { CampaignItem } from '@modules/Delivery/resources/js/types/delivery';
// import type { VenueItem } from '@modules/Venue/resources/js/types/venue';

const { RangePicker } = DatePicker;

interface ReportFilterBarProps {
	dateRange: [Dayjs, Dayjs];
	onDateRangeChange: (range: [Dayjs, Dayjs]) => void;
	campaigns: CampaignItem[];
	campaignId?: number;
	onCampaignChange: (val?: number) => void;
	// venues: VenueItem[];
	// venueId?: number;
	// onVenueChange: (val?: number) => void;
}

export const ReportFilterBar: React.FC<ReportFilterBarProps> = ({ dateRange, onDateRangeChange, campaigns, campaignId, onCampaignChange }) => (
	<Space wrap size={10}>
		<RangePicker value={dateRange} presets={DATE_RANGE_PRESETS} allowClear={false} onChange={(vals) => vals && vals[0] && vals[1] && onDateRangeChange([vals[0], vals[1]])} />
		<Select
			allowClear
			showSearch
			optionFilterProp="label"
			placeholder="Filter by Campaign"
			style={{ width: 240 }}
			value={campaignId}
			onChange={onCampaignChange}
			options={campaigns.map((c) => ({ value: c.id, label: `${c.code} — ${c.name}` }))}
		/>
		{/* <Select allowClear showSearch optionFilterProp="label" placeholder="Venue" style={{ width: 190 }} value={venueId} onChange={onVenueChange} options={venues.map((v) => ({ value: v.id, label: `${v.code} — ${v.name}` }))} /> */}
	</Space>
);

export default ReportFilterBar;
