import React from 'react';
import { Space, Button, Popconfirm, Tag, Tooltip } from 'antd';
import { EditOutlined, DeleteOutlined } from '@ant-design/icons';
import { StatusTag } from '@core/components/StatusTag';
import { UREKA_COLORS } from '@core/configs/theme';
import { ORIENT_COLORS } from './deliveryFilterConfigs';
import type { LineItem } from '../types/delivery';

interface LineItemColumnActions {
	onEdit: (item: LineItem) => void;
	onDelete: (id: number) => void;
	canEdit?: boolean;
	canDelete?: boolean;
}

export const getLineItemColumns = ({ onEdit, onDelete, canEdit = true, canDelete = true }: LineItemColumnActions) => [
	{
		title: 'Code',
		dataIndex: 'code',
		key: 'code',
		width: 140,
		render: (code: string) => <Tag color="blue">{code}</Tag>,
	},
	{
		title: 'Line Item / Campaign',
		dataIndex: 'name',
		key: 'name',
		render: (name: string, record: LineItem) => (
			<div>
				<strong>{name}</strong>
				{record.campaign && <div style={{ fontSize: 12, color: UREKA_COLORS.primary }}>Campaign: {record.campaign.name}</div>}
				{(record.start_date || record.end_date) && <div style={{ fontSize: 11, color: '#8c8c8c' }}>{`${record.start_date || '—'} → ${record.end_date || '—'}`}</div>}
			</div>
		),
	},
	{
		title: 'Creatives',
		key: 'creative',
		width: 185,
		render: (_: unknown, record: LineItem) => {
			const list = record.creatives || [];
			if (list.length === 0) return <Tag color="default">No Creative</Tag>;
			const unapprovedCount = list.filter((c) => c.status && c.status !== 'approved').length;
			const approvedCount = list.length - unapprovedCount;
			if (list.length === 1) {
				const item = list[0];
				return (
					<Space direction="vertical" size={2}>
						<Tooltip title={`Media: ${item.media_url}`}>
							<Tag color="geekblue">
								{item.name} ({item.type.toUpperCase()})
							</Tag>
						</Tooltip>
						{item.status && item.status !== 'approved' && <StatusTag status={item.status} />}
					</Space>
				);
			}
			return (
				<Space direction="vertical" size={2}>
					<Tooltip title={list.map((c) => `${c.name} (${c.type}${c.status ? ` - ${c.status}` : ''})`).join(', ')}>
						<Tag color="purple">{`${list.length} Creatives (N-N)`}</Tag>
					</Tooltip>
					{unapprovedCount > 0 && <Tag color="warning">{`${approvedCount}/${list.length} approved`}</Tag>}
				</Space>
			);
		},
	},
	{
		title: 'Pacing & Priority',
		key: 'pacing',
		width: 160,
		render: (_: unknown, record: LineItem) => (
			<Space direction="vertical" size={2}>
				<Tag color={record.pacing_mode === 'asap' ? 'orange' : 'cyan'}>Pacing: {record.pacing_mode.toUpperCase()}</Tag>
				<Tag color="purple">Priority: {record.priority}/10</Tag>
			</Space>
		),
	},
	{
		title: 'Caps (Daily / Total)',
		key: 'caps',
		width: 160,
		render: (_: unknown, record: LineItem) => (
			<div style={{ fontSize: 12 }}>
				<div>
					Daily: <strong>{record.daily_impression_cap != null ? record.daily_impression_cap.toLocaleString() : 'Unlimited'}</strong>
				</div>
				<div>Total: {record.target_impressions != null ? record.target_impressions.toLocaleString() : 'Unlimited'}</div>
			</div>
		),
	},
	{
		title: 'Target Screens',
		key: 'screens',
		width: 140,
		render: (_: unknown, record: LineItem) => {
			const count = record.screens?.length || 0;
			const orient = record.orientation || 'landscape';
			return (
				<Space direction="vertical" size={2}>
					<Tag color="green">
						{count} screen{count !== 1 ? 's' : ''}
					</Tag>
					<Tag color={ORIENT_COLORS[orient] || 'default'}>{orient.toUpperCase()}</Tag>
				</Space>
			);
		},
	},
	{
		title: 'Status',
		dataIndex: 'status',
		key: 'status',
		width: 100,
		render: (status: string) => <StatusTag status={status} />,
	},
	...(canEdit || canDelete
		? [
				{
					title: 'Actions',
					key: 'actions',
					width: 100,
					render: (_: unknown, record: LineItem) => (
						<Space size="small">
							{canEdit && <Button type="text" size="small" icon={<EditOutlined />} onClick={() => onEdit(record)} />}
							{canDelete && (
								<Popconfirm title="Delete Line Item?" description="Are you sure you want to delete this line item?" onConfirm={() => onDelete(record.id)} okText="Delete" okType="danger">
									<Button type="text" size="small" danger icon={<DeleteOutlined />} />
								</Popconfirm>
							)}
						</Space>
					),
				},
			]
		: []),
];
