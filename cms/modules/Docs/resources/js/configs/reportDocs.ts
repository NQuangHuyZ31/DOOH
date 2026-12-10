import type { DocsArticle } from './docsTypes';

export const reportDocs: DocsArticle = {
	slug: 'campaign-reports',
	categoryId: 'operations-verification',
	title: 'Report Module: KPI Growth, Trend Charts, Breakdowns & CSV Export',
	summary: 'Analyze KPI cards with period-over-period growth, zero-filled Daily & Hourly (00h–23h) charts, synced breakdown tables, and billing-safe CSV exports.',
	roles: ['Admin', 'Operator', 'Media Owner', 'Viewer'],
	readMinutes: 5,
	sections: [
		{
			id: 'report-filters-kpis',
			heading: '1. Filter Metrics, KPI Growth & Daily/Hourly Charts',
			steps: [
				'Click "Reports" (/admin/report, requires report.view) in the left sidebar.',
				'Choose a Date Range (all aggregations use Asia/Ho_Chi_Minh business timezone) and optionally filter by Campaign, Line Item, Venue, or Screen.',
				'Review executive KPI cards showing Total Impressions, Completed Plays, Completion Rate, Active Screens, and Estimated Spend with period-over-period growth percentages.',
				'Inspect the zero-filled Daily Trend chart and Hourly (00h–23h) distribution chart to spot peak delivery hours.',
			],
			image: { src: '/images/docs/reports.png', caption: 'Campaign Reports dashboard with multi-dimensional filters, KPI summary, and export toolbar' },
		},
		{
			id: 'report-breakdowns-and-export',
			heading: '2. Drill-Down Breakdown Tables & Safe CSV Export',
			steps: [
				'Switch between Breakdown tabs (By Campaign, By Line Item, By Screen) — table search uses synced server-side filtering.',
				'Click "Export CSV" (Summary or Daily Detail) to download billing-ready spreadsheets.',
				'All exported CSV cells are sanitized against formula injection (=, +, -, @) so finance teams can open files safely in Excel.',
			],
			image: { src: '/images/docs/reports-breakdown.png', caption: 'Campaign Reports Daily Delivery Trend chart and interactive Breakdown Table' },
		},
	],
};
