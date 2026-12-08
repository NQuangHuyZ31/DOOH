import React, { useCallback, useEffect, useMemo } from 'react';
import { Button } from 'antd';
import { PlusOutlined } from '@ant-design/icons';
import { ListLayout } from '@core/components/ListLayout';
import { defaultPagination } from '@core/configs/pagination';
import { useCrudHandlers } from '@core/hooks/useCrudHandlers';
import { usePermission } from '@core/hooks/usePermission';
import { useAppDispatch, useAppSelector } from '@core/store/hooks';
import type { FilterFieldConfig } from '@core/types/filter';
import { RoleFormModal } from '../components/RoleFormModal';
import { RoleTable } from '../components/RoleTable';
import { fetchAllPermissions } from '../store/permissionThunk';
import { closeRoleModal, openCreateRoleModal, openEditRoleModal, setRoleFilters, setRolePagination } from '../store/roleSlice';
import { createRole, deleteRole, fetchRolesPaginated, updateRole } from '../store/roleThunk';
import type { RoleFilterParams, RoleFormData, RoleItem } from '../types/role';

export const RoleListPage: React.FC = () => {
	const dispatch = useAppDispatch();
	const { hasPermission } = usePermission();
	const canManage = hasPermission('user.roles');
	const { roles, loading, submitting, filters, pagination, modalOpen, editingRole } = useAppSelector((state) => state.role);
	const permissions = useAppSelector((state) => state.permission.allPermissions);

	const loadRoles = useCallback(() => {
		dispatch(fetchRolesPaginated({ ...filters, page: pagination.current, per_page: pagination.pageSize }));
	}, [dispatch, filters, pagination.current, pagination.pageSize]);

	useEffect(() => {
		dispatch(fetchAllPermissions());
	}, [dispatch]);

	useEffect(() => {
		loadRoles();
	}, [loadRoles]);

	const handleFilterChange = (activeFilters: Record<string, unknown>) => {
		dispatch(setRoleFilters(activeFilters as RoleFilterParams));
	};

	const { handleSave: handleCreateOrUpdate, handleDelete } = useCrudHandlers<RoleItem, RoleFormData>({
		entityName: 'Role',
		editingItem: editingRole,
		createThunk: createRole,
		updateThunk: updateRole,
		deleteThunk: deleteRole,
		onSaved: loadRoles,
		onDeleted: loadRoles,
	});

	const filterConfigs: FilterFieldConfig[] = useMemo(
		() => [
			{
				name: 'search',
				type: 'search',
				placeholder: 'Search by role name or description...',
				width: 300,
			},
		],
		[],
	);

	return (
		<ListLayout
			title="Role Management"
			description="Configure platform roles, assign permissions across modules, and manage user authorization levels"
			extraActions={
				canManage ? (
					<Button type="primary" icon={<PlusOutlined />} onClick={() => dispatch(openCreateRoleModal())}>
						Add Role
					</Button>
				) : undefined
			}
			filters={filterConfigs}
			onFilterChange={handleFilterChange}
		>
			<RoleTable
				roles={roles}
				canManage={canManage}
				loading={loading}
				pagination={pagination}
				onTableChange={(p) => dispatch(setRolePagination({ current: p.current || 1, pageSize: p.pageSize || defaultPagination.pageSize }))}
				onEdit={(r) => dispatch(openEditRoleModal(r))}
				onDelete={handleDelete}
			/>

			<RoleFormModal open={modalOpen} editingRole={editingRole} permissions={permissions} submitting={submitting} onCancel={() => dispatch(closeRoleModal())} onSubmit={handleCreateOrUpdate} />
		</ListLayout>
	);
};

export default RoleListPage;
