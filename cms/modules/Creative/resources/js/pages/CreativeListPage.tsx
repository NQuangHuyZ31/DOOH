import React, { useEffect, useState, useCallback, useMemo } from 'react';
import { Button, Space } from 'antd';
import { PlusOutlined, CheckCircleOutlined } from '@ant-design/icons';
import { ListLayout } from '@core/components/ListLayout';
import { Table } from '@core/components/Table';
import { useCrudHandlers } from '@core/hooks/useCrudHandlers';
import { usePermission } from '@core/hooks/usePermission';
import { useAppDispatch, useAppSelector } from '@core/store/hooks';
import { UREKA_COLORS } from '@core/configs/theme';
import { fetchCreatives, createCreative, updateCreative, deleteCreative, reviewCreative, createBatchCreatives, batchReviewCreatives } from '../store/creativeThunk';
import { setCreativeFilters, setCreativePagination } from '../store/creativeSlice';
import { getCreativeColumns } from '../configs/creativeColumns';
import { getCreativeFilterConfigs } from '../configs/creativeFilterConfigs';
import { CreativeFormModal } from '../components/CreativeFormModal';
import { CreativePreviewModal } from '../components/CreativePreviewModal';
import type { CreativeItem, CreativeFormData, CreativeReviewPayload } from '../types/creative';

type ActiveModal = { type: 'form'; item: CreativeItem | null } | { type: 'preview'; item: CreativeItem } | null;

export const CreativeListPage: React.FC = () => {
	const dispatch = useAppDispatch();
	const { creatives, pagination, filters, loading, submitting } = useAppSelector((state) => state.creative);
	const metadata = useAppSelector((state) => state.metadata.data);
	const { hasPermission } = usePermission();
	const [canUpload, canEdit, canDelete, canReview] = [hasPermission('creative.upload'), hasPermission('creative.edit'), hasPermission('creative.delete'), hasPermission('creative.approve')];
	const [modal, setModal] = useState<ActiveModal>(null);
	const [selectedRowKeys, setSelectedRowKeys] = useState<React.Key[]>([]);

	const loadData = useCallback(() => {
		dispatch(fetchCreatives({ ...filters, page: pagination.current, per_page: pagination.pageSize }));
	}, [dispatch, filters, pagination.current, pagination.pageSize]);

	useEffect(() => {
		loadData();
	}, [loadData]);

	const { handleDelete, run } = useCrudHandlers<CreativeItem, CreativeFormData>({
		entityName: 'Creative',
		editingItem: modal?.item ?? null,
		createThunk: createCreative,
		updateThunk: updateCreative,
		deleteThunk: deleteCreative,
		onDeleted: loadData,
	});

	const handleSave = (items: CreativeFormData[]) => {
		const onDone = () => {
			setModal(null);
			loadData();
		};
		if (modal?.type === 'form' && modal.item) return run(updateCreative({ id: modal.item.id, payload: items[0] }), 'Creative asset updated successfully.', 'Failed to save creatives.', onDone);
		if (items.length === 1) return run(createCreative(items[0]), 'Creative registered successfully.', 'Failed to save creatives.', onDone);
		return run(createBatchCreatives(items), `${items.length} creatives uploaded successfully.`, 'Failed to save creatives.', onDone);
	};

	const handleReview = (id: number, payload: CreativeReviewPayload) =>
		run(reviewCreative({ id, payload }), `Creative status updated to ${payload.status}.`, 'Failed to update creative status.', () => {
			setModal(null);
			loadData();
		});

	const handleBatchApprove = () => {
		if (selectedRowKeys.length === 0) return;
		return run(batchReviewCreatives({ ids: selectedRowKeys as number[], payload: { status: 'approved' } }), `Approved ${selectedRowKeys.length} creative(s).`, 'Failed to batch approve creatives.', () => {
			setSelectedRowKeys([]);
			loadData();
		});
	};

	const columns = useMemo(
		() =>
			getCreativeColumns({
				typeOptions: metadata?.enums?.creative_types || [],
				canEdit,
				canDelete,
				onPreview: (item) => setModal({ type: 'preview', item }),
				onEdit: (item) => setModal({ type: 'form', item }),
				onDelete: handleDelete,
			}),
		[metadata, canEdit, canDelete, handleDelete],
	);

	const filterConfigs = useMemo(() => getCreativeFilterConfigs(metadata?.enums?.creative_types || [], metadata?.statuses?.creative || []), [metadata]);

	const rowSelection = canReview ? { selectedRowKeys, onChange: (keys: React.Key[]) => setSelectedRowKeys(keys), getCheckboxProps: (r: CreativeItem) => ({ disabled: r.status !== 'pending_review' }) } : undefined;

	const paginationConfig = {
		current: pagination.current,
		pageSize: pagination.pageSize,
		total: pagination.total,
		showSizeChanger: true,
		onChange: (page: number, pageSize: number) => dispatch(setCreativePagination({ current: page, pageSize })),
	};

	return (
		<ListLayout
			title="Creative Assets"
			description="Upload, validate, preview, and review multi-format DOOH media creatives."
			filters={filterConfigs}
			onFilterChange={(values) => dispatch(setCreativeFilters(values))}
			extraActions={
				<Space>
					{canReview && selectedRowKeys.length > 0 && (
						<Button type="primary" style={{ background: UREKA_COLORS.success }} icon={<CheckCircleOutlined />} onClick={handleBatchApprove}>
							{`Approve (${selectedRowKeys.length})`}
						</Button>
					)}
					{canUpload && (
						<Button type="primary" icon={<PlusOutlined />} onClick={() => setModal({ type: 'form', item: null })}>
							Upload Creatives
						</Button>
					)}
				</Space>
			}
		>
			<Table rowKey="id" columns={columns} dataSource={creatives} loading={loading} rowSelection={rowSelection} pagination={paginationConfig} />
			<CreativeFormModal open={modal?.type === 'form'} initialValues={modal?.type === 'form' ? modal.item : null} submitting={submitting} onCancel={() => setModal(null)} onSave={handleSave} />
			<CreativePreviewModal open={modal?.type === 'preview'} creative={modal?.type === 'preview' ? modal.item : null} submitting={submitting} onCancel={() => setModal(null)} onReview={handleReview} />
		</ListLayout>
	);
};

export default CreativeListPage;
