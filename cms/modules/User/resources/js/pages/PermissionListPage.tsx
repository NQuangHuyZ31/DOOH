import React, { useCallback, useEffect, useMemo } from 'react';
import { Button } from 'antd';
import { PlusOutlined } from '@ant-design/icons';
import { ListLayout } from '@core/components/ListLayout';
import { defaultPagination } from '@core/configs/pagination';
import { useCrudHandlers } from '@core/hooks/useCrudHandlers';
import { usePermission } from '@core/hooks/usePermission';
import { useAppDispatch, useAppSelector } from '@core/store/hooks';
import type { FilterFieldConfig } from '@core/types/filter';
import { PermissionFormModal } from '../components/PermissionFormModal';
import { PermissionTable } from '../components/PermissionTable';
import { closePermissionModal, openCreatePermissionModal, openEditPermissionModal, setPermissionFilters, setPermissionPagination } from '../store/permissionSlice';
import { createPermission, deletePermission, fetchPermissionsPaginated, updatePermission } from '../store/permissionThunk';
import type { PermissionFilterParams, PermissionFormData, PermissionItem } from '../types/permission';

export const PermissionListPage: React.FC = () => {
	const dispatch = useAppDispatch();
	const { hasPermission } = usePermission();
	const canManage = hasPermission('user.permissions');
	const metadata = useAppSelector((state) => state.metadata.data);
	const { permissions, loading, submitting, filters, pagination, modalOpen, editingPermission } = useAppSelector((state) => state.permission);

	const moduleOptions = useMemo(() => {
		const raw = metadata?.enums?.modules || [];
		return [{ label: 'All Modules', value: '' }, ...raw];
	}, [metadata]);

	const loadPermissions = useCallback(() => {
		dispatch(fetchPermissionsPaginated({ ...filters, page: pagination.current, per_page: pagination.pageSize }));
	}, [dispatch, filters, pagination.current, pagination.pageSize]);

	useEffect(() => {
		loadPermissions();
	}, [loadPermissions]);

	const { handleSave: handleCreateOrUpdate, handleDelete } = useCrudHandlers<PermissionItem, PermissionFormData>({
		entityName: 'Permission',
		editingItem: editingPermission,
		createThunk: createPermission,
		updateThunk: updatePermission,
		deleteThunk: deletePermission,
		onSaved: loadPermissions,
		onDeleted: loadPermissions,
	});

	const filterConfigs: FilterFieldConfig[] = useMemo(
		() => [
			{ name: 'search', type: 'search', placeholder: 'Search by name or slug...', width: 280 },
			{ name: 'module', type: 'select', placeholder: 'Filter by Module', width: 170, options: moduleOptions },
		],
		[moduleOptions],
	);

	return (
		<ListLayout
			title="Permission Management"
			description="Define granular capabilities, review module actions, and control role-based access points"
			extraActions={
				canManage ? (
					<Button type="primary" icon={<PlusOutlined />} onClick={() => dispatch(openCreatePermissionModal())}>
						Add Permission
					</Button>
				) : undefined
			}
			filters={filterConfigs}
			onFilterChange={(f) => dispatch(setPermissionFilters(f as PermissionFilterParams))}
		>
			<PermissionTable
				permissions={permissions}
				canManage={canManage}
				loading={loading}
				pagination={pagination}
				onTableChange={(p) => dispatch(setPermissionPagination({ current: p.current || 1, pageSize: p.pageSize || defaultPagination.pageSize }))}
				onEdit={(perm) => dispatch(openEditPermissionModal(perm))}
				onDelete={handleDelete}
			/>

			<PermissionFormModal open={modalOpen} editingPermission={editingPermission} submitting={submitting} onCancel={() => dispatch(closePermissionModal())} onSubmit={handleCreateOrUpdate} />
		</ListLayout>
	);
};

export default PermissionListPage;
