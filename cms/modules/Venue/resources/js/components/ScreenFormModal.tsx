import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { Form, Tabs, message } from 'antd';
import { CustomModal } from '@core/components/CustomModal';
import { useAppDispatch, useAppSelector } from '@core/store/hooks';
import { extractErrorMessage } from '@core/utils/error';
import { generateScreenCode } from '../store/venueThunk';
import type { ScreenItem, VenueItem } from '../types/venue';
import { ScreenGeneralPlaybackTab } from './ScreenGeneralPlaybackTab';
import { ScreenPhysicalSpecsTab } from './ScreenPhysicalSpecsTab';

interface ScreenFormModalProps {
	open: boolean;
	venues: VenueItem[];
	initialValues?: ScreenItem | null;
	loading?: boolean;
	onCancel: () => void;
	onSubmit: (values: Partial<ScreenItem>) => Promise<void>;
}

export const ScreenFormModal: React.FC<ScreenFormModalProps> = ({ open, venues, initialValues, loading, onCancel, onSubmit }) => {
	const dispatch = useAppDispatch();
	const [form] = Form.useForm();
	const [generating, setGenerating] = useState(false);
	const [loadedVenues, setLoadedVenues] = useState<VenueItem[]>([]);
	const metadata = useAppSelector((state) => state.metadata.data);
	const screenTypeOptions = metadata?.enums?.screen_types || [];
	const statusOptions = metadata?.statuses?.venue || [];
	const resolutionPresets = metadata?.enums?.resolution_presets || [];

	const allVenues = useMemo(() => {
		const map = new Map<number, VenueItem>();
		[...venues, ...(initialValues?.venue ? [initialValues.venue as VenueItem] : []), ...loadedVenues].forEach((v) => map.set(v.id, v));
		return Array.from(map.values());
	}, [venues, initialValues, loadedVenues]);

	const handleVenuesLoaded = useCallback((items: VenueItem[]) => {
		setLoadedVenues((prev) => {
			const map = new Map(prev.map((v) => [v.id, v]));
			items.forEach((v) => map.set(v.id, v));
			return Array.from(map.values());
		});
	}, []);

	const width = Form.useWatch('resolution_width', form) || 1920;
	const height = Form.useWatch('resolution_height', form) || 1080;

	useEffect(() => {
		if (open) {
			if (initialValues) {
				form.setFieldsValue({ ...initialValues, has_audio: Boolean(initialValues.has_audio) });
			} else {
				form.resetFields();
				form.setFieldsValue({
					venue_id: venues[0]?.id, screen_type: 'outdoor_led', resolution_width: 1920, resolution_height: 1080,
					loop_duration_seconds: 120, default_slot_seconds: 15, has_audio: false, status: 'active',
				});
			}
		}
	}, [open, initialValues, venues, form]);

	const handleAutoGenerateCode = async () => {
		const venueId = form.getFieldValue('venue_id');
		const venue = allVenues.find((v) => v.id === venueId);
		if (!venue) return message.warning('Please select a venue first.');
		setGenerating(true);
		try {
			const code = await dispatch(generateScreenCode(venue.code)).unwrap();
			if (code) {
				form.setFieldValue('code', code);
				message.success(`Generated: ${code}`);
			}
		} catch (err: unknown) {
			message.error(extractErrorMessage(err, 'Failed to generate screen code.'));
		} finally { setGenerating(false); }
	};

	const applyResolutionPreset = (presetVal: string) => {
		const found = resolutionPresets.find((p) => p.value === presetVal) as { value: string; width?: number; height?: number } | undefined;
		if (found?.width && found?.height) {
			form.setFieldsValue({ resolution_width: found.width, resolution_height: found.height });
		}
	};

	const handleOk = async () => {
		try {
			const values = await form.validateFields();
			await onSubmit(values);
		} catch { /* Validation failure */ }
	};

	return (
		<CustomModal open={open} title={initialValues ? 'Edit Screen Device' : 'Register New Screen Device'} onOk={handleOk} onCancel={onCancel} confirmLoading={loading} width={680}>
			<Form form={form} layout="vertical">
				<Tabs
					defaultActiveKey="general"
					items={[
						{
							key: 'general', label: 'General & Playback',
							children: (
								<ScreenGeneralPlaybackTab
									venues={allVenues} screenTypeOptions={screenTypeOptions} statusOptions={statusOptions} resolutionPresets={resolutionPresets}
									generating={generating} onAutoGenerateCode={handleAutoGenerateCode} onPresetChange={applyResolutionPreset} onVenuesLoaded={handleVenuesLoaded}
									width={Number(width)} height={Number(height)}
								/>
							),
						},
						{ key: 'specs', label: 'Hardware & Physical Specs', children: <ScreenPhysicalSpecsTab /> },
					]}
				/>
			</Form>
		</CustomModal>
	);
};

export default ScreenFormModal;
