import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { Form, Input, Radio, Row, Col, Card, type FormInstance } from 'antd';
import { UserOutlined, PlusOutlined, LinkOutlined, DisconnectOutlined } from '@ant-design/icons';
import { RemoteSearchSelect } from '@core/components/RemoteSearchSelect';
import type { UserItem } from '@modules/User/resources/js/types/user';

type AccountMode = 'none' | 'create' | 'link';

interface VendorUserAccountFieldsProps {
	form: FormInstance;
	open: boolean;
}

export const VendorUserAccountFields: React.FC<VendorUserAccountFieldsProps> = ({ form, open }) => {
	const [mode, setMode] = useState<AccountMode>('none');
	const extraParams = useMemo(() => ({ role: 'media_owner' }), []);
	const filterUnlinked = useCallback((u: UserItem) => !u.vendor && !u.vendor_id, []);
	const mapUser = useCallback((u: UserItem) => ({ label: `${u.name} (${u.email})`, value: u.id }), []);

	useEffect(() => {
		if (open) {
			setMode('none');
			form.setFieldsValue({ create_user: false, user_id: undefined });
		}
	}, [open, form]);

	const handleModeChange = (newMode: AccountMode) => {
		setMode(newMode);
		if (newMode === 'create') {
			form.setFieldsValue({
				create_user: true,
				user_id: undefined,
				user_name: form.getFieldValue('user_name') || form.getFieldValue('contact_name') || form.getFieldValue('name') || '',
				user_email: form.getFieldValue('user_email') || form.getFieldValue('contact_email') || '',
			});
		} else if (newMode === 'link') {
			form.setFieldsValue({ create_user: false, user_id: undefined });
		} else {
			form.setFieldsValue({ create_user: false, user_id: null });
		}
	};

	return (
		<Card size="small" style={{ marginBottom: 16, background: '#fafafa' }} title="Portal Account (Media Owner)">
			<Form.Item name="create_user" hidden>
				<Input />
			</Form.Item>
			<Radio.Group value={mode} onChange={(e) => handleModeChange(e.target.value)} style={{ marginBottom: 16, display: 'flex', flexWrap: 'wrap', gap: 8 }}>
				<Radio value="none">
					<DisconnectOutlined /> No User Account
				</Radio>
				<Radio value="create">
					<PlusOutlined /> Create New User
				</Radio>
				<Radio value="link">
					<LinkOutlined /> Link Existing User
				</Radio>
			</Radio.Group>

			{mode === 'link' && (
				<Form.Item name="user_id" label="Select Existing Media Owner (Unlinked)" rules={[{ required: true, message: 'Please select an unlinked user' }]}>
					<RemoteSearchSelect<UserItem> placeholder="Search and select unlinked Media Owner account" endpoint="/user" extraParams={extraParams} filterItem={filterUnlinked} mapOption={mapUser} allowClear />
				</Form.Item>
			)}

			{mode === 'create' && (
				<Row gutter={[16, 0]}>
					<Col xs={24} sm={8}>
						<Form.Item name="user_name" label="Login Name" rules={[{ required: true, message: 'User name is required' }]}>
							<Input prefix={<UserOutlined />} placeholder="Full Name" />
						</Form.Item>
					</Col>
					<Col xs={24} sm={8}>
						<Form.Item
							name="user_email"
							label="Login Email"
							rules={[
								{ required: true, message: 'Email is required' },
								{ type: 'email', message: 'Invalid email' },
							]}
						>
							<Input placeholder="user@company.com" />
						</Form.Item>
					</Col>
					<Col xs={24} sm={8}>
						<Form.Item
							name="user_password"
							label="Initial Password"
							rules={[
								{ required: true, message: 'Password is required' },
								{ min: 6, message: 'Min 6 chars' },
							]}
						>
							<Input.Password placeholder="Min 6 characters" />
						</Form.Item>
					</Col>
				</Row>
			)}
		</Card>
	);
};

export default VendorUserAccountFields;
