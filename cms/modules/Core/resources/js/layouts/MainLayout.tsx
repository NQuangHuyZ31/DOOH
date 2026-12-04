import React, { useState } from 'react';
import { Grid, Layout } from 'antd';
import { AppSidebar } from './components/AppSidebar';
import { AppHeader } from './components/AppHeader';

const { Content } = Layout;

export interface MainLayoutProps {
	children: React.ReactNode;
}

export const MainLayout: React.FC<MainLayoutProps> = ({ children }) => {
	const [collapsed, setCollapsed] = useState(false);
	const [mobileOpen, setMobileOpen] = useState(false);
	const screens = Grid.useBreakpoint();
	const hasScreens = Object.keys(screens).length > 0;
	const isMobile = hasScreens && !screens.lg;
	const isCompact = hasScreens && !screens.md;

	return (
		<Layout style={{ height: '100dvh', maxHeight: '100dvh', overflow: 'hidden' }}>
			<AppSidebar collapsed={collapsed} onCollapse={setCollapsed} isMobile={isMobile} mobileOpen={mobileOpen} onMobileClose={() => setMobileOpen(false)} />
			<Layout style={{ display: 'flex', flexDirection: 'column', height: '100dvh', minWidth: 0, overflow: 'hidden' }}>
				<AppHeader isMobile={isMobile} onOpenMenu={() => setMobileOpen(true)} />
				<Content style={{ margin: 0, padding: isCompact ? 12 : 24, background: '#f5f5f5', flex: 1, overflowY: 'auto', overflowX: 'hidden' }}>{children}</Content>
			</Layout>
		</Layout>
	);
};

export default MainLayout;
