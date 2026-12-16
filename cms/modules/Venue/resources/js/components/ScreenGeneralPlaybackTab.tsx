import React from 'react';
import { Form, Input, InputNumber, Select, Button, Space, Switch, Tag, Row, Col } from 'antd';
import { ThunderboltOutlined } from '@ant-design/icons';
import { RemoteSearchSelect } from '@core/components/RemoteSearchSelect';
import { calcOrientation } from '@core/utils/mediaExtractor';
import type { VenueItem } from '../types/venue';

interface ScreenGeneralPlaybackTabProps {
	venues: VenueItem[];
	screenTypeOptions: Array<{ label: string; value: string }>;
	statusOptions: Array<{ label: string; value: string }>;
	resolutionPresets?: Array<{ label: string; value: string; width?: number; height?: number }>;
	generating: boolean;
	onAutoGenerateCode: () => void;
	onPresetChange: (preset: string) => void;
	onVenuesLoaded?: (items: VenueItem[]) => void;
	width?: number;
	height?: number;
}

const ORIENT_COLORS: Record<string, string> = { landscape: 'cyan', portrait: 'magenta', square: 'blue', ribbon: 'purple', custom: 'default' };

export const ScreenGeneralPlaybackTab: React.FC<ScreenGeneralPlaybackTabProps> = ({
	venues,
	screenTypeOptions,
	statusOptions,
	resolutionPresets = [],
	generating,
	onAutoGenerateCode,
	onPresetChange,
	onVenuesLoaded,
	width = 1920,
	height = 1080,
}) => {
	const orientation = calcOrientation(width, height);

	return (
		<>
			<Row gutter={[12, 0]}>
				<Col xs={24} sm={12}>
					<Form.Item name="venue_id" label="Assigned Venue" rules={[{ required: true, message: 'Please select a venue' }]}>
						<RemoteSearchSelect<VenueItem>
							endpoint="/venue"
							placeholder="Search or select a venue..."
							initialOptions={venues.map((v) => ({ value: v.id, label: `${v.name} (${v.code})` }))}
							onItemsLoaded={onVenuesLoaded}
							mapOption={(v) => ({ value: v.id, label: `${v.name} (${v.code})` })}
						/>
					</Form.Item>
				</Col>
				<Col xs={24} sm={12}>
					<Form.Item name="name" label="Screen Name" rules={[{ required: true, message: 'Please enter screen name' }]}>
						<Input placeholder="e.g. Entrance Curved LED" />
					</Form.Item>
				</Col>
			</Row>

			<Row gutter={[12, 0]}>
				<Col xs={24} sm={12}>
					<Form.Item label="Screen Code" required>
						<Space.Compact style={{ width: '100%' }}>
							<Form.Item name="code" noStyle rules={[{ required: true, message: 'Screen code is required' }]}>
								<Input placeholder="e.g. SCR-SGN-LM81-01" style={{ textTransform: 'uppercase' }} />
							</Form.Item>
							<Button icon={<ThunderboltOutlined />} onClick={onAutoGenerateCode} loading={generating} title="Auto generate code">
								Auto
							</Button>
						</Space.Compact>
					</Form.Item>
				</Col>
				<Col xs={24} sm={12}>
					<Form.Item name="screen_type" label="Hardware Type">
						<Select options={screenTypeOptions} />
					</Form.Item>
				</Col>
			</Row>

			<Form.Item name="sub_location" label="Sub-location / Physical Placement">
				<Input placeholder="e.g. Level 1 Main Atrium, Gate 3 International Terminal" />
			</Form.Item>

			<Row gutter={[12, 0]}>
				<Col xs={24} sm={12}>
					<Form.Item label="Resolution Presets">
						<Select placeholder="Select Preset" onChange={onPresetChange} options={resolutionPresets} />
					</Form.Item>
				</Col>
				<Col xs={12} sm={6}>
					<Form.Item name="resolution_width" label="Width (px)" rules={[{ required: true }]}>
						<InputNumber style={{ width: '100%' }} min={100} />
					</Form.Item>
				</Col>
				<Col xs={12} sm={6}>
					<Form.Item name="resolution_height" label="Height (px)" rules={[{ required: true }]}>
						<InputNumber style={{ width: '100%' }} min={100} />
					</Form.Item>
				</Col>
			</Row>

			<div style={{ marginBottom: 12, marginTop: -8 }}>
				<Tag color={ORIENT_COLORS[orientation] || 'default'}>{`${width} × ${height} (${orientation.toUpperCase()})`}</Tag>
			</div>

			<Row gutter={[12, 0]}>
				<Col xs={12} sm={8}>
					<Form.Item name="loop_duration_seconds" label="Loop Duration (s)">
						<InputNumber style={{ width: '100%' }} min={10} max={3600} />
					</Form.Item>
				</Col>
				<Col xs={12} sm={8}>
					<Form.Item name="default_slot_seconds" label="Slot Duration (s)">
						<InputNumber style={{ width: '100%' }} min={5} max={300} />
					</Form.Item>
				</Col>
				<Col xs={24} sm={8}>
					<Form.Item name="status" label="Status">
						<Select options={statusOptions} />
					</Form.Item>
				</Col>
			</Row>

			<Form.Item name="has_audio" label="Audio Playback Support" valuePropName="checked">
				<Switch checkedChildren="Audio Enabled" unCheckedChildren="Muted (Silent)" />
			</Form.Item>
		</>
	);
};

export default ScreenGeneralPlaybackTab;
