import React, { useCallback, useMemo } from 'react';
import { Form, Input, Select, Switch, TimePicker, Row, Col } from 'antd';
import { RemoteSearchSelect, type RemoteOption } from '@core/components/RemoteSearchSelect';
import type { UserItem } from '@modules/User/resources/js/types/user';

interface VenueOperationsTabProps {
	is247: boolean;
	statusOptions: Array<{ label: string; value: string }>;
	isSuperAdminOrAdmin: boolean;
	initialMediaOwner?: RemoteOption | null;
}

export const VenueOperationsTab: React.FC<VenueOperationsTabProps> = ({ is247, statusOptions, isSuperAdminOrAdmin, initialMediaOwner = null }) => {
	const extraParams = useMemo(() => ({ role: 'media_owner' }), []);
	const mapOwner = useCallback((u: UserItem) => ({ value: u.id, label: `${u.name} (${u.email})` }), []);

	return (
		<>
			<Form.Item name="is_24_7" label="Continuous 24/7 Playback" valuePropName="checked" style={{ marginBottom: 12 }}>
				<Switch checkedChildren="24/7 Active" unCheckedChildren="Custom Hours" />
			</Form.Item>

			<Row gutter={[12, 0]}>
				<Col xs={24} sm={12}>
					<Form.Item name="opening_time" label="Opening Time (Display On)">
						<TimePicker format="HH:mm" needConfirm={false} style={{ width: '100%' }} disabled={is247} placeholder="06:00" />
					</Form.Item>
				</Col>
				<Col xs={24} sm={12}>
					<Form.Item name="closing_time" label="Closing Time (Display Off)">
						<TimePicker format="HH:mm" needConfirm={false} style={{ width: '100%' }} disabled={is247} placeholder="23:00" />
					</Form.Item>
				</Col>
			</Row>

			<Row gutter={[12, 0]}>
				<Col xs={24} sm={12}>
					<Form.Item name="contact_name" label="On-site Contact Person">
						<Input placeholder="e.g. Nguyen Van A" />
					</Form.Item>
				</Col>
				<Col xs={24} sm={12}>
					<Form.Item name="contact_phone" label="Contact Phone Number">
						<Input placeholder="e.g. 0901234567" />
					</Form.Item>
				</Col>
			</Row>

			<Form.Item name="status" label="Status">
				<Select options={statusOptions} />
			</Form.Item>

			{isSuperAdminOrAdmin && (
				<Form.Item name="media_owner_id" label="Media Owner / Asset Partner">
					<RemoteSearchSelect<UserItem> allowClear placeholder="Search Media Owner" endpoint="/user" extraParams={extraParams} mapOption={mapOwner} initialOption={initialMediaOwner} />
				</Form.Item>
			)}
		</>
	);
};

export default VenueOperationsTab;
