import React from 'react';
import { Tag, Tooltip, Typography } from 'antd';
import type { ColumnsType } from 'antd/es/table';
import type { TrackingLogItem } from '../types/log';

export const EVENT_TYPE_OPTIONS = [
	{ value: 'imp', label: 'IMP (Impression)' },
	{ value: 'complete', label: 'COMPLETE' },
];

export const logColumns: ColumnsType<TrackingLogItem> = [
	{
		title: 'Played At (UTC+7)',
		dataIndex: 'played_at',
		key: 'played_at',
		width: 170,
		render: (val: string) => (
			<Typography.Text code style={{ fontSize: 12 }}>
				{val}
			</Typography.Text>
		),
	},
	{
		title: 'Event',
		dataIndex: 'event_type',
		key: 'event_type',
		width: 110,
		render: (type: string) => <Tag color={type === 'complete' ? 'success' : 'magenta'}>{type.toUpperCase()}</Tag>,
	},
	{
		title: 'Line Item',
		key: 'line_item',
		render: (_, record) => (
			<div>
				<Typography.Text strong>{record.line_item_name}</Typography.Text>
				<div>
					<Typography.Text code style={{ fontSize: 11 }}>
						{record.line_item_code}
					</Typography.Text>
				</div>
			</div>
		),
	},
	{
		title: 'Screen / Venue',
		key: 'screen',
		render: (_, record) => (
			<div>
				<Typography.Text strong>{record.screen_name}</Typography.Text>
				<div>
					<Typography.Text type="secondary" style={{ fontSize: 11 }}>{`${record.screen_code} • ${record.venue_name}`}</Typography.Text>
				</div>
			</div>
		),
	},
	{
		title: 'Creative',
		key: 'creative',
		render: (_, record) =>
			record.creative_name ? (
				<div>
					<Typography.Text>{record.creative_name}</Typography.Text>
					{record.creative_type && (
						<div>
							<Tag color="purple" style={{ fontSize: 10, margin: 0 }}>
								{record.creative_type.toUpperCase()}
							</Tag>
						</div>
					)}
				</div>
			) : (
				<Typography.Text type="secondary">—</Typography.Text>
			),
	},
	{
		title: 'IP',
		dataIndex: 'ip',
		key: 'ip',
		width: 130,
		render: (ip: string) => (
			<Typography.Text type="secondary" style={{ fontSize: 12 }}>
				{ip || '—'}
			</Typography.Text>
		),
	},
	{
		title: 'Hash',
		dataIndex: 'client_hash',
		key: 'client_hash',
		width: 130,
		render: (hash: string) => (
			<Tooltip title={hash}>
				<Typography.Text code style={{ fontSize: 11 }}>
					{hash ? `${hash.slice(0, 10)}…` : '—'}
				</Typography.Text>
			</Tooltip>
		),
	},
];
