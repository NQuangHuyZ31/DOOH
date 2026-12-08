import React from 'react';
import { Space, Button, Popconfirm, Tag, Tooltip, Typography } from 'antd';
import { EditOutlined, DeleteOutlined, EnvironmentOutlined } from '@ant-design/icons';
import { StatusTag } from '@core/components/StatusTag';
import type { VenueItem } from '../types/venue';

interface ColumnActions {
	canEdit: boolean;
	canDelete: boolean;
	onEdit: (item: VenueItem) => void;
	onDelete: (id: number) => void;
}

export const getVenueColumns = ({ canEdit, canDelete, onEdit, onDelete }: ColumnActions) => [
	{
		title: 'Code',
		dataIndex: 'code',
		key: 'code',
		width: 170,
		render: (code: string) => <Tag color="blue" style={{ margin: 0 }}>{code}</Tag>,
	},
	{
		title: 'Venue Name',
		dataIndex: 'name',
		key: 'name',
		width: 240,
		render: (name: string, record: VenueItem) => (
			<div>
				<strong>{name}</strong>
				{record.address && (
					<Typography.Text type="secondary" style={{ display: 'block', fontSize: 12 }}>
						<EnvironmentOutlined style={{ marginRight: 4 }} />
						{record.address}
					</Typography.Text>
				)}
			</div>
		),
	},
	{
		title: 'Type',
		dataIndex: 'venue_type',
		key: 'venue_type',
		width: 150,
		render: (val: string) => <Tag>{val?.replace(/_/g, ' ') || 'General'}</Tag>,
	},
	{
		title: 'City / Region',
		key: 'region',
		width: 160,
		render: (_: unknown, record: VenueItem) => (record.city_province ? `${record.district ? record.district + ', ' : ''}${record.city_province}` : '—'),
	},
	{
		title: 'Screens',
		key: 'screens',
		width: 90,
		align: 'center' as const,
		render: (_: unknown, record: VenueItem) => <Tag color="geekblue">{record.screens_count ?? 0}</Tag>,
	},
	{
		title: 'Media Owner',
		key: 'media_owner',
		width: 150,
		render: (_: unknown, record: VenueItem) => (record.media_owner?.name ? <Tag color="purple">{record.media_owner.name}</Tag> : <Typography.Text type="secondary" style={{ fontSize: 12 }}>Unassigned</Typography.Text>),
	},
	{
		title: 'Status',
		dataIndex: 'status',
		key: 'status',
		width: 110,
		render: (status: string) => <StatusTag status={status || 'active'} />,
	},
	...(canEdit || canDelete
		? [
				{
					title: 'Actions',
					key: 'actions',
					width: 110,
					render: (_: unknown, record: VenueItem) => {
						const screensCount = record.screens_count ?? 0;
						return (
							<Space size="small">
								{canEdit && <Button type="link" size="small" icon={<EditOutlined />} onClick={() => onEdit(record)} />}
								{canDelete &&
									(screensCount > 0 ? (
										<Tooltip title={`Cannot delete: venue still has ${screensCount} screen(s). Delete or reassign them first.`}>
											<span>
												<Button type="link" size="small" danger disabled icon={<DeleteOutlined />} />
											</span>
										</Tooltip>
									) : (
										<Popconfirm title="Delete Venue" description="Delete this venue?" onConfirm={() => onDelete(record.id)} okText="Yes" cancelText="No">
											<Button type="link" size="small" danger icon={<DeleteOutlined />} />
										</Popconfirm>
									))}
							</Space>
						);
					},
				},
			]
		: []),
];
