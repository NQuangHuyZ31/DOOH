import React from 'react';
import { Progress, Tag, Typography } from 'antd';
import type { ColumnsType } from 'antd/es/table';
import { UREKA_COLORS } from '@core/configs/theme';
import type { ReportBreakdownRow, ReportGroupBy } from '../types/report';

const ENTITY_TITLES: Record<ReportGroupBy, { name: string; context: string }> = {
	line_item: { name: 'Line Item', context: 'Campaign' },
	campaign: { name: 'Campaign', context: 'Budget' },
	venue: { name: 'Venue', context: 'City / Type' },
	screen: { name: 'Screen', context: 'Venue' },
	city: { name: 'City / Province', context: 'Venues' },
	creative: { name: 'Creative', context: 'Format & Duration' },
};

export const REPORT_GROUP_TABS: Array<{ key: ReportGroupBy; label: string }> = [
	{ key: 'line_item', label: 'By Line Item' },
	{ key: 'campaign', label: 'By Campaign' },
	// { key: 'venue', label: 'By Venue' },
	{ key: 'screen', label: 'By Screen' },
	// { key: 'city', label: 'By City' },
	// { key: 'creative', label: 'By Creative' },
];

export const getReportBreakdownColumns = (groupBy: ReportGroupBy): ColumnsType<ReportBreakdownRow> => {
	const titles = ENTITY_TITLES[groupBy];
	const isDrillable = groupBy === 'campaign' || groupBy === 'venue';

	const base: ColumnsType<ReportBreakdownRow> = [
		{
			title: titles.name,
			dataIndex: 'name',
			key: 'name',
			render: (_, record) => (
				<div>
					<Typography.Text strong style={isDrillable ? { color: UREKA_COLORS.primary, cursor: 'pointer' } : undefined}>
						{record.name}
					</Typography.Text>
					<div>
						<Typography.Text code style={{ fontSize: 11 }}>
							{record.code}
						</Typography.Text>
					</div>
				</div>
			),
		},
		{
			title: titles.context,
			dataIndex: 'secondary_label',
			key: 'secondary_label',
			render: (val: string | null) => val || <Typography.Text type="secondary">—</Typography.Text>,
		},
		{
			title: 'Impressions',
			dataIndex: 'impressions',
			key: 'impressions',
			align: 'right',
			render: (val: number) => (
				<Typography.Text strong style={{ color: UREKA_COLORS.primary }}>
					{val.toLocaleString()}
				</Typography.Text>
			),
		},
		{
			title: 'Completes',
			dataIndex: 'completes',
			key: 'completes',
			align: 'right',
			render: (val: number) => <Typography.Text style={{ color: UREKA_COLORS.success }}>{val.toLocaleString()}</Typography.Text>,
		},
		{
			title: 'Completion Rate',
			dataIndex: 'completion_rate',
			key: 'completion_rate',
			align: 'right',
			render: (rate: number) => <Tag color={rate >= 80 ? 'success' : rate >= 50 ? 'warning' : 'error'}>{`${rate}%`}</Tag>,
		},
	];

	if (groupBy === 'line_item' || groupBy === 'campaign') {
		base.push({
			title: 'Target Progress',
			key: 'progress',
			width: 185,
			render: (_, record) =>
				record.target_impressions ? (
					<div>
						<Progress percent={record.progress_percent ?? 0} size="small" strokeColor={UREKA_COLORS.primary} />
						<Typography.Text type="secondary" style={{ fontSize: 11 }}>{`${record.impressions.toLocaleString()} / ${record.target_impressions.toLocaleString()}`}</Typography.Text>
					</div>
				) : (
					<Typography.Text type="secondary">—</Typography.Text>
				),
		});
	}

	if (groupBy === 'campaign') {
		base.push({
			title: 'Est. Spend',
			dataIndex: 'estimated_spend',
			key: 'estimated_spend',
			align: 'right',
			render: (val: number | null) => (val !== null ? <Typography.Text strong>{val.toLocaleString()}</Typography.Text> : <Typography.Text type="secondary">—</Typography.Text>),
		});
	}

	return base;
};
