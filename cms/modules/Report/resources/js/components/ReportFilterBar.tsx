import React, { useCallback } from 'react';
import { DatePicker, Flex, Grid } from 'antd';
import type { Dayjs } from 'dayjs';
import { RemoteSearchSelect, type RemoteOption } from '@core/components/RemoteSearchSelect';
import { DATE_RANGE_PRESETS } from '@core/configs/datePresets';
import type { CampaignItem } from '@modules/Delivery/resources/js/types/delivery';

const { RangePicker } = DatePicker;

interface ReportFilterBarProps {
	dateRange: [Dayjs, Dayjs];
	onDateRangeChange: (range: [Dayjs, Dayjs]) => void;
	campaignId?: number;
	initialCampaignOption?: RemoteOption | null;
	onCampaignChange: (val?: number) => void;
}

export const ReportFilterBar: React.FC<ReportFilterBarProps> = ({ dateRange, onDateRangeChange, campaignId, initialCampaignOption = null, onCampaignChange }) => {
	const mapCampaign = useCallback((c: CampaignItem) => ({ value: c.id, label: `${c.code} — ${c.name}` }), []);
	const screens = Grid.useBreakpoint();
	const isCompact = Object.keys(screens).length > 0 && !screens.sm;

	return (
		<Flex wrap="wrap" gap={10} align="center" style={{ width: '100%' }}>
			<RangePicker style={isCompact ? { width: '100%' } : undefined} value={dateRange} presets={DATE_RANGE_PRESETS} allowClear={false} onChange={(vals) => vals && vals[0] && vals[1] && onDateRangeChange([vals[0], vals[1]])} />
			<RemoteSearchSelect<CampaignItem>
				allowClear
				placeholder="Filter by Campaign"
				style={isCompact ? { width: '100%' } : { width: 240 }}
				endpoint="/delivery/campaign"
				mapOption={mapCampaign}
				initialOption={initialCampaignOption}
				value={campaignId}
				onChange={(val) => onCampaignChange(val as number | undefined)}
			/>
		</Flex>
	);
};

export default ReportFilterBar;
