import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { Drawer, Layout, Menu, Typography } from 'antd';
import { useLocation, useNavigate } from 'react-router-dom';
import { UREKA_COLORS } from '@core/configs/theme';
import { useMenuRoutes } from '@core/routes/registry';
import { buildSidebarMenuItems, resolveActiveMenuKeys } from './sidebarMenuBuilder';

const { Sider } = Layout;
const { Title } = Typography;

const SUBMENU_ACTIVE_STYLE = `
	.ant-menu-dark .ant-menu-submenu.ant-menu-submenu-title-selected > .ant-menu-submenu-title {
		background-color: ${UREKA_COLORS.primary} !important;
		color: #ffffff !important;
	}
	.ant-menu-dark .ant-menu-submenu.ant-menu-submenu-title-selected > .ant-menu-submenu-title:hover {
		background-color: ${UREKA_COLORS.primaryHover} !important;
	}
`;

export interface AppSidebarProps {
	collapsed: boolean;
	onCollapse: (collapsed: boolean) => void;
	isMobile?: boolean;
	mobileOpen?: boolean;
	onMobileClose?: () => void;
}

export const AppSidebar: React.FC<AppSidebarProps> = ({ collapsed, onCollapse, isMobile = false, mobileOpen = false, onMobileClose }) => {
	const location = useLocation();
	const navigate = useNavigate();
	const menuRoutes = useMenuRoutes();

	const handleNavigate = useCallback(
		(path: string) => {
			if (path.startsWith('/') && location.pathname !== path) {
				navigate(path);
			}
			if (isMobile) {
				onMobileClose?.();
			}
		},
		[location.pathname, navigate, isMobile, onMobileClose],
	);

	const menuItems = useMemo(() => buildSidebarMenuItems(menuRoutes, handleNavigate, location.pathname), [menuRoutes, handleNavigate, location.pathname]);
	const { selectedKeys, defaultOpenKeys } = useMemo(() => resolveActiveMenuKeys(menuRoutes, location.pathname), [menuRoutes, location.pathname]);
	const [openKeys, setOpenKeys] = useState<string[]>(defaultOpenKeys);

	useEffect(() => {
		if ((!collapsed || isMobile) && defaultOpenKeys.length > 0) {
			setOpenKeys((prev) => Array.from(new Set([...prev, ...defaultOpenKeys])));
		}
	}, [collapsed, isMobile, defaultOpenKeys]);

	const showCompactLogo = !isMobile && collapsed;
	const sidebarContent = (
		<>
			<style>{SUBMENU_ACTIVE_STYLE}</style>
			<div style={{ padding: 16, textAlign: 'center' }}>
				<Title level={4} style={{ color: '#fff', margin: 0, letterSpacing: -0.3 }}>
					{showCompactLogo ? (
						<span style={{ color: UREKA_COLORS.primary }}>D</span>
					) : (
						<>
							<span style={{ color: UREKA_COLORS.primary }}>Dooh</span> <span style={{ fontWeight: 600, fontSize: 13, letterSpacing: 2 }}>ureka media</span>
						</>
					)}
				</Title>
			</div>
			<Menu theme="dark" mode="inline" selectedKeys={selectedKeys} openKeys={showCompactLogo ? undefined : openKeys} onOpenChange={setOpenKeys} items={menuItems} onClick={({ key }) => handleNavigate(key)} />
		</>
	);

	if (isMobile) {
		return (
			<Drawer placement="left" open={mobileOpen} onClose={onMobileClose} width={240} closable={false} styles={{ body: { padding: 0, background: UREKA_COLORS.siderBg } }}>
				{sidebarContent}
			</Drawer>
		);
	}

	return (
		<Sider collapsible collapsed={collapsed} onCollapse={onCollapse} width={220} style={{ height: '100dvh', overflowY: 'auto', overflowX: 'hidden', position: 'sticky', top: 0, left: 0 }}>
			{sidebarContent}
		</Sider>
	);
};

export default AppSidebar;
