import React from 'react';
import { Layout, Typography, Space, Button, Tag, Avatar, Grid, Tooltip } from 'antd';
import { BookOutlined, LogoutOutlined, MenuOutlined, UserOutlined } from '@ant-design/icons';
import { useNavigate } from 'react-router-dom';
import { UREKA_COLORS } from '@core/configs/theme';
import { getLoginRoutePath } from '@core/routes/registry';
import { useAppDispatch, useAppSelector } from '@core/store/hooks';
import { logout } from '@modules/Auth/resources/js/store/authThunk';

const { Header } = Layout;
const { Text } = Typography;

export interface AppHeaderProps {
	isMobile?: boolean;
	onOpenMenu?: () => void;
}

export const AppHeader: React.FC<AppHeaderProps> = ({ isMobile = false, onOpenMenu }) => {
	const navigate = useNavigate();
	const dispatch = useAppDispatch();
	const { user } = useAppSelector((state) => state.auth);
	const screens = Grid.useBreakpoint();
	const isCompact = Object.keys(screens).length > 0 && !screens.sm;

	const handleLogout = async () => {
		await dispatch(logout());
		navigate(getLoginRoutePath(), { replace: true });
	};

	return (
		<Header
			style={{
				background: '#fff',
				padding: isCompact ? '0 12px' : '0 24px',
				lineHeight: 'normal',
				display: 'flex',
				justifyContent: 'space-between',
				alignItems: 'center',
				gap: 8,
				flexShrink: 0,
				zIndex: 10,
				boxShadow: '0 1px 4px rgba(0, 0, 0, 0.05)',
			}}
		>
			<div style={{ display: 'flex', alignItems: 'center', gap: 8, minWidth: 0 }}>
				{isMobile && <Button type="text" icon={<MenuOutlined />} onClick={onOpenMenu} aria-label="Open menu" style={{ flexShrink: 0 }} />}
				<Text strong ellipsis style={{ lineHeight: 1.2 }}>
					{isCompact ? 'DOOH CMS' : 'DOOH Media Management Platform'}
				</Text>
			</div>
			<Space size={isCompact ? 'small' : 'middle'} style={{ flexShrink: 0 }}>
				<Tooltip title="System Documentation & Guide">
					<Button type="text" icon={<BookOutlined />} href="/docs" target="_blank" rel="noopener noreferrer" aria-label="Documentation">
						{!isCompact && 'Docs'}
					</Button>
				</Tooltip>
				<Space size="small">
					<Avatar size="small" icon={<UserOutlined />} style={{ backgroundColor: UREKA_COLORS.primary }} />
					{!isCompact && <Text strong>{user?.name || 'User'}</Text>}
					{!isCompact && user?.role && <Tag color="blue">{user.role}</Tag>}
				</Space>
				<Button type="text" icon={<LogoutOutlined />} onClick={handleLogout} aria-label="Logout">
					{!isCompact && 'Logout'}
				</Button>
			</Space>
		</Header>
	);
};

export default AppHeader;
