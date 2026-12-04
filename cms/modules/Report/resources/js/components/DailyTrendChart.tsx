import React, { useState } from 'react';
import { Card, Empty, Segmented, Space, Tag, theme, Tooltip, Typography } from 'antd';
import { UREKA_COLORS } from '@core/configs/theme';
import type { DailyTrendPoint, HourlyTrendPoint } from '../types/report';

interface DailyTrendChartProps {
	dailyData: DailyTrendPoint[];
	hourlyData: HourlyTrendPoint[];
	loading: boolean;
}

export const DailyTrendChart: React.FC<DailyTrendChartProps> = ({ dailyData, hourlyData, loading }) => {
	const [mode, setMode] = useState<'daily' | 'hourly'>('daily');
	const { token } = theme.useToken();

	const points =
		mode === 'daily'
			? dailyData.map((d) => ({ key: d.date, shortLabel: d.date.slice(5), fullLabel: d.date, impressions: d.impressions, completes: d.completes, rate: d.completion_rate }))
			: hourlyData.map((h) => ({ key: String(h.hour), shortLabel: `${String(h.hour).padStart(2, '0')}h`, fullLabel: h.label, impressions: h.impressions, completes: h.completes, rate: h.completion_rate }));

	const maxVal = Math.max(1, ...points.map((p) => Math.max(p.impressions, p.completes)));
	const hasAnyActivity = points.some((p) => p.impressions > 0 || p.completes > 0);
	const barWidth = mode === 'hourly' ? 8 : 16;

	return (
		<Card
			size="small"
			loading={loading}
			title={mode === 'daily' ? 'Daily Delivery Trend (Impressions vs Completes)' : 'Hourly Delivery Distribution (00h–23h)'}
			styles={{ header: { flexWrap: 'wrap', gap: 8 } }}
			extra={
				<Space wrap size={8}>
					<Tag color="magenta" style={{ margin: 0 }}>
						Impressions
					</Tag>
					<Tag color="success" style={{ margin: 0 }}>
						Completes
					</Tag>
					<Segmented
						size="small"
						value={mode}
						onChange={(val) => setMode(val as 'daily' | 'hourly')}
						options={[
							{ label: 'Daily', value: 'daily' },
							{ label: 'Hourly', value: 'hourly' },
						]}
					/>
				</Space>
			}
		>
			{points.length === 0 || !hasAnyActivity ? (
				<Empty image={Empty.PRESENTED_IMAGE_SIMPLE} description="No tracking data recorded in selected date range" style={{ margin: '12px 0' }} />
			) : (
				<div style={{ display: 'flex', alignItems: 'flex-end', gap: mode === 'hourly' ? 6 : 10, height: 180, padding: '12px 8px 4px', overflowX: 'auto' }}>
					{points.map((point) => {
						const impHeight = point.impressions > 0 ? Math.max(4, Math.round((point.impressions / maxVal) * 130)) : 2;
						const compHeight = point.completes > 0 ? Math.max(4, Math.round((point.completes / maxVal) * 130)) : 2;
						return (
							<Tooltip key={point.key} title={`${point.fullLabel} • IMP: ${point.impressions.toLocaleString()} • COMP: ${point.completes.toLocaleString()} (${point.rate}%)`}>
								<div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', minWidth: mode === 'hourly' ? 28 : 48, flex: 1 }}>
									<div style={{ display: 'flex', alignItems: 'flex-end', gap: 3, height: 136 }}>
										<div style={{ width: barWidth, height: impHeight, background: point.impressions > 0 ? UREKA_COLORS.primary : token.colorBorderSecondary, borderRadius: '3px 3px 0 0' }} />
										<div style={{ width: barWidth, height: compHeight, background: point.completes > 0 ? UREKA_COLORS.success : token.colorBorderSecondary, borderRadius: '3px 3px 0 0' }} />
									</div>
									<Typography.Text type="secondary" style={{ fontSize: 10, marginTop: 6 }}>
										{point.shortLabel}
									</Typography.Text>
								</div>
							</Tooltip>
						);
					})}
				</div>
			)}
		</Card>
	);
};

export default DailyTrendChart;
