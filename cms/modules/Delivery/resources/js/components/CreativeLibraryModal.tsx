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
	const [list, setList] = useState<{ items: CreativeItem[]; loading: boolean; total: number }>({ items: [], loading: false, total: 0 });
	const [query, setQuery] = useState<{ page: number; search: string; type?: string }>({ page: 1, search: '' });
	const [selectedKeys, setSelectedKeys] = useState<React.Key[]>([]);
	const selectedMapRef = useRef<Map<number, CreativeItem>>(new Map());
	const debouncedSearch = useDebounce(query.search.trim(), 350);

	useEffect(() => {
		if (open) {
			setQuery((prev) => ({ ...prev, page: 1 }));
			setSelectedKeys(alreadyAttachedIds);
		}
	}, [open, alreadyAttachedIds]);

	useEffect(() => {
		setQuery((prev) => ({ ...prev, page: 1 }));
	}, [debouncedSearch, query.type, targetOrientation]);

	useEffect(() => {
		if (!open) return;
		let cancelled = false;
		setList((prev) => ({ ...prev, loading: true }));
		const params: Record<string, unknown> = { status: 'approved', page: query.page, per_page: PAGE_SIZE };
		if (debouncedSearch) params.search = debouncedSearch;
		if (query.type) params.type = query.type;
		if (targetOrientation && targetOrientation !== 'custom') params.orientation = targetOrientation;

		http.get<PaginatedResponse<CreativeItem>>('/creative', { params })
			.then((res) => {
				if (cancelled) return;
				const rows = res.data?.data || [];
				rows.forEach((c) => selectedMapRef.current.set(c.id, c));
				setList({ items: rows, loading: false, total: res.data?.pagination?.total ?? rows.length });
			})
			.catch(() => {
				if (!cancelled) setList((prev) => ({ ...prev, items: [], loading: false }));
			});
		return () => { cancelled = true; };
	}, [open, query.page, debouncedSearch, query.type, targetOrientation]);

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
			style={{ maxWidth: 'calc(100vw - 24px)' }}
			destroyOnHidden
			footer={[
				<Button key="cancel" onClick={onCancel}>Cancel</Button>,
				<Button key="ok" type="primary" icon={<CheckOutlined />} onClick={handleOk} disabled={selectedKeys.length === 0}>
					{`Attach ${selectedKeys.length} Selected Creative${selectedKeys.length > 1 ? 's' : ''}`}
				</Button>,
			]}
		>
			<div style={{ marginBottom: 16, display: 'flex', flexWrap: 'wrap', gap: 8, justifyContent: 'space-between', alignItems: 'center' }}>
				<Input placeholder="Search creative by name or code..." prefix={<SearchOutlined />} value={query.search} onChange={(e) => setQuery((p) => ({ ...p, search: e.target.value }))} allowClear style={{ flex: '1 1 220px', maxWidth: 320 }} />
				<Space wrap>
					{targetOrientation && <Tag color="geekblue">{`Orientation Locked: ${targetOrientation.toUpperCase()}`}</Tag>}
					<Select
						placeholder="Filter by Type"
						allowClear
						value={query.type}
						onChange={(type) => setQuery((p) => ({ ...p, type }))}
						style={{ width: 140 }}
						options={[{ label: 'All Types', value: '' }, { label: 'Video', value: 'video' }, { label: 'Image', value: 'image' }, { label: 'HTML5', value: 'html5' }, { label: 'VAST', value: 'vast' }]}
					/>
				</Space>
			</div>
			<Table<CreativeItem>
				rowKey="id"
				size="small"
				columns={COLUMNS}
				dataSource={list.items}
				loading={list.loading}
				pagination={{ current: query.page, pageSize: PAGE_SIZE, total: list.total, showSizeChanger: false, onChange: (page) => setQuery((p) => ({ ...p, page })) }}
				rowSelection={{ selectedRowKeys: selectedKeys, preserveSelectedRowKeys: true, onChange: (keys) => setSelectedKeys(keys) }}
				scroll={{ x: 'max-content', y: 340 }}
			/>
		</Modal>
	);
};

export default CreativeLibraryModal;
