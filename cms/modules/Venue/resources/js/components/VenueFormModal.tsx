import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Form, Tabs, message } from 'antd';
import dayjs from 'dayjs';
import { CustomModal } from '@core/components/CustomModal';
import { useAppDispatch, useAppSelector } from '@core/store/hooks';
import { fetchUsers } from '@modules/User/resources/js/store/userThunk';
import { venueApi } from '../Action/venueApi';
import type { VenueItem } from '../types/venue';
import { VenueGeneralLocationTab } from './VenueGeneralLocationTab';
import { VenueOperationsTab } from './VenueOperationsTab';

interface VenueFormModalProps {
	open: boolean;
	initialValues?: VenueItem | null;
	loading?: boolean;
	onCancel: () => void;
	onSubmit: (values: Partial<VenueItem>) => Promise<void>;
}

export const VenueFormModal: React.FC<VenueFormModalProps> = ({ open, initialValues, loading, onCancel, onSubmit }) => {
	const dispatch = useAppDispatch();
	const [form] = Form.useForm();
	const [generating, setGenerating] = useState(false);
	const usersLoadedRef = useRef(false);
	const users = useAppSelector((state) => state.user.users || []);
	const metadata = useAppSelector((state) => state.metadata.data);
	const currentUser = useAppSelector((state) => state.auth.user);
	const isSuperAdminOrAdmin = currentUser?.role === 'super_admin' || currentUser?.role === 'admin';
	const is247 = Form.useWatch('is_24_7', form);

	const mediaOwners = useMemo(
		() =>
			users.filter((u) => {
				const roleName = typeof u.role === 'string' ? u.role : u.role?.name;
				return roleName === 'media_owner' || (Array.isArray(u.roles) && u.roles.includes('media_owner'));
			}),
		[users],
	);

	const venueTypeOptions = metadata?.enums?.venue_types || [];
	const statusOptions = metadata?.statuses?.venue || [];

	useEffect(() => {
		if (open && isSuperAdminOrAdmin && users.length === 0 && !usersLoadedRef.current) {
			usersLoadedRef.current = true;
			dispatch(fetchUsers({ per_page: 200 }));
		}
	}, [open, isSuperAdminOrAdmin, users.length, dispatch]);

	useEffect(() => {
		if (open) {
			if (initialValues) {
				form.setFieldsValue({
					...initialValues,
					opening_time: initialValues.opening_time ? dayjs(initialValues.opening_time, 'HH:mm:ss') : dayjs('06:00:00', 'HH:mm:ss'),
					closing_time: initialValues.closing_time ? dayjs(initialValues.closing_time, 'HH:mm:ss') : dayjs('23:00:00', 'HH:mm:ss'),
				});
			} else {
				form.resetFields();
				form.setFieldsValue({
					venue_type: 'shopping_mall',
					country_code: 'VN',
					status: 'active',
					is_24_7: false,
					opening_time: dayjs('06:00:00', 'HH:mm:ss'),
					closing_time: dayjs('23:00:00', 'HH:mm:ss'),
					media_owner_id: currentUser?.id,
				});
			}
		}
	}, [open, initialValues, form, currentUser]);

	const handleAutoGenerateCode = async () => {
		const city = form.getFieldValue('city_province');
		const name = form.getFieldValue('name');
		if (!name) {
			message.warning('Please enter venue name first to generate code.');
			return;
		}
		setGenerating(true);
		try {
			const res = await venueApi.generateVenueCode(city, name);
			if (res.data?.data?.code) {
				form.setFieldValue('code', res.data.data.code);
				message.success(`Generated code: ${res.data.data.code}`);
			}
		} finally {
			setGenerating(false);
		}
	};

	const handleOk = async () => {
		try {
			const values = await form.validateFields();
			const payload: Partial<VenueItem> = {
				...values,
				opening_time: values.is_24_7
					? '00:00:00'
					: values.opening_time && dayjs.isDayjs(values.opening_time)
						? values.opening_time.format('HH:mm:ss')
						: values.opening_time,
				closing_time: values.is_24_7
					? '23:59:59'
					: values.closing_time && dayjs.isDayjs(values.closing_time)
						? values.closing_time.format('HH:mm:ss')
						: values.closing_time,
			};
			await onSubmit(payload);
		} catch {
			// Form validation failure
		}
	};

	return (
		<CustomModal open={open} title={initialValues ? 'Edit Venue Location' : 'Create New Venue Location'} onOk={handleOk} onCancel={onCancel} confirmLoading={loading} width={680}>
			<Form form={form} layout="vertical">
				<Tabs
					defaultActiveKey="general"
					items={[
						{
							key: 'general',
							label: 'General & Location',
							children: <VenueGeneralLocationTab venueTypeOptions={venueTypeOptions} generating={generating} onAutoGenerateCode={handleAutoGenerateCode} />,
						},
						{
							key: 'operations',
							label: 'Operations & Contact',
							children: <VenueOperationsTab is247={Boolean(is247)} statusOptions={statusOptions} isSuperAdminOrAdmin={isSuperAdminOrAdmin} mediaOwners={mediaOwners} />,
						},
					]}
				/>
			</Form>
		</CustomModal>
	);
};

export default VenueFormModal;
