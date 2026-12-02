import React, { useState, useEffect, useRef } from 'react';
import { Modal, Input, Select, Space, Tag, Table, Button } from 'antd';
import { SearchOutlined, CheckOutlined } from '@ant-design/icons';
import { http } from '@core/Action/api';
import { useDebounce } from '@core/hooks/useDebounce';
import { calcOrientation } from '@core/utils/mediaExtractor';
import type { PaginatedResponse } from '@core/types/api';
import type { ColumnsType } from 'antd/es/table';
import type { CreativeItem } from '@modules/Creative/resources/js/types/creative';
import type { LineItemCreativeItem } from '../types/delivery';

interface CreativeLibraryModalProps {
	open: boolean;
	alreadyAttachedIds?: number[];
	targetOrientation?: string;
	onCancel: () => void;
	onConfirm: (selected: LineItemCreativeItem[]) => void;
}

const TYPE_COLORS: Record<string, string> = { video: 'blue', image: 'green', html5: 'orange', vast: 'purple' };
const ORIENT_COLORS: Record<string, string> = { landscape: 'cyan', portrait: 'magenta', square: 'blue', ribbon: 'purple', custom: 'default' };
const PAGE_SIZE = 8;

const COLUMNS: ColumnsType<CreativeItem> = [
	{ title: 'Code', dataIndex: 'code', width: 140, render: (val) => <span style={{ fontFamily: 'monospace', fontWeight: 600 }}>{val}</span> },
	{ title: 'Name', dataIndex: 'name', ellipsis: true },
	{ title: 'Type', dataIndex: 'type', width: 100, render: (type: string) => <Tag color={TYPE_COLORS[type] || 'default'}>{type.toUpperCase()}</Tag> },
	{
		title: 'Resolution',
		width: 150,
		render: (_, r) => {
			const orient = calcOrientation(r.width || 1920, r.height || 1080);
			return (
				<Space size={4}>
					<span>{`${r.width || 1920}×${r.height || 1080}`}</span>
					<Tag color={ORIENT_COLORS[orient] || 'default'}>{orient.toUpperCase()}</Tag>
				</Space>
			);
		},
	},
	{ title: 'Duration', dataIndex: 'duration_seconds', width: 90, render: (d, r) => (r.type === 'image' ? '—' : `${d || 15}s`) },
];

export const CreativeLibraryModal: React.FC<CreativeLibraryModalProps> = ({ open, alreadyAttachedIds = [], targetOrientation, onCancel, onConfirm }) => {
	const [items, setItems] = useState<CreativeItem[]>([]);
	const [loading, setLoading] = useState(false);
	const [page, setPage] = useState(1);
	const [total, setTotal] = useState(0);
	const [search, setSearch] = useState('');
	const [typeFilter, setTypeFilter] = useState<string | undefined>();
	const [selectedKeys, setSelectedKeys] = useState<React.Key[]>([]);
	const selectedMapRef = useRef<Map<number, CreativeItem>>(new Map());
	const debouncedSearch = useDebounce(search.trim(), 350);

	useEffect(() => {
		if (open) {
			setPage(1);
			setSelectedKeys(alreadyAttachedIds);
		}
	}, [open, alreadyAttachedIds]);

	useEffect(() => {
		setPage(1);
	}, [debouncedSearch, typeFilter, targetOrientation]);

	useEffect(() => {
		if (!open) return;
		let cancelled = false;
		setLoading(true);
		const params: Record<string, unknown> = { status: 'approved', page, per_page: PAGE_SIZE };
		if (debouncedSearch) params.search = debouncedSearch;
		if (typeFilter) params.type = typeFilter;
		if (targetOrientation && targetOrientation !== 'custom') params.orientation = targetOrientation;

		http.get<PaginatedResponse<CreativeItem>>('/creative', { params })
			.then((res) => {
				if (cancelled) return;
				const rows = res.data?.data || [];
				rows.forEach((c) => selectedMapRef.current.set(c.id, c));
				setItems(rows);
				setTotal(res.data?.pagination?.total ?? rows.length);
			})
			.catch(() => {
				if (!cancelled) setItems([]);
			})
			.finally(() => {
				if (!cancelled) setLoading(false);
			});
		return () => { cancelled = true; };
	}, [open, page, debouncedSearch, typeFilter, targetOrientation]);

	const handleOk = () => {
		const chosen = selectedKeys
			.map((k) => selectedMapRef.current.get(Number(k)))
			.filter((c): c is CreativeItem => Boolean(c))
			.map((c) => ({ id: c.id, name: c.name, code: c.code, type: c.type, status: c.status, media_url: c.media_url, width: c.width, height: c.height, duration_seconds: c.duration_seconds, weight: 1 }));
		onConfirm(chosen);
	};

	return (
		<Modal
			open={open}
			title={targetOrientation ? `Creative Library (Matched: ${targetOrientation.toUpperCase()})` : 'Creative Library (Select Approved Assets)'}
			onCancel={onCancel}
			width={940}
			destroyOnHidden
			footer={[
				<Button key="cancel" onClick={onCancel}>Cancel</Button>,
				<Button key="ok" type="primary" icon={<CheckOutlined />} onClick={handleOk} disabled={selectedKeys.length === 0}>
					{`Attach ${selectedKeys.length} Selected Creative${selectedKeys.length > 1 ? 's' : ''}`}
				</Button>,
			]}
		>
			<Space style={{ marginBottom: 16, width: '100%', justifyContent: 'space-between' }}>
				<Input placeholder="Search creative by name or code..." prefix={<SearchOutlined />} value={search} onChange={(e) => setSearch(e.target.value)} allowClear style={{ width: 320 }} />
				<Space>
					{targetOrientation && <Tag color="geekblue">{`Orientation Locked: ${targetOrientation.toUpperCase()}`}</Tag>}
					<Select
						placeholder="Filter by Type"
						allowClear
						value={typeFilter}
						onChange={setTypeFilter}
						style={{ width: 140 }}
						options={[{ label: 'All Types', value: '' }, { label: 'Video', value: 'video' }, { label: 'Image', value: 'image' }, { label: 'HTML5', value: 'html5' }, { label: 'VAST', value: 'vast' }]}
					/>
				</Space>
			</Space>
			<Table<CreativeItem>
				rowKey="id"
				size="small"
				columns={COLUMNS}
				dataSource={items}
				loading={loading}
				pagination={{ current: page, pageSize: PAGE_SIZE, total, showSizeChanger: false, onChange: (p) => setPage(p) }}
				rowSelection={{ selectedRowKeys: selectedKeys, preserveSelectedRowKeys: true, onChange: (keys) => setSelectedKeys(keys) }}
				scroll={{ y: 340 }}
			/>
		</Modal>
	);
};

export default CreativeLibraryModal;
