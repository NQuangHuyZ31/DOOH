import React, { useEffect, useCallback, useMemo } from 'react';
import { Button, Space } from 'antd';
import { PlusOutlined, ReloadOutlined } from '@ant-design/icons';
import { DynamicFilterBar } from '@core/components/DynamicFilterBar';
import { Table } from '@core/components/Table';
import { defaultPagination } from '@core/configs/pagination';
import { useCrudHandlers } from '@core/hooks/useCrudHandlers';
import { usePermission } from '@core/hooks/usePermission';
import { useAppDispatch, useAppSelector } from '@core/store/hooks';
import { getCampaignColumns } from '../configs/campaignColumns';
import { getCampaignFilterConfigs } from '../configs/deliveryFilterConfigs';
import { setCampaignFilters, setCampaignPagination, setCampaignModalOpen, setSelectedCampaign } from '../store/deliverySlice';
import { fetchCampaigns, createCampaign, updateCampaign, deleteCampaign } from '../store/deliveryThunk';
import { CampaignFormModal } from './CampaignFormModal';
import type { CampaignItem, DeliveryQueryParams } from '../types/delivery';

export const CampaignTab: React.FC = () => {
	const dispatch = useAppDispatch();
	const { hasPermission } = usePermission();
	const [canCreate, canEdit, canDelete] = [hasPermission('delivery.create'), hasPermission('delivery.edit'), hasPermission('delivery.delete')];
	const { campaigns, campaignPagination, campaignFilters, loading, submitting, selectedCampaign, campaignModalOpen } = useAppSelector((state) => state.delivery);
	const filterConfigs = useMemo(() => getCampaignFilterConfigs(), []);

	const loadData = useCallback(() => {
		dispatch(fetchCampaigns({ ...campaignFilters, page: campaignPagination.current || 1, per_page: campaignPagination.pageSize || defaultPagination.pageSize }));
	}, [dispatch, campaignFilters, campaignPagination.current, campaignPagination.pageSize]);

	useEffect(() => {
		loadData();
	}, [loadData]);

	const handleFilterChange = (filters: Record<string, unknown>) => {
		dispatch(setCampaignFilters(filters as DeliveryQueryParams));
	};

	const { handleSave, handleDelete } = useCrudHandlers<CampaignItem, Partial<CampaignItem>>({
		entityName: 'Campaign',
		editingItem: selectedCampaign,
		createThunk: createCampaign,
		updateThunk: updateCampaign,
		deleteThunk: deleteCampaign,
	});

	const columns = useMemo(
		() =>
			getCampaignColumns({
				canEdit,
				canDelete,
				onEdit: (item) => {
					dispatch(setSelectedCampaign(item));
					dispatch(setCampaignModalOpen(true));
				},
				onDelete: handleDelete,
			}),
		[dispatch, handleDelete, canEdit, canDelete],
	);

	return (
		<Space direction="vertical" size="middle" style={{ width: '100%', padding: '12px 0' }}>
			<div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 12 }}>
				<DynamicFilterBar filters={filterConfigs} onChange={handleFilterChange} />
				<Space>
					<Button icon={<ReloadOutlined />} onClick={loadData}>
						Refresh
					</Button>
					{canCreate && (
						<Button
							type="primary"
							icon={<PlusOutlined />}
							onClick={() => {
								dispatch(setSelectedCampaign(null));
								dispatch(setCampaignModalOpen(true));
							}}
						>
							Create Campaign
						</Button>
					)}
				</Space>
			</div>
			<Table<CampaignItem>
				columns={columns}
				dataSource={campaigns}
				loading={loading}
				rowKey="id"
				pagination={{
					current: campaignPagination.current,
					pageSize: campaignPagination.pageSize,
					total: campaignPagination.total,
					showSizeChanger: true,
					onChange: (page, pageSize) => dispatch(setCampaignPagination({ current: page, pageSize })),
				}}
			/>
			<CampaignFormModal open={campaignModalOpen} initialValues={selectedCampaign} loading={submitting} onCancel={() => dispatch(setCampaignModalOpen(false))} onSubmit={handleSave} />
		</Space>
	);
};

export default CampaignTab;
