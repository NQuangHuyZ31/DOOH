import React from 'react';
import type { ColumnsType } from 'antd/es/table';
import { Avatar, Button, Popconfirm, Space, Tag, Tooltip, Typography } from 'antd';
import { DeleteOutlined, EditOutlined, KeyOutlined, UserOutlined } from '@ant-design/icons';
import { UREKA_COLORS } from '@core/configs/theme';
import type { UserItem } from '../types/user';
import { ROLE_COLORS } from '../utils/userHelpers';

const { Text } = Typography;

export const getUserColumns = (
	currentUser: { id: number } | null | undefined,
	onEdit: (user: UserItem) => void,
	onDelete: (id: number) => void,
	onResetPassword: (id: number) => void,
	access: { isSuperAdmin?: boolean; canEdit?: boolean; canDelete?: boolean } = {},
): ColumnsType<UserItem> => {
	const { isSuperAdmin = false, canEdit = true, canDelete = true } = access;
	const columns: ColumnsType<UserItem> = [
	{
		title: 'User',
		dataIndex: 'name',
		key: 'name',
		render: (_: unknown, record: UserItem) => (
			<Space direction="horizontal" size="middle">
				<Avatar icon={<UserOutlined />} style={{ backgroundColor: UREKA_COLORS.primary }} />
				<Space direction="vertical" size={0}>
					<Text strong>{record.name}</Text>
					<Text type="secondary" style={{ fontSize: 12 }}>
						{record.email}
					</Text>
				</Space>
			</Space>
		),
	},
	{
		title: 'Role',
		key: 'role',
		render: (_: unknown, record: UserItem) => {
			const roleName = typeof record.role === 'object' && record.role !== null ? record.role.name : typeof record.role === 'string' ? record.role : (record.roles?.[0] ?? 'none');

			const displayName = typeof record.role === 'object' && record.role !== null ? record.role.display_name || record.role.name : roleName;

			return <Tag color={ROLE_COLORS[roleName] || 'default'}>{displayName.toUpperCase()}</Tag>;
		},
	},
	{
		title: 'Permission Type',
		dataIndex: 'permission_type',
		key: 'permission_type',
		render: (type?: string) => <Tag color={type === 'direct' ? 'cyan' : 'purple'}>{type === 'direct' ? 'Direct Permissions' : 'Role-based'}</Tag>,
	},
	{
		title: 'Created At',
		dataIndex: 'created_at',
		key: 'created_at',
		render: (date?: string) => (date ? new Date(date).toLocaleDateString() : '-'),
	},
];

	if (canEdit || canDelete) {
		columns.push({
			title: 'Actions',
			key: 'actions',
			width: 170,
			align: 'center',
			render: (_: unknown, record: UserItem) => {
				const isCurrentUser = Boolean(currentUser?.id && record.id === currentUser.id);
				const roleName = typeof record.role === 'object' && record.role !== null ? record.role.name : typeof record.role === 'string' ? record.role : '';
				const isTargetSuperAdmin = roleName === 'super_admin' || Boolean(record.roles?.includes('super_admin'));
				const isAdminOrSuperAdmin = roleName === 'admin' || isTargetSuperAdmin || Boolean(record.roles?.includes('admin'));
				const isProtectedForActor = !isSuperAdmin && isTargetSuperAdmin;
				const isResetDisabled = isCurrentUser || isAdminOrSuperAdmin;
				const resetTooltip = isCurrentUser ? 'You cannot reset password for your own account' : isAdminOrSuperAdmin ? 'Cannot reset password for Admin or Super Admin accounts' : 'Send password reset email';
				const deleteDisabled = isCurrentUser || isProtectedForActor;
				const deleteTooltip = isCurrentUser ? 'You cannot delete your own account' : isProtectedForActor ? 'Only Super Admin can delete a Super Admin' : undefined;

				return (
					<Space size="small">
						{canEdit && (
							<>
								<Tooltip title={resetTooltip}>
									<span>
										<Popconfirm
											title="Reset Password"
											description={`Send a password reset email to ${record.name}?`}
											onConfirm={() => onResetPassword(record.id)}
											okText="Send Email"
											cancelText="Cancel"
											disabled={isResetDisabled}
										>
											<Button type="text" icon={<KeyOutlined style={{ color: isResetDisabled ? undefined : UREKA_COLORS.info }} />} size="small" disabled={isResetDisabled} />
										</Popconfirm>
									</span>
								</Tooltip>
								<Tooltip title={isProtectedForActor ? 'Only Super Admin can edit a Super Admin' : undefined}>
									<span>
										<Button type="text" icon={<EditOutlined />} size="small" disabled={isProtectedForActor} onClick={() => onEdit(record)} />
									</span>
								</Tooltip>
							</>
						)}
						{canDelete && (
							<Tooltip title={deleteTooltip}>
								<span>
									<Popconfirm
										title="Delete user"
										description={`Are you sure you want to delete ${record.name}?`}
										onConfirm={() => onDelete(record.id)}
										okText="Yes"
										cancelText="No"
										okButtonProps={{ danger: true }}
										disabled={deleteDisabled}
									>
										<Button type="text" danger icon={<DeleteOutlined />} size="small" disabled={deleteDisabled} />
									</Popconfirm>
								</span>
							</Tooltip>
						)}
					</Space>
				);
			},
		});
	}

	return columns;
};
