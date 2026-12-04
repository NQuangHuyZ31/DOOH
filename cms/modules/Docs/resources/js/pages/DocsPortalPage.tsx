import React, { useEffect, useState } from 'react';
import { Button, Card, Col, FloatButton, Grid, Row, Tag, Typography } from 'antd';
import { ArrowRightOutlined, BookOutlined, MenuOutlined, RightOutlined } from '@ant-design/icons';
import { useNavigate, useParams } from 'react-router-dom';
import { ALL_DOCS_ARTICLES, DOCS_CATEGORIES, DOCS_OVERVIEW_PILLARS, DOCS_QUICK_WORKFLOW } from '../configs/docsContent';
import { UREKA_COLORS } from '@core/configs/theme';
import { DocsSidebar } from '../components/DocsSidebar';
import { DocsArticleView } from '../components/DocsArticleView';

const { Title, Paragraph, Text } = Typography;

export const DocsPortalPage: React.FC = () => {
	const { slug } = useParams<{ slug?: string }>();
	const navigate = useNavigate();
	const screens = Grid.useBreakpoint();
	const isMobile = Object.keys(screens).length > 0 && !screens.lg;
	const [mobileOpen, setMobileOpen] = useState(false);
	const [search, setSearch] = useState('');

	const activeIndex = slug ? ALL_DOCS_ARTICLES.findIndex((a) => a.slug === slug) : -1;
	const activeArticle = activeIndex >= 0 ? ALL_DOCS_ARTICLES[activeIndex] : null;
	const activeCategory = activeArticle ? DOCS_CATEGORIES.find((c) => c.id === activeArticle.categoryId) : undefined;

	useEffect(() => {
		window.scrollTo({ top: 0, behavior: 'smooth' });
	}, [slug]);

	const handleNavigate = (nextSlug?: string) => navigate(nextSlug ? `/docs/${nextSlug}` : '/docs');

	return (
		<div style={{ display: 'flex', minHeight: '100dvh', background: '#FFFFFF', color: '#242A31' }}>
			<DocsSidebar
				activeSlug={activeArticle?.slug}
				search={search}
				isMobile={isMobile}
				mobileOpen={mobileOpen}
				onSearchChange={setSearch}
				onSelectSlug={handleNavigate}
				onMobileClose={() => setMobileOpen(false)}
				onOpenCms={() => navigate('/admin')}
			/>

			<div style={{ flex: 1, minWidth: 0, display: 'flex', flexDirection: 'column' }}>
				{isMobile && (
					<div style={{ position: 'sticky', top: 0, zIndex: 20, background: '#FFFFFF', borderBottom: '1px solid #E6ECF1', padding: '10px 14px', display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
						<div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
							<Button type="text" icon={<MenuOutlined />} onClick={() => setMobileOpen(true)} aria-label="Open documentation menu" />
							<BookOutlined style={{ color: UREKA_COLORS.primary }} />
							<Text strong>DOOH CMS Docs</Text>
						</div>
						<Button size="small" type="primary" onClick={() => navigate('/admin')}>Open CMS</Button>
					</div>
				)}

				<main style={{ flex: 1, width: '100%', maxWidth: 920, margin: '0 auto', padding: isMobile ? '20px 16px 40px' : '40px 48px 56px' }}>
					{activeArticle ? (
						<DocsArticleView
							article={activeArticle}
							category={activeCategory}
							prevArticle={activeIndex > 0 ? ALL_DOCS_ARTICLES[activeIndex - 1] : null}
							nextArticle={activeIndex < ALL_DOCS_ARTICLES.length - 1 ? ALL_DOCS_ARTICLES[activeIndex + 1] : null}
							onNavigate={handleNavigate}
						/>
					) : (
						<div>
							<div style={{ background: 'linear-gradient(135deg, #1A161F 0%, #2D1838 55%, #4A1242 100%)', borderRadius: 16, padding: isMobile ? 24 : 36, color: '#FFFFFF', marginBottom: 32, boxShadow: '0 12px 32px rgba(26, 22, 31, 0.16)' }}>
								<Tag color="magenta" style={{ marginBottom: 12, fontWeight: 600 }}>PUBLIC SYSTEM GUIDE & TRAINING</Tag>
								<Title level={2} style={{ color: '#FFFFFF', margin: '0 0 10px' }}>DOOH Ureka Media Documentation</Title>
								<Paragraph style={{ color: '#E2E8F0', fontSize: 15, maxWidth: 640, marginBottom: 20 }}>
									Step-by-step operational guides, role playbooks, technical specifications, and Proof-of-Play verification workflows for the DOOH Ad Server & CMS Platform.
								</Paragraph>
								<Button type="primary" size="large" onClick={() => handleNavigate(ALL_DOCS_ARTICLES[0].slug)}>
									Start Quick Onboarding <ArrowRightOutlined />
								</Button>
							</div>

							<Title level={4} style={{ color: '#242A31', marginBottom: 8 }}>Platform Overview</Title>
							<Paragraph style={{ color: '#5C6975', fontSize: 14, marginBottom: 16 }}>
								DOOH Ureka Media CMS unifies physical LED/LCD screen inventory, multi-format creative moderation, dynamic ad-loop delivery, live playback simulation, and verified Proof-of-Play auditing in one role-based cloud portal.
							</Paragraph>
							<Row gutter={[12, 12]} style={{ marginBottom: 28 }}>
								{DOCS_OVERVIEW_PILLARS.map((pillar) => (
									<Col key={pillar.title} xs={24} sm={12}>
										<Card hoverable size="small" onClick={() => handleNavigate(pillar.slug)} style={{ height: '100%', borderColor: '#E6ECF1', borderRadius: 10 }}>
											<div style={{ fontWeight: 600, color: UREKA_COLORS.primary, marginBottom: 4 }}>{pillar.title}</div>
											<Text type="secondary" style={{ fontSize: 12 }}>{pillar.desc}</Text>
										</Card>
									</Col>
								))}
							</Row>

							<Title level={4} style={{ color: '#242A31', marginBottom: 14 }}>End-to-End 6-Step Operational Flow</Title>
							<Row gutter={[12, 12]} style={{ marginBottom: 32 }}>
								{DOCS_QUICK_WORKFLOW.map((item) => (
									<Col key={item.step} xs={24} sm={12} md={8}>
										<Card hoverable size="small" onClick={() => handleNavigate(item.slug)} style={{ height: '100%', borderColor: '#E6ECF1', borderRadius: 10 }}>
											<Text strong style={{ color: UREKA_COLORS.primary, fontSize: 12 }}>{`STEP ${item.step}`}</Text>
											<div style={{ fontWeight: 600, color: '#242A31', margin: '4px 0' }}>{item.title}</div>
											<Text type="secondary" style={{ fontSize: 12 }}>{item.desc}</Text>
										</Card>
									</Col>
								))}
							</Row>

							<Title level={4} style={{ color: '#242A31', marginBottom: 14 }}>Documentation Categories</Title>
							<Row gutter={[16, 16]} style={{ marginBottom: 32 }}>
								{DOCS_CATEGORIES.map((cat) => (
									<Col key={cat.id} xs={24} sm={12}>
										<Card size="small" style={{ height: '100%', borderColor: '#E6ECF1', borderRadius: 10 }}>
											<Text strong style={{ color: UREKA_COLORS.primary, fontSize: 12, letterSpacing: 0.4 }}>{cat.title}</Text>
											<Paragraph type="secondary" style={{ fontSize: 13, margin: '6px 0 12px' }}>{cat.description}</Paragraph>
											{cat.articles.map((art) => (
												<div key={art.slug} onClick={() => handleNavigate(art.slug)} style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', padding: '5px 0', cursor: 'pointer', color: '#242A31', fontSize: 13 }}>
													<span>{art.title}</span>
													<RightOutlined style={{ fontSize: 10, color: '#9DAAB6' }} />
												</div>
											))}
										</Card>
									</Col>
								))}
							</Row>

							<Card hoverable size="small" onClick={() => handleNavigate(ALL_DOCS_ARTICLES[0].slug)} style={{ borderColor: '#E6ECF1', borderRadius: 8, textAlign: 'right' }}>
								<Text type="secondary" style={{ fontSize: 12, display: 'block' }}>Next <ArrowRightOutlined /></Text>
								<Text strong style={{ color: UREKA_COLORS.primary, fontSize: 14 }}>{ALL_DOCS_ARTICLES[0].title}</Text>
							</Card>
						</div>
					)}

					<footer style={{ marginTop: 40, paddingTop: 18, borderTop: '1px solid #E6ECF1', textAlign: 'center', color: '#9DAAB6', fontSize: 12 }}>
						© {new Date().getFullYear()} DOOH Ureka Media — Public System Documentation & Training Guide
					</footer>
				</main>
			</div>
			<FloatButton.BackTop />
		</div>
	);
};

export default DocsPortalPage;
