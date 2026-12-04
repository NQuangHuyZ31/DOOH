import { DOCS_CATEGORIES_PART_1 } from './docsPart1';
import { DOCS_CATEGORIES_PART_2 } from './docsPart2';
import { DOCS_CATEGORIES_PART_3 } from './docsPart3';
import type { DocsArticle, DocsCategory } from './docsTypes';

export type { DocsArticle, DocsCallout, DocsCategory, DocsSection, DocsTableSpec } from './docsTypes';

export const DOCS_OVERVIEW_PILLARS = [
	{ title: 'Supply & Screen Hub', desc: 'Manage Media Owners, GPS-mapped Venues, LED/LCD display specs, and live device connectivity.', slug: 'venue-management' },
	{ title: 'Creative Compliance', desc: 'Batch upload Image/GIF, MP4, HTML5 ZIP, or VAST XML with orientation matching and approval gates.', slug: 'creative-upload-and-review' },
	{ title: 'Dynamic Ad-Loop Delivery', desc: 'Schedule Campaigns and Line Items with ASAP/Even pacing, daily/lifetime caps, and live loop previews.', slug: 'campaign-management' },
	{ title: 'Simulator & Proof-of-Play', desc: 'Verify visual LED playback before launch and audit timestamped IMP/COMPLETE logs with safe CSV export.', slug: 'screen-simulator' },
];

export const DOCS_QUICK_WORKFLOW = [
	{ step: '01', title: 'Onboard Vendor', desc: 'Register Media Owner & manage Partner Ingestion API Key.', slug: 'vendor-management' },
	{ step: '02', title: 'Register Venues & Screens', desc: 'Map GPS venues, configure screen specs, and loop pacing.', slug: 'venue-management' },
	{ step: '03', title: 'Upload & Approve Creatives', desc: 'Batch upload Image/GIF, MP4, HTML5 ZIP, or VAST & preview.', slug: 'creative-upload-and-review' },
	{ step: '04', title: 'Launch Campaigns & Line Items', desc: 'Set flight dates, pacing, caps, screens, and approved creatives.', slug: 'line-item-and-pacing' },
	{ step: '05', title: 'Verify in Simulator', desc: 'Preview live LED playback, test screens, and verify beacons.', slug: 'screen-simulator' },
	{ step: '06', title: 'Audit Reports & PoP Logs', desc: 'Review KPI dashboards, Proof-of-Play logs, and export CSVs.', slug: 'campaign-reports' },
];

export const DOCS_CATEGORIES: DocsCategory[] = [...DOCS_CATEGORIES_PART_1, ...DOCS_CATEGORIES_PART_2, ...DOCS_CATEGORIES_PART_3];

export const ALL_DOCS_ARTICLES: DocsArticle[] = DOCS_CATEGORIES.flatMap((cat) => cat.articles);
