import React from 'react';
import { Alert, Button, Card, Dropdown, Grid, Input, Space, Tabs } from 'antd';
import { DownOutlined, DownloadOutlined, ReloadOutlined } from '@ant-design/icons';
import { ListLayout } from '@core/components/ListLayout';
import { Table } from '@core/components/Table';
import { getReportBreakdownColumns, REPORT_GROUP_TABS } from '../configs/reportColumns';
import { DailyTrendChart } from '../components/DailyTrendChart';
import { ReportFilterBar } from '../components/ReportFilterBar';
import { ReportSummaryCards } from '../components/ReportSummaryCards';
import { useReportData } from '../hooks/useReportData';
import type { ReportGroupBy } from '../types/report';

const SEARCH_PLACEHOLDERS: Record<ReportGroupBy, string> = {
	line_item: 'Search line item code or name...',
	campaign: 'Search campaign code or name...',
	venue: 'Search venue code or name...',
	screen: 'Search screen code or name...',
	city: 'Search city...',
	creative: 'Search creative...',
};

export const ReportPage: React.FC = () => {
	const rpt = useReportData();
	const screens = Grid.useBreakpoint();
	const isCompact = Object.keys(screens).length > 0 && !screens.md;

	const searchInput = (
		<Input.Search
			allowClear
			value={rpt.tableSearch}
			onChange={(e) => rpt.setTableSearch(e.target.value)}
			placeholder={SEARCH_PLACEHOLDERS[rpt.groupBy]}
			style={isCompact ? { width: '100%', marginBottom: 12 } : { width: 260 }}
		/>
	);

	const exportMenuItems = [
		{ key: 'summary', label: 'Export Summary CSV (Active Tab)', onClick: () => rpt.handleExportCsv('summary') },
		{ key: 'daily_detail', label: 'Export Daily Detail CSV (Per Day × Screen)', onClick: () => rpt.handleExportCsv('daily_detail') },
	];

	return (
		<Space direction="vertical" size={16} style={{ width: '100%' }}>
			<ListLayout
				title="Delivery & Impression Reports"
				description="Aggregated daily & hourly Proof-of-Play impressions, completes, growth, and target pacing"
				filterBar={<ReportFilterBar dateRange={rpt.dateRange} onDateRangeChange={rpt.setDateRange} campaignId={rpt.campaignId} onCampaignChange={rpt.setCampaignId} />}
				extraActions={
					<>
						<Button icon={<ReloadOutlined />} onClick={rpt.reloadReport} loading={rpt.loadingOverview || rpt.loadingBreakdown}>
							Refresh
						</Button>
						{rpt.canExport && (
							<Dropdown menu={{ items: exportMenuItems }}>
								<Button type="primary" icon={<DownloadOutlined />} loading={rpt.exporting}>
									Export CSV <DownOutlined />
								</Button>
							</Dropdown>
						)}
					</>
				}
			>
				<div style={{ padding: isCompact ? 8 : 16 }}>
					<Space direction="vertical" size={16} style={{ width: '100%' }}>
						{rpt.error && <Alert type="error" message={rpt.error} showIcon />}
						<ReportSummaryCards summary={rpt.summary} loading={rpt.loadingOverview} />
						<DailyTrendChart dailyData={rpt.dailyTrend} hourlyData={rpt.hourlyTrend} loading={rpt.loadingOverview} />
						<Card size="small" styles={{ body: { padding: '0 12px 12px' } }}>
							<Tabs activeKey={rpt.groupBy} onChange={(key) => rpt.handleGroupChange(key as ReportGroupBy)} items={REPORT_GROUP_TABS} tabBarExtraContent={isCompact ? undefined : searchInput} />
							{isCompact && searchInput}
							<Table
								rowKey="id"
								columns={getReportBreakdownColumns(rpt.groupBy)}
								dataSource={rpt.breakdown}
								loading={rpt.loadingBreakdown}
								pagination={{ defaultPageSize: 15 }}
								onRow={(record) => ({ onClick: () => rpt.handleRowDrillDown(record) })}
							/>
						</Card>
					</Space>
				</div>
			</ListLayout>
		</Space>
	);
};

export default ReportPage;
