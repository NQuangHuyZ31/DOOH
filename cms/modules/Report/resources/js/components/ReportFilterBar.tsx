import React, { useCallback } from 'react';
import { DatePicker, Space } from 'antd';
import type { Dayjs } from 'dayjs';
import { RemoteSearchSelect } from '@core/components/RemoteSearchSelect';
import { DATE_RANGE_PRESETS } from '@core/configs/datePresets';
import type { CampaignItem } from '@modules/Delivery/resources/js/types/delivery';

const { RangePicker } = DatePicker;

interface ReportFilterBarProps {
	dateRange: [Dayjs, Dayjs];
	onDateRangeChange: (range: [Dayjs, Dayjs]) => void;
	campaignId?: number;
	onCampaignChange: (val?: number) => void;
}

export const ReportFilterBar: React.FC<ReportFilterBarProps> = ({ dateRange, onDateRangeChange, campaignId, onCampaignChange }) => {
	const mapCampaign = useCallback((c: CampaignItem) => ({ value: c.id, label: `${c.code} — ${c.name}` }), []);

	return (
		<Space wrap size={10}>
			<RangePicker value={dateRange} presets={DATE_RANGE_PRESETS} allowClear={false} onChange={(vals) => vals && vals[0] && vals[1] && onDateRangeChange([vals[0], vals[1]])} />
			<RemoteSearchSelect<CampaignItem>
				allowClear
				placeholder="Filter by Campaign"
				style={{ width: 240 }}
				endpoint="/delivery/campaign"
				mapOption={mapCampaign}
				value={campaignId}
				onChange={(val) => onCampaignChange(val as number | undefined)}
			/>
		</Space>
	);
};

export default ReportFilterBar;
