import type { DocsArticle } from './docsTypes';

export const logDocs: DocsArticle = {
	slug: 'tracking-logs',
	categoryId: 'operations-verification',
	title: 'Log Module: MongoDB Proof-of-Play Audit & CSV Export',
	summary: 'Search row-level MongoDB playback beacons (imp / complete), verify client_hash deduplication, and export Proof-of-Play CSV audit trails.',
	roles: ['Admin', 'Operator', 'Media Owner', 'Viewer'],
	readMinutes: 5,
	sections: [
		{
			id: 'logs-filter-audit',
			heading: '1. Search & Filter Proof-of-Play Beacons',
			steps: [
				'Click "Tracking Logs" (/admin/log, requires log.view) in the left sidebar.',
				'Set the Date Range picker (timestamps are normalized to Asia/Ho_Chi_Minh UTC+7).',
				'Filter by Event Type (imp or complete), Line Item, Screen, Creative, or search by client_hash / masked IP.',
				'Verify each row displays Played At timestamp, Event badge, Line Item, Screen/Venue, Creative, and deterministic client_hash.',
			],
			image: { src: '/images/docs/logs.png', caption: 'Tracking Logs (Proof-of-Play) table showing timestamped IMP and COMPLETE beacons with filters' },
		},
		{
			id: 'logs-csv-export',
			heading: '2. Export Proof-of-Play Audit CSV & Pipeline Reliability',
			steps: [
				'Apply the exact Campaign/Line Item and Date Range filters required for reconciliation.',
				'Click "Export CSV" to download the formula-injection-safe row-level Proof-of-Play audit trail.',
				'Beacons flow through Redis dedup/buffer -> Logstash (or built-in LogFlushWorker) -> MongoDB two-phase aggregation (tracking_logs + daily_aggregated_reports) with idempotent client_hash deduplication.',
			],
			callout: {
				type: 'info',
				title: 'Why IMP and COMPLETE Counts May Differ Slightly',
				body: 'An imp beacon fires once playback starts, whereas complete fires when the full slot finishes. Small differences (1–2%) are normal if a player restarts or loses power mid-slot.',
			},
		},
	],
};
