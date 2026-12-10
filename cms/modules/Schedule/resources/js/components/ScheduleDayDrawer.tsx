import React from 'react';
import { Card, Drawer, Empty, Grid, Space, Typography, theme } from 'antd';
import { StatusTag } from '@core/components/StatusTag';
import { UREKA_COLORS } from '@core/configs/theme';
import type { ScheduleDrawerState, ScheduleScreen } from '../types/schedule';
import { getActiveItemsOnDate } from '../utils/scheduleHelpers';

interface ScheduleDayDrawerProps {
	drawer: ScheduleDrawerState | null;
	screens: ScheduleScreen[];
	onClose: () => void;
}

export const ScheduleDayDrawer: React.FC<ScheduleDayDrawerProps> = ({ drawer, screens, onClose }) => {
	const { token } = theme.useToken();
	const bp = Grid.useBreakpoint();
	const isMobile = Object.keys(bp).length > 0 && !bp.md;
	const activeScreens = drawer
		? screens
				.filter((s) => !drawer.screenId || s.id === drawer.screenId)
				.map((screen) => ({ screen, items: getActiveItemsOnDate(screen, drawer.date) }))
				.filter((entry) => entry.items.length > 0)
		: [];

	const title = drawer ? (drawer.screenId && activeScreens[0] ? `${activeScreens[0].screen.code} • ${drawer.date}` : `Playback Schedule • ${drawer.date}`) : 'Playback Schedule';

	return (
		<Drawer open={Boolean(drawer)} title={title} width={isMobile ? '100%' : 480} onClose={onClose}>
			{activeScreens.length === 0 ? (
				<Empty description="No active line items scheduled on this date." style={{ marginTop: 48 }} />
			) : (
				<Space direction="vertical" size="middle" style={{ width: '100%' }}>
					{activeScreens.map(({ screen, items }) => (
						<Card key={screen.id} size="small" style={{ background: token.colorFillAlter }} title={`${screen.code} — ${screen.name}`} extra={<Typography.Text type="secondary">{items.length} LI</Typography.Text>}>
							<Typography.Text type="secondary" style={{ display: 'block', fontSize: 12, marginBottom: 8 }}>
								{screen.venue_name} • Hours: {screen.operating_hours}
							</Typography.Text>
							<Space direction="vertical" size="small" style={{ width: '100%' }}>
								{items.map((item) => (
									<div
										key={item.id}
										style={{ background: token.colorBgContainer, border: `1px solid ${token.colorBorderSecondary}`, borderLeft: `3px solid ${UREKA_COLORS.primary}`, borderRadius: 6, padding: '8px 12px' }}
									>
										<div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 8 }}>
											<Typography.Text strong style={{ fontSize: 13 }}>
												{item.code} — {item.name}
											</Typography.Text>
											<StatusTag status={item.status} />
										</div>
										<Typography.Text type="secondary" style={{ display: 'block', fontSize: 12, marginTop: 2 }}>
											Campaign: {item.campaign_name} • {item.start_date} → {item.end_date}
										</Typography.Text>
									</div>
								))}
							</Space>
						</Card>
					))}
				</Space>
			)}
		</Drawer>
	);
};

export default ScheduleDayDrawer;
