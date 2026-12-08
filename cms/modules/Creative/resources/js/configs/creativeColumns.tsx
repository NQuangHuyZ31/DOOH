import React from 'react';
import { Space, Tag, Button, Tooltip, Image, Popconfirm } from 'antd';
import { EyeOutlined, EditOutlined, DeleteOutlined, VideoCameraOutlined, PictureOutlined, CodeOutlined, LinkOutlined } from '@ant-design/icons';
import type { ColumnsType } from 'antd/es/table';
import { StatusTag } from '@core/components/StatusTag';
import type { MetadataOption } from '@core/types/metadata';
import type { CreativeItem, CreativeType, CreativeStatus } from '../types/creative';

interface CreativeColumnsProps {
	typeOptions?: MetadataOption[];
	canEdit?: boolean;
	canDelete?: boolean;
	onPreview: (creative: CreativeItem) => void;
	onEdit: (creative: CreativeItem) => void;
	onDelete: (id: number) => void;
}

const typeIconMap: Record<CreativeType, React.ReactNode> = {
	video: <VideoCameraOutlined />,
	image: <PictureOutlined />,
	html5: <CodeOutlined />,
	vast: <LinkOutlined />,
};

export const getCreativeColumns = ({ typeOptions = [], canEdit = true, canDelete = true, onPreview, onEdit, onDelete }: CreativeColumnsProps): ColumnsType<CreativeItem> => [
	{
		title: 'Asset',
		key: 'asset',
		width: 260,
		render: (_, record) => {
			const isGif = /\.gif(\?.*)?$/i.test(record.media_url || '');
			const thumbSrc = record.thumbnail_url || (record.type === 'image' && !isGif ? record.media_url : null);
			return (
				<Space direction="horizontal" align="center" size="middle">
					{thumbSrc ? (
						<Image src={thumbSrc} alt={record.name} width={54} height={36} loading="lazy" style={{ objectFit: 'cover', borderRadius: 4 }} preview={false} />
					) : (
						<div style={{ width: 54, height: 36, background: '#f1f5f9', borderRadius: 4, display: 'flex', alignItems: 'center', justifyContent: 'center', color: '#64748b', fontSize: 11, fontWeight: 700 }}>
							{isGif ? 'GIF' : typeIconMap[record.type]}
						</div>
					)}
					<div>
						<div style={{ fontWeight: 600, color: '#1e293b' }}>{record.name}</div>
						<div style={{ fontSize: 12, color: '#94a3b8' }}>
							{record.code} • By {record.creator?.name || 'System'}
						</div>
					</div>
				</Space>
			);
		},
	},
	{
		title: 'Type',
		dataIndex: 'type',
		key: 'type',
		width: 110,
		render: (type: CreativeType) => {
			const color = typeOptions.find((t) => t.value === type)?.color || 'default';
			return (
				<Tag icon={typeIconMap[type]} color={color}>
					{type.toUpperCase()}
				</Tag>
			);
		},
	},
	{
		title: 'Resolution',
		key: 'resolution',
		width: 140,
		render: (_, record) => (
			<div>
				<div>{record.width && record.height ? `${record.width}×${record.height}` : 'Dynamic'}</div>
				<Tag style={{ fontSize: 11, margin: 0 }}>{record.aspect_ratio || 'Auto'}</Tag>
			</div>
		),
	},
	{
		title: 'Duration',
		dataIndex: 'duration_seconds',
		key: 'duration_seconds',
		width: 90,
		render: (sec: number | null, record: CreativeItem) => (record.type === 'image' || !sec ? <span style={{ color: '#94a3b8' }}>—</span> : <Tag color="geekblue">{`${sec}s`}</Tag>),
	},
	{
		title: 'Status',
		dataIndex: 'status',
		key: 'status',
		width: 150,
		render: (status: CreativeStatus, record) => {
			const activeCount = record.active_line_items_count || 0;
			return (
				<Space direction="vertical" size={2}>
					<Tooltip title={record.rejection_reason || undefined}>
						<span>
							<StatusTag status={status} />
						</span>
					</Tooltip>
					{activeCount > 0 && <Tag color="blue" style={{ margin: 0, fontSize: 11 }}>{`In use (${activeCount})`}</Tag>}
				</Space>
			);
		},
	},
	{
		title: 'Actions',
		key: 'actions',
		width: 120,
		align: 'right',
		render: (_, record) => {
			const activeCount = record.active_line_items_count || 0;
			return (
				<Space size="small">
					<Tooltip title="Preview & Review">
						<Button type="text" icon={<EyeOutlined />} onClick={() => onPreview(record)} />
					</Tooltip>
					{canEdit && (
						<Tooltip title="Edit Asset">
							<Button type="text" icon={<EditOutlined />} onClick={() => onEdit(record)} />
						</Tooltip>
					)}
					{canDelete &&
						(activeCount > 0 ? (
							<Tooltip title={`Cannot delete: used by ${activeCount} active line item(s). Pause or detach it first.`}>
								<span>
									<Button type="text" danger disabled icon={<DeleteOutlined />} />
								</span>
							</Tooltip>
						) : (
							<Popconfirm title="Delete Asset" description={`Delete creative asset [${record.code}]?`} onConfirm={() => onDelete(record.id)} okText="Yes" cancelText="No">
								<Tooltip title="Delete Asset">
									<Button type="text" danger icon={<DeleteOutlined />} />
								</Tooltip>
							</Popconfirm>
						))}
				</Space>
			);
		},
	},
];

export default getCreativeColumns;
