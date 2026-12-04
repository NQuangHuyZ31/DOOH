import React, { useMemo, useState } from 'react';
import { Button, Drawer, Input, Typography } from 'antd';
import { BookOutlined, DownOutlined, HomeOutlined, LoginOutlined, RightOutlined, SearchOutlined } from '@ant-design/icons';
import { UREKA_COLORS } from '@core/configs/theme';
import { DOCS_CATEGORIES } from '../configs/docsContent';

interface DocsSidebarProps {
	activeSlug?: string;
	search: string;
	isMobile: boolean;
	mobileOpen: boolean;
	onSearchChange: (val: string) => void;
	onSelectSlug: (slug?: string) => void;
	onMobileClose: () => void;
	onOpenCms: () => void;
}

export const DocsSidebar: React.FC<DocsSidebarProps> = ({ activeSlug, search, isMobile, mobileOpen, onSearchChange, onSelectSlug, onMobileClose, onOpenCms }) => {
	const [expanded, setExpanded] = useState<Record<string, boolean>>(() => Object.fromEntries(DOCS_CATEGORIES.map((c) => [c.id, true])));
	const query = search.trim().toLowerCase();

	const filteredCategories = useMemo(() => {
		if (!query) return DOCS_CATEGORIES;
		return DOCS_CATEGORIES.map((cat) => ({
			...cat,
			articles: cat.articles.filter(
				(a) =>
					a.title.toLowerCase().includes(query) ||
					a.summary.toLowerCase().includes(query) ||
					a.sections.some((s) =>
						[s.heading, ...(s.paragraphs || []), ...(s.steps || []), ...(s.bullets || []), ...(s.checklist || [])].some((t) => t.toLowerCase().includes(query)),
					),
			),
		})).filter((cat) => cat.articles.length > 0);
	}, [query]);

	const handlePick = (slug?: string) => {
		onSelectSlug(slug);
		if (isMobile) onMobileClose();
	};

	const sidebarBody = (
		<div style={{ display: 'flex', flexDirection: 'column', height: '100%', background: '#F5F7F9', borderRight: '1px solid #E6ECF1' }}>
			<div style={{ padding: '18px 18px 14px', borderBottom: '1px solid #E6ECF1', background: '#FFFFFF' }}>
				<div onClick={() => handlePick(undefined)} style={{ display: 'flex', alignItems: 'center', gap: 10, cursor: 'pointer', marginBottom: 12 }}>
					<div style={{ width: 34, height: 34, borderRadius: 10, background: UREKA_COLORS.gradientPrimary, display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0 }}>
						<BookOutlined style={{ color: '#FFFFFF', fontSize: 17 }} />
					</div>
					<div style={{ minWidth: 0 }}>
						<Typography.Text strong style={{ display: 'block', fontSize: 14, color: '#242A31', lineHeight: 1.2 }}>
							DOOH CMS Docs
						</Typography.Text>
						<Typography.Text style={{ fontSize: 11, color: '#818181' }}>Ureka Media User Guide</Typography.Text>
					</div>
				</div>
				<Input allowClear size="middle" prefix={<SearchOutlined style={{ color: '#9DAAB6' }} />} placeholder="Search documentation..." value={search} onChange={(e) => onSearchChange(e.target.value)} />
			</div>

			<div style={{ flex: 1, overflowY: 'auto', padding: '12px 10px' }}>
				<div
					onClick={() => handlePick(undefined)}
					style={{
						display: 'flex',
						alignItems: 'center',
						gap: 8,
						padding: '8px 12px',
						borderRadius: 6,
						cursor: 'pointer',
						marginBottom: 10,
						fontWeight: !activeSlug ? 600 : 500,
						color: !activeSlug ? UREKA_COLORS.primary : '#242A31',
						background: !activeSlug ? '#FFFFFF' : 'transparent',
						border: !activeSlug ? '1px solid #E6ECF1' : '1px solid transparent',
					}}
				>
					<HomeOutlined />
					<span>OVERVIEW</span>
				</div>

				{filteredCategories.map((cat) => {
					const isOpen = Boolean(query) || expanded[cat.id];
					return (
						<div key={cat.id} style={{ marginBottom: 8 }}>
							<div
								onClick={() => setExpanded((prev) => ({ ...prev, [cat.id]: !prev[cat.id] }))}
								style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', padding: '6px 10px', cursor: 'pointer', fontSize: 11, fontWeight: 700, letterSpacing: 0.6, color: '#5C6975' }}
							>
								<span>{cat.title}</span>
								{isOpen ? <DownOutlined style={{ fontSize: 10 }} /> : <RightOutlined style={{ fontSize: 10 }} />}
							</div>
							{isOpen && (
								<div style={{ paddingLeft: 4 }}>
									{cat.articles.map((art) => {
										const isActive = activeSlug === art.slug;
										return (
											<div
												key={art.slug}
												onClick={() => handlePick(art.slug)}
												style={{
													padding: '7px 12px',
													marginBottom: 2,
													borderRadius: 6,
													cursor: 'pointer',
													fontSize: 13,
													lineHeight: 1.35,
													fontWeight: isActive ? 600 : 400,
													color: isActive ? UREKA_COLORS.primary : '#3B454E',
													background: isActive ? '#FFFFFF' : 'transparent',
													border: isActive ? '1px solid #E6ECF1' : '1px solid transparent',
												}}
											>
												{art.title}
											</div>
										);
									})}
								</div>
							)}
						</div>
					);
				})}
				{filteredCategories.length === 0 && <Typography.Text type="secondary" style={{ display: 'block', padding: 12, fontSize: 13 }}>No matching guides found.</Typography.Text>}
			</div>

			<div style={{ padding: 12, borderTop: '1px solid #E6ECF1', background: '#FFFFFF' }}>
				<Button type="primary" block icon={<LoginOutlined />} onClick={onOpenCms}>
					Open CMS Portal
				</Button>
			</div>
		</div>
	);

	if (isMobile) {
		return (
			<Drawer placement="left" open={mobileOpen} onClose={onMobileClose} width={300} closable={false} styles={{ body: { padding: 0 } }}>
				{sidebarBody}
			</Drawer>
		);
	}

	return <aside style={{ width: 300, flexShrink: 0, height: '100dvh', position: 'sticky', top: 0 }}>{sidebarBody}</aside>;
};

export default DocsSidebar;
