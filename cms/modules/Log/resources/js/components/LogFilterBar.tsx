import React, { useCallback } from 'react';
import { DatePicker, Flex, Grid, Select } from 'antd';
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
	const screens = Grid.useBreakpoint();
	const isCompact = Object.keys(screens).length > 0 && !screens.sm;

	return (
		<Flex wrap="wrap" gap={10} align="center" style={{ width: '100%' }}>
			<RangePicker style={isCompact ? { width: '100%' } : undefined} value={dateRange} presets={DATE_RANGE_PRESETS} allowClear={false} onChange={(vals) => vals && vals[0] && vals[1] && onDateRangeChange([vals[0], vals[1]])} />
			<Select allowClear placeholder="Event Type" style={isCompact ? { width: '100%' } : { width: 165 }} value={eventType} onChange={onEventTypeChange} options={EVENT_TYPE_OPTIONS} />
			<RemoteSearchSelect<LineItem> allowClear placeholder="Line Item" style={isCompact ? { width: '100%' } : { width: 205 }} endpoint="/delivery/line-item" mapOption={mapLineItem} value={lineItemId} onChange={(val) => onLineItemChange(val as number | undefined)} />
			<RemoteSearchSelect<ScreenItem> allowClear placeholder="Screen" style={isCompact ? { width: '100%' } : { width: 205 }} endpoint="/venue/screen" mapOption={mapScreen} value={screenId} onChange={(val) => onScreenChange(val as number | undefined)} />
			<RemoteSearchSelect<CreativeItem> allowClear placeholder="Creative" style={isCompact ? { width: '100%' } : { width: 205 }} endpoint="/creative" mapOption={mapCreative} value={creativeId} onChange={(val) => onCreativeChange(val as number | undefined)} />
		</Flex>
	);
};

export default LogFilterBar;
