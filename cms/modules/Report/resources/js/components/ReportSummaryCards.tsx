import React from 'react';
import { Card, Col, Row, Statistic, Tag } from 'antd';
import { ArrowDownOutlined, ArrowUpOutlined, CheckCircleOutlined, DesktopOutlined, EyeOutlined, PercentageOutlined } from '@ant-design/icons';
import { UREKA_COLORS } from '@core/configs/theme';
import type { ReportSummary } from '../types/report';

interface ReportSummaryCardsProps {
	summary: ReportSummary | null;
	loading: boolean;
}

const renderGrowthTag = (value: number | null | undefined, suffix = '%') => {
	if (value === null || value === undefined) return null;
	const positive = value >= 0;
	return (
		<Tag color={positive ? 'success' : 'error'} style={{ marginTop: 6, fontSize: 11 }}>
			{positive ? <ArrowUpOutlined /> : <ArrowDownOutlined />} {`${positive ? '+' : ''}${value}${suffix} vs prev`}
		</Tag>
	);
};

export const ReportSummaryCards: React.FC<ReportSummaryCardsProps> = ({ summary, loading }) => (
	<Row gutter={[16, 16]}>
		<Col xs={24} sm={12} lg={6}>
			<Card size="small" loading={loading}>
				<Statistic title="Total Impressions (IMP)" value={summary?.total_impressions ?? 0} prefix={<EyeOutlined />} valueStyle={{ color: UREKA_COLORS.primary }} />
				{renderGrowthTag(summary?.impressions_growth_percent)}
			</Card>
		</Col>
		<Col xs={24} sm={12} lg={6}>
			<Card size="small" loading={loading}>
				<Statistic title="Total Completes (COMP)" value={summary?.total_completes ?? 0} prefix={<CheckCircleOutlined />} valueStyle={{ color: UREKA_COLORS.success }} />
				{renderGrowthTag(summary?.completes_growth_percent)}
			</Card>
		</Col>
		<Col xs={24} sm={12} lg={6}>
			<Card size="small" loading={loading}>
				<Statistic title="Completion Rate" value={summary?.completion_rate ?? 0} suffix="%" precision={1} prefix={<PercentageOutlined />} valueStyle={{ color: UREKA_COLORS.info }} />
				{renderGrowthTag(summary?.completion_rate_delta, 'pp')}
			</Card>
		</Col>
		<Col xs={24} sm={12} lg={6}>
			<Card size="small" loading={loading}>
				<Statistic title="Active Screens / Line Items" value={`${summary?.active_screens ?? 0} / ${summary?.active_line_items ?? 0}`} prefix={<DesktopOutlined />} valueStyle={{ color: UREKA_COLORS.purple }} />
			</Card>
		</Col>
	</Row>
);

export default ReportSummaryCards;
