import React from 'react';
import { Space, Button, Popconfirm, Tag, Tooltip } from 'antd';
import { EditOutlined, DeleteOutlined, PlayCircleOutlined, KeyOutlined } from '@ant-design/icons';
import { StatusTag } from '@core/components/StatusTag';
import type { ScreenItem } from '../types/venue';

interface ScreenColumnActions {
	onEdit: (item: ScreenItem) => void;
	onDelete: (id: number) => void;
	onPreview: (item: ScreenItem) => void;
	onShowCredentials: (item: ScreenItem) => void;
}

const ORIENT_COLORS: Record<string, string> = { landscape: 'cyan', portrait: 'magenta', square: 'blue', ribbon: 'purple', custom: 'default' };

export const getScreenColumns = ({ onEdit, onDelete, onPreview, onShowCredentials }: ScreenColumnActions) => [
	{
		title: 'Screen Code',
		dataIndex: 'code',
		key: 'code',
		width: 210,
		render: (code: string) => <Tag color="purple" style={{ margin: 0 }}>{code}</Tag>,
	},
	{
		title: 'Screen / Venue',
		key: 'name_venue',
		width: 240,
		render: (_: unknown, record: ScreenItem) => (
			<div>
				<strong>{record.name}</strong>
				{record.venue && (
					<div style={{ fontSize: 12, color: '#8c8c8c' }}>
						Venue: {record.venue.name} ({record.venue.code})
					</div>
				)}
				{record.sub_location && <div style={{ fontSize: 11, color: '#bfbfbf' }}>Spot: {record.sub_location}</div>}
			</div>
		),
	},
	{
		title: 'Display Specs',
		key: 'specs',
		width: 160,
		render: (_: unknown, record: ScreenItem) => (
			<div>
				<Tag color={ORIENT_COLORS[record.orientation] || 'blue'}>
					{record.resolution_width} × {record.resolution_height}
				</Tag>
				<div style={{ fontSize: 11, color: '#8c8c8c', marginTop: 2 }}>
					{record.aspect_ratio || '16:9'} • {record.orientation}
				</div>
			</div>
		),
	},
	{
		title: 'Loop / Pacing',
		key: 'loop',
		width: 140,
		render: (_: unknown, record: ScreenItem) => (
			<span style={{ fontSize: 12 }}>
				{record.loop_duration_seconds ?? 120}s Loop ({record.default_slot_seconds ?? 15}s/slot)
			</span>
		),
	},
	{
		title: 'Connection',
		dataIndex: 'connectivity_status',
		key: 'connectivity_status',
		width: 145,
		render: (val: string, record: ScreenItem) => (
			<div>
				<StatusTag status={val || 'offline'} />
				{record.last_heartbeat_at && <div style={{ fontSize: 11, color: '#8c8c8c', marginTop: 2 }}>{record.last_heartbeat_at.slice(0, 16).replace('T', ' ')}</div>}
			</div>
		),
	},
	{
		title: 'Status',
		dataIndex: 'status',
		key: 'status',
		width: 120,
		render: (status: string, record: ScreenItem) => {
			const activeCount = record.active_line_items_count || 0;
			return (
				<Space direction="vertical" size={2}>
					<StatusTag status={status || 'active'} />
					{activeCount > 0 && <Tag color="blue" style={{ margin: 0, fontSize: 11 }}>{`In use (${activeCount})`}</Tag>}
				</Space>
			);
		},
	},
	{
		title: 'Actions',
		key: 'actions',
		width: 150,
		render: (_: unknown, record: ScreenItem) => {
			const activeCount = record.active_line_items_count || 0;
			return (
				<Space size="small">
					<Tooltip title="Open Edge Player Simulator">
						<Button type="link" size="small" icon={<PlayCircleOutlined />} onClick={() => onPreview(record)} />
					</Tooltip>
					<Tooltip title="Player Auth Key">
						<Button type="link" size="small" icon={<KeyOutlined />} onClick={() => onShowCredentials(record)} />
					</Tooltip>
					<Button type="link" size="small" icon={<EditOutlined />} onClick={() => onEdit(record)} />
					{activeCount > 0 ? (
						<Tooltip title={`Cannot delete: targeted by ${activeCount} active line item(s). Pause or detach it first.`}>
							<span>
								<Button type="link" size="small" danger disabled icon={<DeleteOutlined />} />
							</span>
						</Tooltip>
					) : (
						<Popconfirm title="Delete Screen" description="Delete this screen from delivery playlists?" onConfirm={() => onDelete(record.id)} okText="Yes" cancelText="No">
							<Button type="link" size="small" danger icon={<DeleteOutlined />} />
						</Popconfirm>
					)}
				</Space>
			);
		},
	},
];
