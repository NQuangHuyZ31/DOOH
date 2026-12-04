import type { DocsCategory } from './docsTypes';

export const DOCS_CATEGORIES_PART_2: DocsCategory[] = [
	{
		id: 'creative-media',
		title: '3. Creative & Media Management',
		shortTitle: 'Creative & Media',
		description: 'Supported media formats, batch creative upload, live preview, and approval moderation workflow.',
		articles: [
			{
				slug: 'creative-formats',
				categoryId: 'creative-media',
				title: 'Supported Creative Formats & Specifications',
				summary: 'Technical specifications for Image/GIF, MP4 Video, HTML5 ZIP bundles, and VAST XML tags before uploading.',
				roles: ['Advertiser', 'Admin'],
				readMinutes: 5,
				sections: [
					{
						id: 'format-matrix',
						heading: 'Technical Specification Matrix',
						paragraphs: [
							'Every creative uploaded to DOOH CMS is automatically validated for file type, dimensions, aspect ratio, orientation, and duration so edge players never freeze or render stretched visuals.',
						],
						table: {
							headers: ['Format', 'Allowed Files / Source', 'Recommended Specs', 'Key Validation Rules'],
							rows: [
								['Image / GIF', 'JPG, PNG, WebP, GIF', '1920x1080 (16:9) or 1080x1920 (9:16)', 'GIF uploads automatically generate a static thumbnail for fast library browsing'],
								['Video', 'MP4 (H.264 / AAC)', '1080p, 30fps, 10-15s matching screen slot', 'Avoid unsupported codecs; duration must align with target screen slot'],
								['HTML5 Bundle', 'ZIP archive containing index.html', 'Self-contained CSS/JS/assets, responsive viewport', 'Rendered inside a sandboxed iframe; avoid external blocking scripts'],
								['VAST XML', 'External HTTPS VAST 3.0/4.0 Tag URL', 'Valid linear MediaFile MP4 with tracking nodes', 'CMS validates XML syntax and checks reachable media assets'],
							],
						},
					},
					{
						id: 'orientation-rule',
						heading: 'Orientation & Slot Duration Best Practices',
						bullets: [
							'Landscape screens (Width > Height, e.g., 1920x1080) only match Landscape creatives when attaching assets in Delivery.',
							'Portrait screens (Height > Width, e.g., 1080x1920) only match Portrait creatives — never upload sideways images.',
							'Match creative duration (e.g., 15s) to the target screen slot duration to keep the 120s loop timing predictable.',
						],
					},
				],
			},
			{
				slug: 'creative-upload-and-review',
				categoryId: 'creative-media',
				title: 'Creative Library, Upload, Preview & Moderation',
				summary: 'Step-by-step instructions for browsing, batch uploading, previewing, approving, rejecting, and deleting creatives.',
				roles: ['Advertiser', 'Admin'],
				readMinutes: 7,
				sections: [
					{
						id: 'creative-library-browse',
						heading: '1. Browse, Search & Filter Creative Library',
						steps: [
							'Click "Creatives" in the left sidebar to open the Creative Library.',
							'Use the search bar to locate assets by Creative Name or Creative Code.',
							'Filter by Media Type (Image, Video, HTML5, VAST) and Approval Status (Pending, Approved, Rejected).',
							'Review each row for thumbnail preview, resolution/orientation badge, duration, file size, and approval status.',
						],
						image: { src: '/images/docs/creatives.png', caption: 'Creative Library showing thumbnails, format/status filters, and moderation actions' },
					},
					{
						id: 'creative-batch-upload',
						heading: '2. Batch Upload or Create New Creatives',
						steps: [
							'Click "+ Upload Creatives" at the top-right to open the Upload Creatives modal.',
							'Choose the media source: drag-and-drop one or multiple Image/GIF/Video/HTML5 ZIP files, or switch to the VAST URL option for external ad tags.',
							'For each queued creative, enter a clear Creative Name and set the Playback Duration in seconds (auto-detected for videos).',
							'Review the auto-extracted dimensions and orientation tags to confirm they match your target screens.',
							'Click "Upload / Submit". Newly uploaded creatives enter "Pending" status until reviewed by an authorized Admin.',
						],
						image: { src: '/images/docs/creative-form.png', caption: 'Upload Creatives modal supporting batch file staging and per-asset metadata' },
					},
					{
						id: 'creative-live-preview',
						heading: '3. Preview Creatives Before Approval',
						steps: [
							'Click the Preview (eye) icon in the Actions column of any creative row.',
							'Inspect the full-resolution Image, play back the MP4 Video, test interactive HTML5 rendering, or verify VAST playback directly inside the modal.',
							'Verify aspect ratio, text legibility at distance, brand compliance, and playback smoothness before approving.',
						],
						image: { src: '/images/docs/creative-preview.png', caption: 'Creative Preview modal rendering media playback and technical asset details' },
					},
					{
						id: 'creative-approve-reject-delete',
						heading: '4. Approve, Reject, Edit & Delete Creatives',
						steps: [
							'Approve: Admins click the Approve (check) action on a Pending creative. Once Approved, the creative becomes selectable in Delivery Line Items.',
							'Reject: Admins click the Reject (cross) action and provide a clear rejection reason (e.g., wrong aspect ratio, unreadable text, duration mismatch) so the advertiser can fix and re-upload.',
							'Edit: Click the Edit (pencil) icon to update the creative name, duration, or replace the media file.',
							'Delete: Click the Delete (trash) icon and confirm to remove obsolete assets that are no longer attached to active line items.',
						],
						callout: {
							type: 'success',
							title: 'Compliance Gate',
							body: 'Only creatives with status "Approved" are eligible to appear in the Delivery Creative Library and broadcast on live DOOH screens.',
						},
					},
				],
			},
		],
	},
	{
		id: 'campaign-delivery',
		title: '4. Campaign & Delivery Engine',
		shortTitle: 'Campaign & Delivery',
		description: 'Create campaigns, configure line item pacing and screen targeting, attach creatives, and preview live ad loops.',
		articles: [
			{
				slug: 'campaign-management',
				categoryId: 'campaign-delivery',
				title: 'Campaigns & Delivery Dashboard',
				summary: 'Manage advertising campaigns, flight periods, advertiser ownership, and status transitions.',
				roles: ['Admin', 'Advertiser'],
				readMinutes: 6,
				sections: [
					{
						id: 'delivery-dashboard',
						heading: '1. Navigate the Delivery Dashboard',
						steps: [
							'Click "Delivery" in the left sidebar to open the Campaign & Delivery Dashboard.',
							'Use the top tabs to switch between "Campaigns" (high-level booking contracts) and "Line Items & Pacing" (execution rules, screen targeting, and creative playlists).',
							'Use the search box and Status filter (Draft, Active, Paused, Completed) to find campaigns quickly.',
						],
						image: { src: '/images/docs/delivery.png', caption: 'Delivery Dashboard displaying Campaigns and Line Items & Pacing management tabs' },
					},
					{
						id: 'campaign-create-edit',
						heading: '2. Create or Edit a Campaign',
						steps: [
							'On the "Campaigns" tab, click "+ Create Campaign" (or the Edit icon on an existing campaign row).',
							'Enter a descriptive Campaign Name (recommended format: Brand - Initiative - Month/Year).',
							'Select the Advertiser / Client owner and set the overall Campaign Start Date and End Date.',
							'Enter optional Total Budget / Notes and choose the initial Status (start in Draft while building line items, then switch to Active when ready to serve).',
							'Click "Save" to create the campaign.',
						],
						image: { src: '/images/docs/campaign-form.png', caption: 'Create New Campaign modal for configuring campaign identity, flight window, and status' },
					},
					{
						id: 'campaign-pause-delete',
						heading: '3. Pause, Resume & Delete Campaigns',
						steps: [
							'Pause / Resume: Edit the campaign and switch Status between Active and Paused. Pausing immediately excludes all child line items from live screen playlists.',
							'Delete: Click the Delete (trash) icon on a Draft or completed campaign and confirm. Avoid deleting campaigns that already have billed Proof-of-Play history; mark them Completed instead.',
						],
					},
				],
			},
			{
				slug: 'line-item-and-pacing',
				categoryId: 'campaign-delivery',
				title: 'Line Items, Pacing, Caps & Creative Binding',
				summary: 'Configure flight dates, priority, pacing modes, daily/lifetime caps, screen targeting, and approved creative attachments.',
				roles: ['Admin', 'Advertiser'],
				readMinutes: 8,
				sections: [
					{
						id: 'line-item-create-edit',
						heading: '1. Create or Edit a Line Item',
						steps: [
							'Switch to the "Line Items & Pacing" tab on the Delivery page and click "+ Create Line Item" (or click Edit on an existing line item).',
							'Select the parent Campaign and enter a clear Line Item Name (e.g., "HCMC Malls - Landscape 15s").',
							'Set Flight Start and End Dates (must fall within the parent campaign window).',
							'Configure Priority (higher priority wins contested slots) and Pacing Mode (ASAP or Even).',
							'Set optional Daily Impression Cap and Lifetime Impression Cap to prevent over-delivery.',
							'Select one or more target Screens (or Venues) where this line item should play.',
						],
						image: { src: '/images/docs/line-item-form.png', caption: 'Create New Line Item modal with flight dates, pacing mode, caps, and screen targeting' },
					},
					{
						id: 'line-item-creative-library',
						heading: '2. Attach Approved Creatives from the Library',
						steps: [
							'Inside the Line Item modal, click "Choose from Library" to open the matched Creative Library picker.',
							'Notice the automatic orientation match banner (for example: "Matched: LANDSCAPE") — only Approved creatives matching the selected screen orientation are listed.',
							'Select one or more approved creatives to rotate within this line item and click Confirm/Apply.',
							'Click "Save Line Item". If both the Campaign and Line Item are Active and within flight dates, delivery cache refreshes automatically.',
						],
						image: { src: '/images/docs/creative-library-modal.png', caption: 'Creative Library picker modal filtering Approved creatives by matched screen orientation' },
					},
					{
						id: 'pacing-comparison',
						heading: '3. Understanding Pacing Modes & Priority',
						table: {
							headers: ['Setting', 'Behavior', 'When to Use'],
							rows: [
								['ASAP Pacing', 'Serves eligible slots as rapidly as possible until Daily or Lifetime Cap is reached.', 'Flash sales, event countdowns, or short 1-3 day bursts.'],
								['Even Pacing', 'Spreads impressions evenly across operating hours of the day to avoid exhausting budget by noon.', 'Standard brand awareness campaigns running 1-4 weeks.'],
								['Priority (1-10)', 'Higher priority line items receive slot preference ahead of standard/filler campaigns.', 'Guaranteed premium sponsorships vs. remnant inventory.'],
							],
						},
					},
				],
			},
			{
				slug: 'playlist-preview-and-engine',
				categoryId: 'campaign-delivery',
				title: 'Live Playlist Preview & Eligibility Engine',
				summary: 'Inspect the exact ad loop generated for any screen before going live and understand how the delivery engine selects slots.',
				roles: ['Admin', 'Advertiser', 'Media Owner'],
				readMinutes: 5,
				sections: [
					{
						id: 'preview-ad-loop',
						heading: '1. Preview Live Ad Loop for Any Screen',
						steps: [
							'On the "Line Items & Pacing" tab of the Delivery page, select a target Screen from the screen preview selector toolbar.',
							'Click "Preview Ad Loop" to open the Live Ad Loop Playlist Preview modal.',
							'Inspect every scheduled slot in order: Creative thumbnail, Line Item name, slot duration, and total loop duration.',
							'If an expected creative is missing, verify the five eligibility rules below before contacting engineering.',
						],
						image: { src: '/images/docs/playlist-preview.png', caption: 'Live Ad Loop Playlist Preview modal showing ordered slots for a selected screen' },
					},
					{
						id: 'eligibility-checklist',
						heading: '2. Five-Point Playlist Eligibility Rules',
						bullets: [
							'1. Screen Status is Active and belongs to an Active Venue and Active Vendor.',
							'2. Parent Campaign Status is Active and current time is within Campaign Start/End dates.',
							'3. Line Item Status is Active, current time is within Line Item Flight dates, and Daily/Lifetime Caps are not exhausted.',
							'4. Line Item targets the selected Screen.',
							'5. Attached Creative has Status = Approved and matches the Screen orientation.',
						],
						callout: {
							type: 'info',
							title: 'Automatic Playlist Refresh',
							body: 'Whenever you activate, pause, edit, or re-assign a Campaign, Line Item, Creative, or Screen, the delivery playlist cache invalidates automatically so edge players pick up changes on their next poll.',
						},
					},
				],
			},
		],
	},
];
