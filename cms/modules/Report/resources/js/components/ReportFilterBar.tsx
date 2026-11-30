import React from 'react';
import { DatePicker, Select, Space } from 'antd';
import dayjs, { type Dayjs } from 'dayjs';
import type { CampaignItem, LineItem } from '@modules/Delivery/resources/js/types/delivery';
import type { ScreenItem, VenueItem } from '@modules/Venue/resources/js/types/venue';

const { RangePicker } = DatePicker;

const DATE_PRESETS: Array<{ label: string; value: [Dayjs, Dayjs] }> = [
	{ label: 'Today', value: [dayjs(), dayjs()] },
	{ label: 'Yesterday', value: [dayjs().subtract(1, 'day'), dayjs().subtract(1, 'day')] },
	{ label: 'Last 7 Days', value: [dayjs().subtract(6, 'day'), dayjs()] },
	{ label: 'Last 30 Days', value: [dayjs().subtract(29, 'day'), dayjs()] },
	{ label: 'This Month', value: [dayjs().startOf('month'), dayjs()] },
];

interface ReportFilterBarProps {
	dateRange: [Dayjs, Dayjs];
	onDateRangeChange: (range: [Dayjs, Dayjs]) => void;
	campaigns: CampaignItem[];
	lineItems: LineItem[];
	venues: VenueItem[];
	screens: ScreenItem[];
	campaignId?: number;
	lineItemId?: number;
	venueId?: number;
	screenId?: number;
	onCampaignChange: (val?: number) => void;
	onLineItemChange: (val?: number) => void;
	onVenueChange: (val?: number) => void;
	onScreenChange: (val?: number) => void;
}

export const ReportFilterBar: React.FC<ReportFilterBarProps> = ({
	dateRange,
	onDateRangeChange,
	campaigns,
	lineItems,
	venues,
	screens,
	campaignId,
	lineItemId,
	venueId,
	screenId,
	onCampaignChange,
	onLineItemChange,
	onVenueChange,
	onScreenChange,
}) => (
	<Space wrap size={10}>
		<RangePicker value={dateRange} presets={DATE_PRESETS} allowClear={false} onChange={(vals) => vals && vals[0] && vals[1] && onDateRangeChange([vals[0], vals[1]])} />
		<Select
			allowClear
			showSearch
			optionFilterProp="label"
			placeholder="Campaign"
			style={{ width: 190 }}
			value={campaignId}
			onChange={onCampaignChange}
			options={campaigns.map((c) => ({ value: c.id, label: `${c.code} — ${c.name}` }))}
		/>
		<Select
			allowClear
			showSearch
			optionFilterProp="label"
			placeholder="Line Item"
			style={{ width: 190 }}
			value={lineItemId}
			onChange={onLineItemChange}
			options={lineItems.map((li) => ({ value: li.id, label: `${li.code} — ${li.name}` }))}
		/>
		{/* <Select allowClear showSearch optionFilterProp="label" placeholder="Venue" style={{ width: 190 }} value={venueId} onChange={onVenueChange} options={venues.map((v) => ({ value: v.id, label: `${v.code} — ${v.name}` }))} /> */}
		<Select
			allowClear
			showSearch
			optionFilterProp="label"
			placeholder="Screen"
			style={{ width: 190 }}
			value={screenId}
			onChange={onScreenChange}
			options={screens.map((s) => ({ value: s.id, label: `${s.code} — ${s.name}` }))}
		/>
	</Space>
);

export default ReportFilterBar;
