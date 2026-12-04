import React, { useState } from 'react';
import { Grid, Layout } from 'antd';
import { AppSidebar } from './components/AppSidebar';
import { AppHeader } from './components/AppHeader';

const { Content } = Layout;

export interface MainLayoutProps {
	children: React.ReactNode;
}

const MOBILE_PICKER_STYLE = `
	@media (max-width: 767px) {
		.ant-picker-dropdown { max-width: calc(100vw - 16px) !important; }
		.ant-picker-dropdown .ant-picker-panel-layout { flex-direction: column !important; max-width: 100% !important; max-height: 72dvh; overflow-y: auto; }
		.ant-picker-dropdown .ant-picker-presets { max-width: 100% !important; min-width: 0 !important; height: auto !important; max-height: none !important; overflow: visible !important; border-inline-end: none !important; border-bottom: 1px solid #f0f0f0; }
		.ant-picker-dropdown .ant-picker-presets ul { display: flex !important; flex-wrap: wrap; gap: 6px; padding: 8px 10px !important; height: auto !important; max-height: none !important; overflow: visible !important; }
		.ant-picker-dropdown .ant-picker-presets ul li { width: auto !important; margin: 0 !important; padding: 2px 8px !important; border-radius: 4px; background: #f5f5f5; font-size: 12px; line-height: 22px; }
		.ant-picker-dropdown .ant-picker-panels { flex-direction: column !important; width: 100% !important; }
		.ant-picker-dropdown .ant-picker-panel, .ant-picker-dropdown .ant-picker-date-panel, .ant-picker-dropdown .ant-picker-content { width: 100% !important; }
	}
`;

export const MainLayout: React.FC<MainLayoutProps> = ({ children }) => {
	const [collapsed, setCollapsed] = useState(false);
	const [mobileOpen, setMobileOpen] = useState(false);
	const screens = Grid.useBreakpoint();
	const hasScreens = Object.keys(screens).length > 0;
	const isMobile = hasScreens && !screens.lg;
	const isCompact = hasScreens && !screens.md;

	return (
		<Layout style={{ height: '100dvh', maxHeight: '100dvh', overflow: 'hidden' }}>
			<style>{MOBILE_PICKER_STYLE}</style>
			<AppSidebar collapsed={collapsed} onCollapse={setCollapsed} isMobile={isMobile} mobileOpen={mobileOpen} onMobileClose={() => setMobileOpen(false)} />
			<Layout style={{ display: 'flex', flexDirection: 'column', height: '100dvh', minWidth: 0, overflow: 'hidden' }}>
				<AppHeader isMobile={isMobile} onOpenMenu={() => setMobileOpen(true)} />
				<Content style={{ margin: 0, padding: isCompact ? 12 : 24, background: '#f5f5f5', flex: 1, overflowY: 'auto', overflowX: 'hidden' }}>{children}</Content>
			</Layout>
		</Layout>
	);
};

export default MainLayout;
