import { authDocs } from './authDocs';
import { creativeDocs } from './creativeDocs';
import { deliveryDocs } from './deliveryDocs';
import type { DocsArticle, DocsCategory } from './docsTypes';
import { logDocs } from './logDocs';
import { overviewDocs } from './overviewDocs';
import { referenceDocs } from './referenceDocs';
import { reportDocs } from './reportDocs';
import { simulatorDocs } from './simulatorDocs';
import { userDocs } from './userDocs';
import { vendorDocs } from './vendorDocs';
import { venueDocs } from './venueDocs';

export type { DocsArticle, DocsCallout, DocsCategory, DocsSection, DocsTableSpec } from './docsTypes';

export const DOCS_OVERVIEW_PILLARS = [
	{ title: 'Auth & User RBAC', desc: 'Sanctum sign-in, Email OTP, Roles, Direct Per-User Permissions, and rate-limited access control.', slug: 'users-management' },
	{ title: 'Supply & Screen Hub', desc: 'Media Owners, GPS-mapped Venues, LED/LCD specs, HMAC secret keys, and offline detection.', slug: 'venue-management' },
	{ title: 'Creative Compliance', desc: 'Batch upload Image/GIF, MP4, HTML5 ZIP, or VAST XML with orientation matching and approval gates.', slug: 'creative-upload-and-review' },
	{ title: 'Delivery, Simulator & PoP', desc: 'Ad-loop pacing, virtual LED simulation, KPI growth reports, and MongoDB Proof-of-Play logs.', slug: 'campaign-management' },
];

export const DOCS_QUICK_WORKFLOW = [
	{ step: '01', title: 'Auth & User RBAC', desc: 'Configure roles, direct permissions, and sign in securely.', slug: 'roles-and-permissions' },
	{ step: '02', title: 'Onboard Vendor', desc: 'Register Media Owner, portal link & Partner API Key.', slug: 'vendor-management' },
	{ step: '03', title: 'Register Venues & Screens', desc: 'Map GPS venues, screen specs, loop pacing & player keys.', slug: 'venue-management' },
	{ step: '04', title: 'Upload & Approve Creatives', desc: 'Batch upload Image/GIF, MP4, HTML5 ZIP, or VAST & approve.', slug: 'creative-upload-and-review' },
	{ step: '05', title: 'Launch Campaigns & Line Items', desc: 'Set flight dates, pacing, caps, screens & approved creatives.', slug: 'line-item-and-pacing' },
	{ step: '06', title: 'Simulate, Report & Audit', desc: 'Verify LED playback in Simulator, KPIs in Reports & PoP Logs.', slug: 'screen-simulator' },
];

export const DOCS_CATEGORIES: DocsCategory[] = [
	{
		id: 'getting-started',
		title: '1. Overview, Auth & User RBAC',
		shortTitle: 'Auth & User',
		description: 'System overview, Auth (Sign In, OTP, Reset), and User/Role/Permission RBAC administration.',
		articles: [overviewDocs, authDocs, ...userDocs],
	},
	{
		id: 'supply-management',
		title: '2. Vendor & Venue Supply',
		shortTitle: 'Vendor & Venue',
		description: 'Vendor (Media Owner) onboarding, GPS-mapped Venues, and LED Screens with HMAC credentials.',
		articles: [vendorDocs, ...venueDocs],
	},
	{
		id: 'creative-media',
		title: '3. Creative & Media',
		shortTitle: 'Creative',
		description: 'Supported formats, batch upload, live preview, orientation matching, and approval workflow.',
		articles: creativeDocs,
	},
	{
		id: 'campaign-delivery',
		title: '4. Delivery & Pacing',
		shortTitle: 'Delivery',
		description: 'Campaigns, Line Items, ASAP/Even pacing, daily/lifetime caps, and live ad-loop preview.',
		articles: deliveryDocs,
	},
	{
		id: 'operations-verification',
		title: '5. Simulator, Report & Log',
		shortTitle: 'Simulator, Report & Log',
		description: 'Virtual LED Simulator, KPI & Hourly Reports, MongoDB Proof-of-Play Logs, and safe CSV exports.',
		articles: [simulatorDocs, reportDocs, logDocs],
	},
	{
		id: 'training-reference',
		title: '6. Labs, Tracking API & Playbook',
		shortTitle: 'API & Reference',
		description: 'Interactive training labs, Node.js Tracking API integration reference, troubleshooting, and glossary.',
		articles: referenceDocs,
	},
];

export const ALL_DOCS_ARTICLES: DocsArticle[] = DOCS_CATEGORIES.flatMap((cat) => cat.articles);
