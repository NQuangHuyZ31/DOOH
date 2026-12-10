import type { DocsArticle } from './docsTypes';

export const overviewDocs: DocsArticle = {
	slug: 'system-overview',
	categoryId: 'getting-started',
	title: 'System Overview & CMS Interface Tour',
	summary: 'High-level introduction to DOOH Ureka Media CMS: platform architecture, 11-module structure, stakeholder roles, 6-stage lifecycle, and data isolation.',
	roles: ['All Roles'],
	readMinutes: 6,
	sections: [
		{
			id: 'what-is-dooh-cms',
			heading: '1. What is DOOH Ureka Media CMS?',
			paragraphs: [
				'DOOH Ureka Media CMS is an enterprise Digital Out-of-Home (DOOH) Ad Server and Operations Platform built as a decoupled Control Plane (Laravel 11/12 + React 19 + Ant Design) and high-throughput Data Plane (Node.js pure node:http Tracking & Delivery API).',
				'Media Owners, Advertisers, and Ad Operations teams collaborate in one portal with automated orientation matching, atomic Redis Lua cap pacing, live LED simulation, and verified Proof-of-Play reporting.',
			],
			bullets: [
				'Centralized Supply Hub (Vendor, Venue): Manage Media Owners, GPS-mapped Venues, LED/LCD screen specs, HMAC credentials, and automated offline detection.',
				'Zero-Error Media Compliance (Creative): Validate Image/GIF, MP4 Video, HTML5 ZIP, and VAST XML (URL or raw XML) with orientation matching and approval gates.',
				'Dynamic Delivery & Pacing (Delivery): Schedule Campaigns and Line Items with flight dates, ASAP/Even pacing, daily/lifetime caps, and automatic Redis cache invalidation.',
				'Simulator, Analytics & Audit (Simulator, Report, Log): Verify live playback, inspect KPI growth & hourly charts, audit MongoDB Proof-of-Play beacons, and export sanitized CSVs.',
			],
		},
		{
			id: 'workspace-tour',
			heading: '2. CMS Workspace Layout & Navigation Tour',
			paragraphs: [
				'Every module inside the CMS follows a unified layout so operators can learn one screen and immediately navigate all 11 modules (Core, Auth, User, Vendor, Venue, Creative, Delivery, Simulator, Report, Log, Docs):',
			],
			bullets: [
				'Left Navigation Sidebar: Houses module links filtered automatically by your RBAC role and direct permissions (Vendors, Venues, Creatives, Users, Delivery, Simulator, Reports, Tracking Logs).',
				'Top Header Bar: Displays platform title, signed-in account name and role badge, quick link to Public Docs, and Logout.',
				'KPI Summary Strip & Tabs: Real-time summary cards sit above tab switchers and dynamic filter toolbars.',
				'Search, Filter Toolbar & Action Table: Instant search, dropdown filters, Refresh, RBAC-gated Create button at top-right, and pinned row Actions.',
			],
			image: { src: '/images/docs/venues.png', caption: 'DOOH CMS workspace layout: Left sidebar navigation, top header, KPI summary cards, filter bar, and pinned row actions' },
		},
		{
			id: 'stakeholder-roles',
			heading: '3. Stakeholder Roles & Daily Responsibilities',
			table: {
				headers: ['Role', 'Primary Focus', 'Key Modules Used Daily'],
				rows: [
					['Super Admin / Admin', 'Full network governance, creative moderation, campaign QA, and user/RBAC administration.', 'All 11 Modules (Auth, User, Vendor, Venue, Creative, Delivery, Simulator, Report, Log, Docs, Core)'],
					['Operator / Ad Ops', 'Onboard venues/screens, upload creatives, configure campaigns/line items, and verify playback.', 'Vendors, Venues & Screens, Creatives, Delivery, Simulator, Reports, Tracking Logs'],
					['Media Owner (Vendor)', 'Manage assigned venues and LED screens, monitor screen online health, and track supply performance.', 'Vendors, Venues & Screens, Simulator, Reports, Tracking Logs'],
					['Viewer / Finance Auditor', 'Read-only KPI monitoring, Proof-of-Play verification, and monthly CSV billing reconciliation.', 'Reports, Tracking Logs'],
				],
			},
		},
		{
			id: 'lifecycle',
			heading: '4. End-to-End 6-Stage Operational Lifecycle',
			table: {
				headers: ['Stage', 'Module', 'Primary Owner', 'Outcome'],
				rows: [
					['1. Access & Governance', 'Auth & User (Users, Roles, Permissions)', 'Admin', 'Accounts created with Sanctum auth, optional Email OTP, and least-privilege RBAC'],
					['2. Supply Onboarding', 'Vendor & Venue (Venues, Screens)', 'Admin / Media Owner', 'Locations and LED screens registered with specs, GPS pins, and HMAC secret keys'],
					['3. Media Compliance', 'Creative', 'Operator / Admin', 'Image/GIF, Video, HTML5, or VAST creatives uploaded, previewed, and approved'],
					['4. Campaign Delivery', 'Delivery (Campaigns & Line Items)', 'Operator / Admin', 'Flight dates, pacing, caps, screens, and approved creatives scheduled into ad loops'],
					['5. Pre-Flight QA', 'Simulator', 'Ad Ops / QA', 'Live ad loop, VAST orientation filtering, and real tracking beacons verified'],
					['6. Proof-of-Play Audit', 'Report & Log', 'Ops / Finance / Client', 'KPI trends analyzed and sanitized Proof-of-Play CSVs exported'],
				],
			},
		},
		{
			id: 'entity-hierarchy',
			heading: '5. Core Entity Hierarchy & Data Isolation',
			bullets: [
				'Vendor (Media Owner) -> owns multiple Venues -> each Venue hosts multiple Screens.',
				'Campaign -> contains multiple Line Items -> each Line Item targets selected Screens and attaches Approved Creatives.',
				'Edge Players / Simulator -> fetch cached ad loop playlists -> send verified IMP/COMPLETE beacons into Report & Log.',
			],
			callout: {
				type: 'info',
				title: 'Automatic RBAC & Ownership Isolation',
				body: 'Every CMS API endpoint enforces Sanctum authentication, module permissions, two-tier read/write rate limits, and owner-scoped queries so Media Owners only access their own supply.',
			},
		},
	],
};
