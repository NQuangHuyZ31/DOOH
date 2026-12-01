import React, { useEffect, useState, useCallback, useMemo } from 'react';
import { Button, Space } from 'antd';
import { PlusOutlined, CheckCircleOutlined } from '@ant-design/icons';
import { ListLayout } from '@core/components/ListLayout';
import { Table } from '@core/components/Table';
import { useCrudHandlers } from '@core/hooks/useCrudHandlers';
import { useAppDispatch, useAppSelector } from '@core/store/hooks';
import { UREKA_COLORS } from '@core/configs/theme';
import { hasRole, isSuperAdmin } from '@core/utils/permission';
import { fetchCreatives, createCreative, updateCreative, deleteCreative, reviewCreative, createBatchCreatives, batchReviewCreatives } from '../store/creativeThunk';
import { setCreativeFilters, setCreativePagination } from '../store/creativeSlice';
import { getCreativeColumns } from '../configs/creativeColumns';
import { getCreativeFilterConfigs } from '../configs/creativeFilterConfigs';
import { CreativeFormModal } from '../components/CreativeFormModal';
import { CreativePreviewModal } from '../components/CreativePreviewModal';
import type { CreativeItem, CreativeFormData, CreativeReviewPayload } from '../types/creative';

export const CreativeListPage: React.FC = () => {
	const dispatch = useAppDispatch();
	const { creatives, pagination, filters, loading, submitting } = useAppSelector((state) => state.creative);
	const currentUser = useAppSelector((state) => state.auth.user);
	const metadata = useAppSelector((state) => state.metadata.data);
	const canReview = isSuperAdmin(currentUser) || hasRole(currentUser, ['admin', 'operator', 'ads_ops']);
	const [formModalOpen, setFormModalOpen] = useState(false);
	const [previewModalOpen, setPreviewModalOpen] = useState(false);
	const [selectedCreative, setSelectedCreative] = useState<CreativeItem | null>(null);
	const [selectedRowKeys, setSelectedRowKeys] = useState<React.Key[]>([]);

	const loadData = useCallback(() => {
		dispatch(fetchCreatives({ ...filters, page: pagination.current, per_page: pagination.pageSize }));
	}, [dispatch, filters, pagination.current, pagination.pageSize]);

	useEffect(() => {
		loadData();
	}, [loadData]);

	const { handleDelete, run } = useCrudHandlers<CreativeItem, CreativeFormData>({
		entityName: 'Creative',
		editingItem: selectedCreative,
		createThunk: createCreative,
		updateThunk: updateCreative,
		deleteThunk: deleteCreative,
		onDeleted: loadData,
	});

	const handleSave = (items: CreativeFormData[]) => {
		const onDone = () => {
			setFormModalOpen(false);
			loadData();
		};
		if (selectedCreative) return run(updateCreative({ id: selectedCreative.id, payload: items[0] }), 'Creative asset updated successfully.', 'Failed to save creatives.', onDone);
		if (items.length === 1) return run(createCreative(items[0]), 'Creative registered successfully.', 'Failed to save creatives.', onDone);
		return run(createBatchCreatives(items), `${items.length} creatives uploaded successfully.`, 'Failed to save creatives.', onDone);
	};

	const handleReview = (id: number, payload: CreativeReviewPayload) =>
		run(reviewCreative({ id, payload }), `Creative status updated to ${payload.status}.`, 'Failed to update creative status.', () => {
			setPreviewModalOpen(false);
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
				onPreview: (item) => {
					setSelectedCreative(item);
					setPreviewModalOpen(true);
				},
				onEdit: (item) => {
					setSelectedCreative(item);
					setFormModalOpen(true);
				},
				onDelete: handleDelete,
			}),
		[metadata, handleDelete],
	);

	const filterConfigs = useMemo(() => getCreativeFilterConfigs(metadata?.enums?.creative_types || [], metadata?.statuses?.creative || []), [metadata]);

	const rowSelection = canReview
		? {
				selectedRowKeys,
				onChange: (keys: React.Key[]) => setSelectedRowKeys(keys),
				getCheckboxProps: (r: CreativeItem) => ({ disabled: r.status !== 'pending_review' }),
			}
		: undefined;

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
					<Button
						type="primary"
						icon={<PlusOutlined />}
						onClick={() => {
							setSelectedCreative(null);
							setFormModalOpen(true);
						}}
					>
						Upload Creatives
					</Button>
				</Space>
			}
		>
			<Table rowKey="id" columns={columns} dataSource={creatives} loading={loading} rowSelection={rowSelection} pagination={paginationConfig} />
			<CreativeFormModal open={formModalOpen} initialValues={selectedCreative} submitting={submitting} onCancel={() => setFormModalOpen(false)} onSave={handleSave} />
			<CreativePreviewModal open={previewModalOpen} creative={selectedCreative} submitting={submitting} onCancel={() => setPreviewModalOpen(false)} onReview={handleReview} />
		</ListLayout>
	);
};

export default CreativeListPage;
