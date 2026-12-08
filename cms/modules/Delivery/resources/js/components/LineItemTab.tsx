import React, { useEffect, useCallback, useMemo, useState } from 'react';
import { Button, Space, message } from 'antd';
import { PlusOutlined, ReloadOutlined, EyeOutlined } from '@ant-design/icons';
import { DynamicFilterBar } from '@core/components/DynamicFilterBar';
import { RemoteSearchSelect } from '@core/components/RemoteSearchSelect';
import { Table } from '@core/components/Table';
import { defaultPagination } from '@core/configs/pagination';
import { useCrudHandlers } from '@core/hooks/useCrudHandlers';
import { usePermission } from '@core/hooks/usePermission';
import { useAppDispatch, useAppSelector } from '@core/store/hooks';
import { extractErrorMessage } from '@core/utils/error';
import type { ScreenItem } from '@modules/Venue/resources/js/types/venue';
import { getLineItemColumns } from '../configs/lineItemColumns';
import { getLineItemFilterConfigs } from '../configs/deliveryFilterConfigs';
import { setLineItemFilters, setLineItemPagination, setLineItemModalOpen, setSelectedLineItem, setPlaylistModalOpen } from '../store/deliverySlice';
import { fetchLineItems, createLineItem, updateLineItem, deleteLineItem, fetchPlaylistPreview } from '../store/deliveryThunk';
import { LineItemFormModal } from './LineItemFormModal';
import { PlaylistPreviewModal } from './PlaylistPreviewModal';
import type { CampaignItem, LineItem, DeliveryQueryParams } from '../types/delivery';

export const LineItemTab: React.FC = () => {
	const dispatch = useAppDispatch();
	const { hasPermission } = usePermission();
	const [canCreate, canEdit, canDelete] = [hasPermission('delivery.create'), hasPermission('delivery.edit'), hasPermission('delivery.delete')];
	const { lineItems, lineItemPagination, lineItemFilters, loading, submitting, selectedLineItem, lineItemModalOpen, playlistPreview, playlistModalOpen, playlistLoading } = useAppSelector((state) => state.delivery);
	const [previewScreenId, setPreviewScreenId] = useState<number | undefined>();

	const mapCampaign = useCallback((c: CampaignItem) => ({ label: c.name, value: c.id }), []);
	const filterConfigs = useMemo(
		() =>
			getLineItemFilterConfigs((val, onChange) => (
				<RemoteSearchSelect<CampaignItem>
					allowClear
					placeholder="Filter Campaign"
					style={{ width: '100%' }}
					endpoint="/delivery/campaign"
					mapOption={mapCampaign}
					value={val as number | undefined}
					onChange={(v) => onChange(v)}
				/>
			)),
		[mapCampaign],
	);

	const loadData = useCallback(() => {
		dispatch(fetchLineItems({ ...lineItemFilters, page: lineItemPagination.current || 1, per_page: lineItemPagination.pageSize || defaultPagination.pageSize }));
	}, [dispatch, lineItemFilters, lineItemPagination.current, lineItemPagination.pageSize]);

	useEffect(() => {
		loadData();
	}, [loadData]);

	const handleFilterChange = (filters: Record<string, unknown>) => {
		dispatch(setLineItemFilters(filters as DeliveryQueryParams));
	};

	const { handleSave, handleDelete } = useCrudHandlers<LineItem, Partial<LineItem> & { screen_ids?: number[]; creatives?: Array<{ id: number; weight: number }> }>({
		entityName: 'Line item',
		editingItem: selectedLineItem,
		createThunk: createLineItem,
		updateThunk: updateLineItem,
		deleteThunk: deleteLineItem,
	});

	const handlePreviewPlaylist = async () => {
		if (!previewScreenId) {
			message.warning('Please select a screen first.');
			return;
		}
		try {
			await dispatch(fetchPlaylistPreview({ screen_id: previewScreenId })).unwrap();
		} catch (err: unknown) {
			message.error(extractErrorMessage(err, 'Failed to generate preview.'));
		}
	};

	const columns = useMemo(
		() =>
			getLineItemColumns({
				canEdit,
				canDelete,
				onEdit: (item) => {
					dispatch(setSelectedLineItem(item));
					dispatch(setLineItemModalOpen(true));
				},
				onDelete: handleDelete,
			}),
		[dispatch, handleDelete, canEdit, canDelete],
	);

	const mapPreviewScreen = useCallback((s: ScreenItem) => ({ label: `${s.name} (${s.resolution_width}×${s.resolution_height} - ${s.orientation.toUpperCase()})`, value: s.id }), []);

	return (
		<Space direction="vertical" size="middle" style={{ width: '100%', padding: '12px 0' }}>
			<div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 12 }}>
				<DynamicFilterBar filters={filterConfigs} onChange={handleFilterChange} />
				<Space wrap>
					<Button icon={<ReloadOutlined />} onClick={loadData}>
						Refresh
					</Button>
					{canCreate && (
						<Button
							type="primary"
							icon={<PlusOutlined />}
							onClick={() => {
								dispatch(setSelectedLineItem(null));
								dispatch(setLineItemModalOpen(true));
							}}
						>
							Create Line Item
						</Button>
					)}
				</Space>
			</div>
			<div style={{ display: 'flex', alignItems: 'center', flexWrap: 'wrap', gap: 8 }}>
				<RemoteSearchSelect<ScreenItem>
					placeholder="Search screen to preview playlist"
					style={{ flex: '1 1 240px', maxWidth: 340, minWidth: 0 }}
					allowClear
					endpoint="/venue/screen"
					mapOption={mapPreviewScreen}
					value={previewScreenId}
					onChange={(val) => setPreviewScreenId(val as number | undefined)}
				/>
				<Button icon={<EyeOutlined />} onClick={handlePreviewPlaylist}>
					Preview Ad Loop
				</Button>
			</div>
			<Table<LineItem>
				columns={columns}
				dataSource={lineItems}
				loading={loading}
				rowKey="id"
				pagination={{
					current: lineItemPagination.current,
					pageSize: lineItemPagination.pageSize,
					total: lineItemPagination.total,
					showSizeChanger: true,
					onChange: (page, pageSize) => dispatch(setLineItemPagination({ current: page, pageSize })),
				}}
			/>
			<LineItemFormModal open={lineItemModalOpen} initialValues={selectedLineItem} loading={submitting} onCancel={() => dispatch(setLineItemModalOpen(false))} onSubmit={handleSave} />
			<PlaylistPreviewModal open={playlistModalOpen} data={playlistPreview} loading={playlistLoading} onClose={() => dispatch(setPlaylistModalOpen(false))} />
		</Space>
	);
};

export default LineItemTab;
