import React, { useCallback, useMemo } from 'react';
import { Form, Input, InputNumber, Select, DatePicker, Row, Col } from 'antd';
import { RemoteSearchSelect, type RemoteOption } from '@core/components/RemoteSearchSelect';
import type { ScreenItem } from '@modules/Venue/resources/js/types/venue';
import type { CampaignItem } from '../types/delivery';
import { LINE_ITEM_STATUS_OPTIONS, PACING_MODE_OPTIONS } from '../configs/deliveryFilterConfigs';

interface LineItemFormFieldsProps {
	currentOrientation: string;
	orientationOptions: Array<{ label: string; value: string }>;
	initialCampaignOption?: RemoteOption | null;
	initialScreenOptions?: RemoteOption[];
	onOrientationChange: (val: string) => void;
	onScreensLoaded?: (items: ScreenItem[]) => void;
}

export const LineItemFormFields: React.FC<LineItemFormFieldsProps> = ({ currentOrientation, orientationOptions, initialCampaignOption = null, initialScreenOptions = [], onOrientationChange, onScreensLoaded }) => {
	const mapCampaign = useCallback((c: CampaignItem) => ({ label: `${c.name} (${c.code})`, value: c.id }), []);
	const mapScreen = useCallback(
		(s: ScreenItem) => ({
			label: `${s.name}${s.venue?.name ? ` — ${s.venue.name}` : ''} (${s.resolution_width}×${s.resolution_height} - ${s.orientation.toUpperCase()})`,
			value: s.id,
		}),
		[],
	);
	const screenParams = useMemo(() => (currentOrientation !== 'custom' ? { orientation: currentOrientation } : undefined), [currentOrientation]);

	return (
		<>
			<Row gutter={[16, 0]}>
				<Col xs={24} md={12} lg={7}>
					<Form.Item name="campaign_id" label="Campaign" rules={[{ required: true, message: 'Please select a campaign' }]}>
						<RemoteSearchSelect<CampaignItem> placeholder="Search and select Campaign" endpoint="/delivery/campaign" mapOption={mapCampaign} initialOption={initialCampaignOption} />
					</Form.Item>
				</Col>
				<Col xs={24} md={12} lg={7}>
					<Form.Item name="name" label="Line Item Name" rules={[{ required: true, message: 'Name is required' }]}>
						<Input placeholder="e.g. Landmark Prime Video Loop" />
					</Form.Item>
				</Col>
				<Col xs={24} sm={8} lg={4}>
					<Form.Item name="orientation" label="Orientation" rules={[{ required: true }]}>
						<Select onChange={onOrientationChange} options={orientationOptions} />
					</Form.Item>
				</Col>
				<Col xs={12} sm={8} lg={3}>
					<Form.Item name="priority" label="Priority (1-10)" rules={[{ required: true }]}>
						<InputNumber min={1} max={10} style={{ width: '100%' }} />
					</Form.Item>
				</Col>
				<Col xs={12} sm={8} lg={3}>
					<Form.Item name="pacing_mode" label="Pacing" rules={[{ required: true }]}>
						<Select options={PACING_MODE_OPTIONS} />
					</Form.Item>
				</Col>
			</Row>
			<Row gutter={[16, 0]}>
				<Col xs={24} sm={12} lg={6}>
					<Form.Item name="start_date" label="Start Date" rules={[{ required: true }]}>
						<DatePicker style={{ width: '100%' }} format="YYYY-MM-DD" />
					</Form.Item>
				</Col>
				<Col xs={24} sm={12} lg={6}>
					<Form.Item name="end_date" label="End Date" rules={[{ required: true }]}>
						<DatePicker style={{ width: '100%' }} format="YYYY-MM-DD" />
					</Form.Item>
				</Col>
				<Col xs={12} sm={8} lg={4}>
					<Form.Item name="daily_impression_cap" label="Daily Cap (imps)">
						<InputNumber min={1} step={500} placeholder="Unlimited" style={{ width: '100%' }} />
					</Form.Item>
				</Col>
				<Col xs={12} sm={8} lg={4}>
					<Form.Item name="target_impressions" label="Total Cap (Lifetime)">
						<InputNumber min={1} step={1000} placeholder="Unlimited" style={{ width: '100%' }} />
					</Form.Item>
				</Col>
				<Col xs={24} sm={8} lg={4}>
					<Form.Item name="status" label="Status" rules={[{ required: true }]}>
						<Select options={LINE_ITEM_STATUS_OPTIONS} />
					</Form.Item>
				</Col>
			</Row>
			<Form.Item name="screen_ids" label="Target Screens (Filtered by Orientation)" rules={[{ required: true, message: 'Please select target screens' }]}>
				<RemoteSearchSelect<ScreenItem>
					mode="multiple"
					placeholder="Search and select Target Screens"
					allowClear
					maxTagCount="responsive"
					endpoint="/venue/screen"
					extraParams={screenParams}
					mapOption={mapScreen}
					initialOptions={initialScreenOptions}
					onItemsLoaded={onScreensLoaded}
				/>
			</Form.Item>
		</>
	);
};

export default LineItemFormFields;
