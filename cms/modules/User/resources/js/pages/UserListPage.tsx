import React, { useCallback, useEffect, useMemo } from 'react';
import { Button } from 'antd';
import { PlusOutlined } from '@ant-design/icons';
import { ListLayout } from '@core/components/ListLayout';
import { defaultPagination } from '@core/configs/pagination';
import { useCrudHandlers } from '@core/hooks/useCrudHandlers';
import { usePermission } from '@core/hooks/usePermission';
import { useAppDispatch, useAppSelector } from '@core/store/hooks';
import { UserFormModal } from '../components/UserFormModal';
import { UserTable } from '../components/UserTable';
import { getUserFilterConfigs } from '../configs/userFilterConfigs';
import { fetchAllPermissions } from '../store/permissionThunk';
import { fetchAllRoles } from '../store/roleThunk';
import { closeUserModal, openCreateUserModal, openEditUserModal, setUserFilters, setUserPagination } from '../store/userSlice';
import { createUser, deleteUser, fetchUsers, sendUserResetPassword, updateUser } from '../store/userThunk';
import type { UserFilterParams, UserFormData, UserItem } from '../types/user';

export const UserListPage: React.FC = () => {
	const dispatch = useAppDispatch();
	const { user: currentUser, isSuperAdmin, hasPermission } = usePermission();
	const { users, loading, submitting, filters, pagination, modalOpen, editingUser } = useAppSelector((state) => state.user);
	const roles = useAppSelector((state) => state.role.allRoles);
	const permissions = useAppSelector((state) => state.permission.allPermissions);
	const [canCreate, canEdit, canDelete] = [hasPermission('user.create'), hasPermission('user.edit'), hasPermission('user.delete')];

	const loadUsers = useCallback(() => {
		dispatch(
			fetchUsers({
				...filters,
				page: pagination.current,
				per_page: pagination.pageSize,
			}),
		);
	}, [dispatch, filters, pagination.current, pagination.pageSize]);

	useEffect(() => {
		dispatch(fetchAllRoles());
		dispatch(fetchAllPermissions());
	}, [dispatch]);

	useEffect(() => {
		loadUsers();
	}, [loadUsers]);

	const handleFilterChange = (activeFilters: Record<string, unknown>) => {
		dispatch(setUserFilters(activeFilters as UserFilterParams));
	};

	const {
		handleSave: handleCreateOrUpdate,
		handleDelete,
		run,
	} = useCrudHandlers<UserItem, UserFormData>({
		entityName: 'User',
		editingItem: editingUser,
		createThunk: createUser,
		updateThunk: updateUser,
		deleteThunk: deleteUser,
		onSaved: loadUsers,
		onDeleted: loadUsers,
	});

	const handleResetPassword = (id: number) => run(sendUserResetPassword(id), 'Password reset email sent successfully.', 'Failed to send password reset email.');

	const filterConfigs = useMemo(() => getUserFilterConfigs(roles), [roles]);

	return (
		<ListLayout
			title="User Management"
			description="Manage platform user accounts, role assignments, and direct module permissions"
			extraActions={
				canCreate ? (
					<Button type="primary" icon={<PlusOutlined />} onClick={() => dispatch(openCreateUserModal())}>
						Add User
					</Button>
				) : undefined
			}
			filters={filterConfigs}
			onFilterChange={handleFilterChange}
		>
			<UserTable
				users={users}
				currentUser={currentUser}
				isSuperAdmin={isSuperAdmin}
				canEdit={canEdit}
				canDelete={canDelete}
				loading={loading}
				pagination={pagination}
				onTableChange={(p) => dispatch(setUserPagination({ current: p.current || 1, pageSize: p.pageSize || defaultPagination.pageSize }))}
				onEdit={(u) => dispatch(openEditUserModal(u))}
				onDelete={handleDelete}
				onResetPassword={handleResetPassword}
			/>

			<UserFormModal
				open={modalOpen}
				editingUser={editingUser}
				roles={roles}
				permissions={permissions}
				isSuperAdmin={isSuperAdmin}
				submitting={submitting}
				onCancel={() => dispatch(closeUserModal())}
				onSubmit={handleCreateOrUpdate}
			/>
		</ListLayout>
	);
};

export default UserListPage;
