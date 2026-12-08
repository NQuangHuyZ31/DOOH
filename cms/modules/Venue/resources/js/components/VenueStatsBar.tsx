import React from 'react';
import { Card, Col, Row, Statistic, theme } from 'antd';
import { ShopOutlined, DesktopOutlined, CheckCircleOutlined } from '@ant-design/icons';
import { UREKA_COLORS } from '@core/configs/theme';
import type { VenueItem, ScreenItem } from '../types/venue';

interface VenueStatsBarProps {
	venues: VenueItem[];
	screens: ScreenItem[];
	totalVenues?: number;
	totalScreens?: number;
}

export const VenueStatsBar: React.FC<VenueStatsBarProps> = ({ venues, screens, totalVenues, totalScreens }) => {
	const { token } = theme.useToken();
	const onlineScreens = screens.filter((s) => s.connectivity_status === 'online').length;
	const offlineScreens = screens.filter((s) => s.connectivity_status === 'offline').length;
	const totalTraffic = venues.reduce((sum, v) => sum + (v.daily_traffic || 0), 0);
	const cardStyle = { background: token.colorFillAlter };

	return (
		<Row gutter={[16, 16]} style={{ marginBottom: 16 }}>
			<Col xs={24} sm={12} md={6}>
				<Card size="small" variant="borderless" style={cardStyle}>
					<Statistic title="Total Venues" value={totalVenues ?? venues.length} prefix={<ShopOutlined style={{ color: UREKA_COLORS.purple }} />} />
				</Card>
			</Col>
			<Col xs={24} sm={12} md={6}>
				<Card size="small" variant="borderless" style={cardStyle}>
					<Statistic title="Total Screens" value={totalScreens ?? screens.length} prefix={<DesktopOutlined style={{ color: UREKA_COLORS.info }} />} />
				</Card>
			</Col>
			<Col xs={24} sm={12} md={6}>
				<Card size="small" variant="borderless" style={cardStyle}>
					<Statistic
						title="Online Edge Devices"
						value={onlineScreens}
						suffix={<span style={{ fontSize: 12, color: token.colorTextSecondary }}>/ {offlineScreens} offline</span>}
						valueStyle={{ color: UREKA_COLORS.success }}
						prefix={<CheckCircleOutlined />}
					/>
				</Card>
			</Col>
			<Col xs={24} sm={12} md={6}>
				<Card size="small" variant="borderless" style={cardStyle}>
					<Statistic title="Estimated Daily Traffic" value={totalTraffic} formatter={(val) => Number(val).toLocaleString()} prefix={<span style={{ fontSize: 14, color: UREKA_COLORS.primary, fontWeight: 'bold' }}>OTS</span>} />
				</Card>
			</Col>
		</Row>
	);
};

export default VenueStatsBar;
