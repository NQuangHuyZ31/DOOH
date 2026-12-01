import React, { useCallback } from 'react';
import { DatePicker, Select, Space } from 'antd';
import type { Dayjs } from 'dayjs';
import { RemoteSearchSelect } from '@core/components/RemoteSearchSelect';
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
	lineItemId,
	screenId,
	creativeId,
	onLineItemChange,
	onScreenChange,
	onCreativeChange,
}) => {
	const mapLineItem = useCallback((li: LineItem) => ({ value: li.id, label: `${li.code} — ${li.name}` }), []);
	const mapScreen = useCallback((s: ScreenItem) => ({ value: s.id, label: `${s.code} — ${s.name}` }), []);
	const mapCreative = useCallback((c: CreativeItem) => ({ value: c.id, label: c.name }), []);

	return (
		<Space wrap size={10}>
			<RangePicker value={dateRange} presets={DATE_RANGE_PRESETS} allowClear={false} onChange={(vals) => vals && vals[0] && vals[1] && onDateRangeChange([vals[0], vals[1]])} />
			<Select allowClear placeholder="Event Type" style={{ width: 165 }} value={eventType} onChange={onEventTypeChange} options={EVENT_TYPE_OPTIONS} />
			<RemoteSearchSelect<LineItem> allowClear placeholder="Line Item" style={{ width: 205 }} endpoint="/delivery/line-item" mapOption={mapLineItem} value={lineItemId} onChange={(val) => onLineItemChange(val as number | undefined)} />
			<RemoteSearchSelect<ScreenItem> allowClear placeholder="Screen" style={{ width: 205 }} endpoint="/venue/screen" mapOption={mapScreen} value={screenId} onChange={(val) => onScreenChange(val as number | undefined)} />
			<RemoteSearchSelect<CreativeItem> allowClear placeholder="Creative" style={{ width: 205 }} endpoint="/creative" mapOption={mapCreative} value={creativeId} onChange={(val) => onCreativeChange(val as number | undefined)} />
		</Space>
	);
};

export default LogFilterBar;
