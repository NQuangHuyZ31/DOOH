import React from 'react';
import { Alert, Breadcrumb, Card, Checkbox, Col, Image, Row, Space, Table, Tag, Typography } from 'antd';
import { ArrowLeftOutlined, ArrowRightOutlined, ClockCircleOutlined } from '@ant-design/icons';
import { UREKA_COLORS } from '@core/configs/theme';
import type { DocsArticle, DocsCategory } from '../configs/docsContent';

const { Title, Paragraph, Text } = Typography;

interface DocsArticleViewProps {
	article: DocsArticle;
	category?: DocsCategory;
	prevArticle: DocsArticle | null;
	nextArticle: DocsArticle | null;
	onNavigate: (slug?: string) => void;
}

const scrollToSection = (id: string) => document.getElementById(id)?.scrollIntoView({ behavior: 'smooth', block: 'start' });

export const DocsArticleView: React.FC<DocsArticleViewProps> = ({ article, category, prevArticle, nextArticle, onNavigate }) => (
	<div>
		<Breadcrumb style={{ marginBottom: 14, fontSize: 12 }} items={[{ title: <a onClick={() => onNavigate(undefined)}>Home</a> }, ...(category ? [{ title: category.shortTitle }] : []), { title: article.title }]} />

		<Title level={2} style={{ color: UREKA_COLORS.primary, textTransform: 'uppercase', letterSpacing: 0.3, margin: '0 0 8px', fontSize: 24, fontWeight: 700 }}>{article.title}</Title>
		<Paragraph style={{ color: '#5C6975', fontSize: 15, marginBottom: 12 }}>{article.summary}</Paragraph>

		<Space wrap size={6} style={{ marginBottom: 16 }}>
			<Tag icon={<ClockCircleOutlined />} color="default">{`${article.readMinutes} min read`}</Tag>
			{article.roles.map((role) => <Tag key={role} color="magenta">{role}</Tag>)}
		</Space>

		{article.sections.length > 1 && (
			<div style={{ background: '#F8FAFC', border: '1px solid #E6ECF1', borderRadius: 10, padding: '10px 14px', marginBottom: 20 }}>
				<Text strong style={{ fontSize: 11, textTransform: 'uppercase', color: '#818181', letterSpacing: 0.5, display: 'block', marginBottom: 6 }}>On This Page</Text>
				<Space wrap size={[6, 6]}>
					{article.sections.map((section, idx) => (
						<Tag key={section.id ?? `sec-${idx}`} onClick={() => scrollToSection(section.id ?? `sec-${idx}`)} style={{ cursor: 'pointer', margin: 0, background: '#FFFFFF', borderColor: '#DCE4EC', color: '#3B454E' }}>
							{section.heading}
						</Tag>
					))}
				</Space>
			</div>
		)}

		<div style={{ borderBottom: '1px solid #E6ECF1', marginBottom: 26 }} />

		{article.sections.map((section, idx) => {
			const secId = section.id ?? `sec-${idx}`;
			return (
				<section key={secId} id={secId} style={{ marginBottom: 32, scrollMarginTop: 24 }}>
					<Title level={4} style={{ color: '#242A31', marginBottom: 12 }}>{section.heading}</Title>

					{section.paragraphs?.map((text, pIdx) => (
						<Paragraph key={pIdx} style={{ color: '#3B454E', fontSize: 15, lineHeight: 1.75 }}>{text}</Paragraph>
					))}

					{section.steps && (
						<ol style={{ paddingLeft: 20, margin: '0 0 16px', color: '#3B454E', fontSize: 15, lineHeight: 1.8 }}>
							{section.steps.map((step, sIdx) => (
								<li key={sIdx} style={{ marginBottom: 8 }}>{step}</li>
							))}
						</ol>
					)}

					{section.bullets && (
						<ul style={{ paddingLeft: 20, margin: '0 0 16px', color: '#3B454E', fontSize: 15, lineHeight: 1.8 }}>
							{section.bullets.map((item, bIdx) => (
								<li key={bIdx} style={{ marginBottom: 6 }}>{item}</li>
							))}
						</ul>
					)}

					{section.checklist && (
						<div style={{ background: '#F8FAFC', border: '1px solid #E6ECF1', borderRadius: 10, padding: '12px 16px', marginBottom: 18 }}>
							<Space direction="vertical" size={8} style={{ width: '100%' }}>
								{section.checklist.map((item, cIdx) => (
									<Checkbox key={`${article.slug}-${idx}-${cIdx}`} style={{ color: '#3B454E', fontSize: 14, lineHeight: 1.6 }}>{item}</Checkbox>
								))}
							</Space>
						</div>
					)}

					{section.codeBlock && (
						<div style={{ borderRadius: 10, overflow: 'hidden', border: '1px solid #1E293B', marginBottom: 18 }}>
							<div style={{ background: '#1E293B', color: '#CBD5E1', fontSize: 12, fontWeight: 600, padding: '7px 14px' }}>{section.codeBlock.label}</div>
							<pre style={{ margin: 0, padding: '14px 16px', background: '#0F172A', color: '#E2E8F0', fontSize: 13, lineHeight: 1.6, overflowX: 'auto' }}>{section.codeBlock.code}</pre>
						</div>
					)}

					{section.table && (
						<div style={{ marginBottom: 18 }}>
							<Table
								size="small"
								bordered
								pagination={false}
								scroll={{ x: 'max-content' }}
								rowKey={(_, rowIdx) => String(rowIdx)}
								columns={section.table.headers.map((header, hIdx) => ({ title: header, dataIndex: `c${hIdx}`, key: `c${hIdx}` }))}
								dataSource={section.table.rows.map((cells) => Object.fromEntries(cells.map((cell, cIdx) => [`c${cIdx}`, cell])))}
							/>
						</div>
					)}

					{section.callout && (
						<Alert type={section.callout.type} showIcon message={section.callout.title} description={section.callout.body} style={{ marginBottom: 18, borderRadius: 10 }} />
					)}

					{section.image && (
						<figure style={{ margin: '18px 0 8px' }}>
							<div style={{ background: '#FFFFFF', padding: 8, borderRadius: 16, border: '1px solid #E6ECF1', boxShadow: '0 8px 24px rgba(15, 23, 42, 0.08)', overflow: 'hidden' }}>
								<Image src={section.image.src} alt={section.image.caption} style={{ width: '100%', borderRadius: 10, display: 'block' }} />
							</div>
							<figcaption style={{ textAlign: 'center', fontSize: 12, color: '#818181', marginTop: 8 }}>{section.image.caption}</figcaption>
						</figure>
					)}
				</section>
			);
		})}

		<div style={{ borderTop: '1px solid #E6ECF1', paddingTop: 24, marginTop: 32 }}>
			<Row gutter={[16, 16]}>
				<Col xs={24} sm={12}>
					{prevArticle && (
						<Card hoverable size="small" onClick={() => onNavigate(prevArticle.slug)} style={{ borderColor: '#E6ECF1', borderRadius: 8 }}>
							<Text type="secondary" style={{ fontSize: 12, display: 'block' }}><ArrowLeftOutlined /> Previous</Text>
							<Text strong style={{ color: '#242A31', fontSize: 14 }}>{prevArticle.title}</Text>
						</Card>
					)}
				</Col>
				<Col xs={24} sm={12}>
					{nextArticle && (
						<Card hoverable size="small" onClick={() => onNavigate(nextArticle.slug)} style={{ borderColor: '#E6ECF1', borderRadius: 8, textAlign: 'right' }}>
							<Text type="secondary" style={{ fontSize: 12, display: 'block' }}>Next <ArrowRightOutlined /></Text>
							<Text strong style={{ color: UREKA_COLORS.primary, fontSize: 14 }}>{nextArticle.title}</Text>
						</Card>
					)}
				</Col>
			</Row>
		</div>
	</div>
);

export default DocsArticleView;
