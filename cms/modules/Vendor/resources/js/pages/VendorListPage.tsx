import React, { useEffect, useCallback, useMemo } from 'react';
import { Button, Space } from 'antd';
import { PlusOutlined, ReloadOutlined } from '@ant-design/icons';
import { ListLayout } from '@core/components/ListLayout';
import { Table } from '@core/components/Table';
import { useCrudHandlers } from '@core/hooks/useCrudHandlers';
import { useAppDispatch, useAppSelector } from '@core/store/hooks';
import { getVendorColumns } from '../configs/vendorColumns';
import { getVendorFilterConfigs } from '../configs/vendorFilterConfigs';
import { setFilters, setPagination, setFormModalOpen, setSelectedVendor, setKeyModalOpen } from '../store/vendorSlice';
import { fetchVendors, createVendor, updateVendor, deleteVendor, regenerateApiKey } from '../store/vendorThunk';
import { VendorFormModal } from '../components/VendorFormModal';
import { VendorApiKeyModal } from '../components/VendorApiKeyModal';
import type { VendorItem, VendorQueryParams } from '../types/vendor';

export const VendorListPage: React.FC = () => {
	const dispatch = useAppDispatch();
	const { vendors, pagination, filters, loading, submitting, selectedVendor, formModalOpen, keyModalOpen, generatedApiKey } = useAppSelector((state) => state.vendor);
	const statusOptions = useAppSelector((state) => state.metadata.data?.statuses?.vendor) ?? [];
	const filterConfigs = useMemo(() => getVendorFilterConfigs({ statusOptions }), [statusOptions]);

	const loadData = useCallback(() => {
		dispatch(fetchVendors({ ...filters, page: pagination.current || 1, per_page: pagination.pageSize || 15 }));
	}, [dispatch, filters, pagination.current, pagination.pageSize]);

	useEffect(() => {
		loadData();
	}, [loadData]);

	const { handleSave, handleDelete, run } = useCrudHandlers<VendorItem, Partial<VendorItem>>({
		entityName: 'Vendor',
		editingItem: selectedVendor,
		createThunk: createVendor,
		updateThunk: updateVendor,
		deleteThunk: deleteVendor,
		createSuccessMessage: 'Vendor registered successfully. Store the generated API key!',
	});

	const handleRegenerateKey = useCallback((item: VendorItem) => run(regenerateApiKey(item.id), 'API key regenerated successfully.', 'Failed to regenerate API key.'), [run]);

	const columns = useMemo(
		() =>
			getVendorColumns({
				onEdit: (item) => {
					dispatch(setSelectedVendor(item));
					dispatch(setFormModalOpen(true));
				},
				onDelete: handleDelete,
				onRegenerateKey: handleRegenerateKey,
			}),
		[dispatch, handleDelete, handleRegenerateKey],
	);

	return (
		<ListLayout
			title="Media Owners & Vendors"
			description="Manage media asset owners, revenue sharing agreements, and partner API ingestion keys."
			extraActions={
				<Space>
					<Button icon={<ReloadOutlined />} onClick={loadData}>
						Refresh
					</Button>
					<Button
						type="primary"
						icon={<PlusOutlined />}
						onClick={() => {
							dispatch(setSelectedVendor(null));
							dispatch(setFormModalOpen(true));
						}}
					>
						Add Vendor
					</Button>
				</Space>
			}
			filters={filterConfigs}
			onFilterChange={(newFilters) => dispatch(setFilters(newFilters as VendorQueryParams))}
		>
			<Table<VendorItem>
				columns={columns}
				dataSource={vendors}
				loading={loading}
				rowKey="id"
				pagination={{
					current: pagination.current,
					pageSize: pagination.pageSize,
					total: pagination.total,
					showSizeChanger: true,
					onChange: (page, pageSize) => dispatch(setPagination({ current: page, pageSize })),
				}}
			/>
			<VendorFormModal open={formModalOpen} initialValues={selectedVendor} loading={submitting} onCancel={() => dispatch(setFormModalOpen(false))} onSubmit={handleSave} />
			<VendorApiKeyModal open={keyModalOpen} apiKey={generatedApiKey} onClose={() => dispatch(setKeyModalOpen(false))} />
		</ListLayout>
	);
};

export default VendorListPage;
