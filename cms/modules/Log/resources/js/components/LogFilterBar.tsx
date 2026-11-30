import React from 'react';
import { DatePicker, Select, Space } from 'antd';
import type { Dayjs } from 'dayjs';
import { DATE_RANGE_PRESETS } from '@core/configs/datePresets';
import type { CreativeItem } from '@modules/Creative/resources/js/types/creative';
import type { LineItem } from '@modules/Delivery/resources/js/types/delivery';
import type { ScreenItem } from '@modules/Venue/resources/js/types/venue';
import { EVENT_TYPE_OPTIONS } from '../configs/logColumns';
import type { TrackingEventType } from '../types/log';

const { RangePicker } = DatePicker;

interface LogFilterBarProps {
	dateRange: [Dayjs, Dayjs];
	onDateRangeChange: (range: [Dayjs, Dayjs]) => void;
	eventType?: TrackingEventType;
	onEventTypeChange: (val?: TrackingEventType) => void;
	lineItems: LineItem[];
	screens: ScreenItem[];
	creatives: CreativeItem[];
	lineItemId?: number;
	screenId?: number;
	creativeId?: number;
	onLineItemChange: (val?: number) => void;
	onScreenChange: (val?: number) => void;
	onCreativeChange: (val?: number) => void;
}

export const LogFilterBar: React.FC<LogFilterBarProps> = ({
	dateRange,
	onDateRangeChange,
	eventType,
	onEventTypeChange,
	lineItems,
	screens,
	creatives,
	lineItemId,
	screenId,
	creativeId,
	onLineItemChange,
	onScreenChange,
	onCreativeChange,
}) => (
	<Space wrap size={10}>
		<RangePicker value={dateRange} presets={DATE_RANGE_PRESETS} allowClear={false} onChange={(vals) => vals && vals[0] && vals[1] && onDateRangeChange([vals[0], vals[1]])} />
		<Select allowClear placeholder="Event Type" style={{ width: 165 }} value={eventType} onChange={onEventTypeChange} options={EVENT_TYPE_OPTIONS} />
		<Select
			allowClear
			showSearch
			optionFilterProp="label"
			placeholder="Line Item"
			style={{ width: 195 }}
			value={lineItemId}
			onChange={onLineItemChange}
			options={lineItems.map((li) => ({ value: li.id, label: `${li.code} — ${li.name}` }))}
		/>
		<Select
			allowClear
			showSearch
			optionFilterProp="label"
			placeholder="Screen"
			style={{ width: 195 }}
			value={screenId}
			onChange={onScreenChange}
			options={screens.map((s) => ({ value: s.id, label: `${s.code} — ${s.name}` }))}
		/>
		<Select allowClear showSearch optionFilterProp="label" placeholder="Creative" style={{ width: 195 }} value={creativeId} onChange={onCreativeChange} options={creatives.map((c) => ({ value: c.id, label: c.name }))} />
	</Space>
);

export default LogFilterBar;
