import type { DocsArticle } from './docsTypes';

export const deliveryDocs: DocsArticle[] = [
	{
		slug: 'campaign-management',
		categoryId: 'campaign-delivery',
		title: 'Delivery Module: Campaigns & Lifecycle Controls',
		summary: 'Create, search, filter, pause/resume, and manage DOOH advertising campaigns, budgets, and flight windows.',
		roles: ['Operator', 'Advertiser', 'Admin'],
		readMinutes: 5,
		sections: [
			{
				id: 'delivery-dashboard',
				heading: '1. Navigate the Delivery Dashboard',
				steps: [
					'Click "Delivery" (/admin/delivery) in the left sidebar.',
					'Switch between "Campaigns" (booking contracts & flight windows) and "Line Items & Pacing" (execution rules, screen targeting, and creative loops).',
					'Filter by search term or Status (Draft, Active, Paused, Completed).',
				],
				image: { src: '/images/docs/delivery.png', caption: 'Delivery Dashboard displaying Campaigns and Line Items & Pacing management tabs' },
			},
			{
				id: 'campaign-create-edit',
				heading: '2. Create or Edit a Campaign',
				steps: [
					'On the "Campaigns" tab, click "+ Create Campaign" (requires delivery.create) or click Edit on a row (requires delivery.edit).',
					'Enter Campaign Name, Advertiser / Client owner, overall Start Date and End Date, and optional Budget / Notes.',
					'Choose initial Status (Draft while configuring line items, then Active when ready) and click "Save".',
				],
				image: { src: '/images/docs/campaign-form.png', caption: 'Create New Campaign modal for configuring campaign identity, flight window, and status' },
			},
			{
				id: 'campaign-pause-delete',
				heading: '3. Pause, Resume & Delete Campaigns',
				steps: [
					'Pause / Resume: Switch Status between Active and Paused — pausing immediately excludes all child line items and invalidates screen playlist caches.',
					'Delete (requires delivery.delete): Prefer marking billed campaigns as Completed rather than deleting them.',
				],
			},
		],
	},
	{
		slug: 'line-item-and-pacing',
		categoryId: 'campaign-delivery',
		title: 'Delivery Module: Line Items, Pacing, Caps & Creative Binding',
		summary: 'Configure line item flight dates, priority/weight, ASAP vs. Even pacing, daily/lifetime caps, screen targeting, and orientation-matched creatives.',
		roles: ['Operator', 'Advertiser', 'Admin'],
		readMinutes: 8,
		sections: [
			{
				id: 'line-item-create-edit',
				heading: '1. Create or Edit a Line Item',
				steps: [
					'Switch to "Line Items & Pacing" and click "+ Create Line Item" (or Edit on a row).',
					'Select the parent Campaign, enter Line Item Name, and set Flight Start/End Dates (validated against the parent campaign window).',
					'Configure Priority/Weight, CPM Rate, Pacing Mode (ASAP or Even), and optional Daily Impression Cap / Lifetime Target Impressions.',
					'Select target Screens where this line item should broadcast.',
				],
				image: { src: '/images/docs/line-item-form.png', caption: 'Create New Line Item modal with flight dates, pacing mode, caps, and screen targeting' },
			},
			{
				id: 'line-item-creative-library',
				heading: '2. Attach Orientation-Matched Approved Creatives',
				steps: [
					'Inside the Line Item modal, click "Choose from Library" to open the Creative Library picker.',
					'Only Approved creatives matching the selected screen orientation (Landscape, Portrait, Square, or Ribbon) are shown.',
					'Select one or more creatives, apply, and save the Line Item. Affected Redis playlist caches invalidate automatically.',
				],
				image: { src: '/images/docs/creative-library-modal.png', caption: 'Creative Library picker modal filtering Approved creatives by matched screen orientation' },
			},
			{
				id: 'pacing-comparison',
				heading: '3. Pacing Modes, Caps & Lifetime Sync',
				table: {
					headers: ['Setting', 'Behavior', 'When to Use'],
					rows: [
						['ASAP Pacing', 'Serves eligible slots as quickly as possible until Daily or Lifetime Cap is reached.', 'Flash sales, short bursts, or urgent event countdowns.'],
						['Even Pacing', 'Distributes delivery smoothly across operating hours so daily budget is not exhausted early.', 'Standard multi-week brand awareness flights.'],
						['Daily & Lifetime Caps', 'Enforced atomically in Redis Lua on Tracking API and synced from MongoDB every 5 minutes via delivery:sync-impressions.', 'Strict impression guarantees and budget protection.'],
					],
				},
				image: { src: '/images/docs/line-items.png', caption: 'Delivery Line Items & Pacing tab with screen preview selector, filters, and pacing rules' },
			},
		],
	},
	{
		slug: 'playlist-preview-and-engine',
		categoryId: 'campaign-delivery',
		title: 'Delivery Module: Ad-Loop Playlist Engine & Live Preview',
		summary: 'Preview the exact weighted round-robin ad loop generated for any screen and troubleshoot the 5-point eligibility checklist.',
		roles: ['Operator', 'Advertiser', 'Admin', 'Media Owner'],
		readMinutes: 5,
		sections: [
			{
				id: 'preview-ad-loop',
				heading: '1. Preview Live Ad Loop for Any Screen',
				steps: [
					'On "Line Items & Pacing", select a target Screen in the preview selector toolbar and click "Preview Ad Loop".',
					'Inspect the ordered slots: Creative thumbnail, Line Item name, slot duration, and total loop duration.',
				],
				image: { src: '/images/docs/playlist-preview.png', caption: 'Live Ad Loop Playlist Preview modal showing ordered slots for a selected screen' },
			},
			{
				id: 'eligibility-checklist',
				heading: '2. Five-Point Playlist Eligibility Rules',
				bullets: [
					'1. Screen is Active and belongs to an Active Venue and Active Vendor.',
					'2. Parent Campaign is Active and current time (Asia/Ho_Chi_Minh) is within Campaign Start/End dates.',
					'3. Line Item is Active, within Flight dates, and neither Daily Cap nor Lifetime Cap is exhausted.',
					'4. Line Item targets the selected Screen.',
					'5. Attached Creative has Status = Approved and matches the Screen orientation.',
				],
				callout: {
					type: 'info',
					title: 'Automatic Playlist Cache Invalidation',
					body: 'Editing or toggling status on any Campaign, Line Item, Creative, Screen, Venue, or Vendor automatically clears affected Redis playlist:screen:* keys.',
				},
			},
		],
	},
];
