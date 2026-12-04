import type { DocsCategory } from './docsTypes';

export const DOCS_CATEGORIES_PART_3: DocsCategory[] = [
	{
		id: 'operations-verification',
		title: '5. Operations, Reports & Proof-of-Play',
		shortTitle: 'Ops & Proof-of-Play',
		description: 'Simulate live LED playback, monitor campaign KPIs, audit verified Proof-of-Play logs, and export billing CSVs.',
		articles: [
			{
				slug: 'screen-simulator',
				categoryId: 'operations-verification',
				title: 'Screen Simulator & Live QA Testing',
				summary: 'Add test screens, sync with CMS playlists, verify visual LED loop playback, and inspect real-time tracking beacons.',
				roles: ['Admin', 'Media Owner', 'Advertiser'],
				readMinutes: 6,
				sections: [
					{
						id: 'simulator-playback',
						heading: '1. Launch & Verify Live LED Playback',
						steps: [
							'Click "Simulator" in the left sidebar (or click the Play icon next to any screen on the Venues page).',
							'From the Partner Screen Inventory panel, click "Add to Wall" on a synced screen to mount its virtual LED frame onto the stage.',
							'Watch the active creative loop play inside the realistic LED bezel (Landscape 16:9 or Portrait 9:16) with slot countdown timer.',
							'Inspect the live event log panel to confirm that Impression (IMP) and Completion (COMPLETE) beacons fire cleanly at slot start and end.',
							'Use the wall controls to refresh the playlist, pause/resume playback, or remove a screen from the preview wall.',
						],
						image: { src: '/images/docs/simulator.png', caption: 'Screen Simulator displaying synced partner screen inventory, LED frame playback, and live telemetry' },
					},
					{
						id: 'simulator-local-screen',
						heading: '2. Add a Partner Local Screen for Testing',
						steps: [
							'Click "+ Add Local Screen" in the Simulator toolbar to open the Add Partner Local Screen modal.',
							'Enter a descriptive Local Screen Name, physical Resolution (Width x Height), and Orientation.',
							'Click "Save Local Screen" to add it to your local Simulator inventory for staging and pairing.',
						],
						image: { src: '/images/docs/simulator-local-screen.png', caption: 'Add Partner Local Screen modal for staging new test screens in Simulator' },
					},
					{
						id: 'simulator-sync-key',
						heading: '3. Sync a Local Screen with CMS Credentials',
						steps: [
							'For any unsynced local screen in the inventory, click "Sync with API Key" to open the Sync modal.',
							'Enter the target Screen Code and Player API credentials provisioned from the Venues -> Screens module.',
							'Confirm to pair the virtual screen. Its status updates to SYNCED and it begins pulling live playlists from the Delivery Engine.',
						],
						callout: {
							type: 'warning',
							title: 'Test Traffic Awareness',
							body: 'Simulator sessions targeting live production screens fire real Proof-of-Play beacons. Use dedicated QA/test screens for routine training and creative checks so client billing numbers stay clean.',
						},
					},
				],
			},
			{
				slug: 'campaign-reports',
				categoryId: 'operations-verification',
				title: 'Campaign Reports & Safe CSV Export',
				summary: 'Filter performance metrics, interpret KPI summary cards and charts, inspect breakdowns, and export billing-ready CSV files.',
				roles: ['Admin', 'Media Owner', 'Advertiser', 'Viewer'],
				readMinutes: 5,
				sections: [
					{
						id: 'report-filters-kpis',
						heading: '1. Filter Performance & Read KPI Dashboards',
						steps: [
							'Click "Reports" in the left sidebar to open Campaign Reports.',
							'Select your reporting Date Range using the calendar picker.',
							'Optionally narrow the scope by Campaign, Line Item, Venue, or Screen.',
							'Review the top KPI cards (Total Impressions, Completed Plays, Completion Rate, Active Screens) and daily delivery trend charts.',
							'Scroll to the breakdown table to compare delivery across campaigns, line items, venues, or individual screens.',
						],
						image: { src: '/images/docs/reports.png', caption: 'Campaign Reports dashboard with multi-dimensional filters, KPI summary, and export toolbar' },
					},
					{
						id: 'report-csv-export',
						heading: '2. Export Campaign Report to CSV',
						steps: [
							'Confirm all active Date Range and entity filters match the exact billing period required.',
							'Click "Export CSV" at the top-right corner.',
							'Wait for the download to complete and open the file in Excel or Google Sheets.',
							'All exported cells are automatically sanitized against spreadsheet formula injection so finance teams can open reports safely.',
						],
					},
				],
			},
			{
				slug: 'tracking-logs',
				categoryId: 'operations-verification',
				title: 'Tracking Logs (Proof-of-Play Audit)',
				summary: 'Search raw timestamped playback beacons, audit individual ad plays, and export Proof-of-Play CSV logs for clients.',
				roles: ['Admin', 'Media Owner', 'Advertiser', 'Viewer'],
				readMinutes: 5,
				sections: [
					{
						id: 'logs-filter-audit',
						heading: '1. Filter & Inspect Proof-of-Play Events',
						steps: [
							'Click "Tracking Logs" in the left sidebar to open the Proof-of-Play audit table.',
							'Set the Date Range picker (timestamps are displayed in local UTC+7 timezone).',
							'Filter by Event Type (IMP for playback start, COMPLETE for full slot completion), Line Item, Screen, or Creative.',
							'Verify each row displays exact Played At timestamp, Event badge, Line Item code, Screen/Venue name, and Creative asset played.',
							'Click "Refresh" to pull newly ingested events from active screens.',
						],
						image: { src: '/images/docs/logs.png', caption: 'Tracking Logs (Proof-of-Play) table showing timestamped IMP and COMPLETE beacons with filters' },
					},
					{
						id: 'logs-csv-export',
						heading: '2. Export Proof-of-Play Audit CSV',
						steps: [
							'Filter Tracking Logs to the specific Campaign/Line Item and Date Range requested by the advertiser.',
							'Click "Export CSV" at the top-right to download the row-level Proof-of-Play audit trail.',
							'Attach the CSV alongside the Campaign Report summary when issuing monthly reconciliation statements.',
						],
						callout: {
							type: 'info',
							title: 'Why IMP and COMPLETE Counts May Differ Slightly',
							body: 'An IMP beacon fires when a creative begins rendering, while COMPLETE fires after the full slot finishes. Small differences (1-2%) can occur if a screen reboots or loses power mid-slot.',
						},
					},
				],
			},
		],
	},
	{
		id: 'training-reference',
		title: '6. Training Labs, API & Troubleshooting',
		shortTitle: 'Training & Reference',
		description: 'Interactive onboarding labs with checklists, Partner/Player API reference, troubleshooting playbook, and DOOH glossary.',
		articles: [
			{
				slug: 'training-labs',
				categoryId: 'training-reference',
				title: 'Hands-On Training Labs (Interactive)',
				summary: 'Practice real-world DOOH workflows using interactive checklists designed for new Ad Ops, Media Owners, and QA staff.',
				roles: ['All Roles'],
				readMinutes: 10,
				sections: [
					{
						id: 'lab-1-launch',
						heading: 'Lab 1: End-to-End Test Campaign Launch (20 mins)',
						paragraphs: ['Goal: Onboard a test venue and screen, approve a landscape creative, schedule a line item, and verify live Proof-of-Play in Simulator and Tracking Logs.'],
						checklist: [
							'Create a test Vendor (or select an existing staging Vendor) in Vendors.',
							'Create a test Venue with valid GPS coordinates and confirm it appears on View on Map.',
							'Register a 1920x1080 Landscape Screen (120s loop, 15s slot) under that Venue.',
							'Upload a 1920x1080 JPG/MP4 creative in Creatives, inspect it in Creative Preview, and Approve it.',
							'Create an Active Campaign and Active Line Item in Delivery targeting your test Screen and Approved Creative.',
							'Open Preview Ad Loop in Delivery and confirm your creative appears in the generated slots.',
							'Open the Screen in Simulator, confirm playback starts, and verify IMP + COMPLETE rows appear in Tracking Logs.',
						],
					},
					{
						id: 'lab-2-moderation',
						heading: 'Lab 2: Creative Rejection & Orientation Mismatch QA (10 mins)',
						paragraphs: ['Goal: Practice enforcing creative quality gates so incompatible assets never reach live LED screens.'],
						checklist: [
							'Upload a Portrait (1080x1920) test image in Creatives and leave it in Pending status.',
							'Confirm the Pending creative does NOT appear in Delivery -> Choose from Library.',
							'Reject the creative with a clear comment explaining the issue, then verify the Rejected status badge.',
							'Upload a corrected Landscape (1920x1080) asset, preview it, approve it, and confirm it now appears in the Landscape Creative Library.',
						],
					},
					{
						id: 'lab-3-reconciliation',
						heading: 'Lab 3: Monthly Client Proof-of-Play Reconciliation (10 mins)',
						paragraphs: ['Goal: Produce a clean client delivery report and raw Proof-of-Play audit package.'],
						checklist: [
							'Open Reports, select a 7-day date range, and filter to a single Campaign.',
							'Verify Total Impressions, Completion Rate, and per-screen breakdown.',
							'Export the Campaign Report CSV and verify columns open cleanly without formatting warnings.',
							'Open Tracking Logs with the identical Date Range and Line Item filter, inspect IMP/COMPLETE timestamps, and export the Audit CSV.',
						],
					},
				],
			},
			{
				slug: 'partner-api-integration',
				categoryId: 'training-reference',
				title: 'Partner & Edge Player API Reference',
				summary: 'Sanitized integration reference for hardware players and partner CMS connectors fetching playlists and reporting beacons.',
				roles: ['Admin', 'Media Owner'],
				readMinutes: 6,
				sections: [
					{
						id: 'api-playlist',
						heading: '1. Fetch Active Screen Playlist',
						paragraphs: ['Edge players poll this endpoint on startup and at regular intervals to retrieve the ordered ad loop for their assigned screen. Replace placeholders with your provisioned environment values.'],
						codeBlock: {
							label: 'HTTP GET — Fetch Screen Playlist',
							code: `GET https://<your-api-domain>/api/v1/delivery/playlist?screen_code=<SCREEN_CODE>
X-API-Key: <YOUR_SCREEN_API_KEY>

// 200 OK (Example Response)
{
  "screen_code": "SCR-CITY-MALL-01",
  "loop_duration": 120,
  "items": [
    {
      "line_item_id": 101,
      "creative_id": 502,
      "type": "video",
      "media_url": "https://<your-cdn-domain>/media/sample-15s.mp4",
      "duration": 15,
      "tracking": {
        "impression_url": "https://<your-tracking-domain>/api/v1/tracking/impression",
        "complete_url": "https://<your-tracking-domain>/api/v1/tracking/complete"
      }
    }
  ]
}`,
						},
					},
					{
						id: 'api-tracking',
						heading: '2. Report Proof-of-Play & Heartbeat Beacons',
						paragraphs: ['Players fire an impression beacon when a slot begins rendering, a complete beacon when playback finishes, and a periodic heartbeat so CMS displays Online connectivity.'],
						codeBlock: {
							label: 'HTTP POST — Proof-of-Play Beacon',
							code: `POST https://<your-tracking-domain>/api/v1/tracking/impression
Content-Type: application/json
X-API-Key: <YOUR_SCREEN_API_KEY>
X-Signature: <HMAC_SHA256_SIGNATURE>

{
  "event_id": "evt_01JXYZEXAMPLE999",
  "screen_code": "SCR-CITY-MALL-01",
  "line_item_id": 101,
  "creative_id": 502,
  "played_at": "2026-12-04T10:15:00Z"
}`,
						},
						callout: {
							type: 'warning',
							title: 'Security Notice',
							body: 'Always send API requests over HTTPS, store signing secrets in secure device environment variables, and generate a unique event_id per play to guarantee accurate deduplication.',
						},
					},
				],
			},
			{
				slug: 'troubleshooting-and-glossary',
				categoryId: 'training-reference',
				title: 'Troubleshooting Playbook & DOOH Glossary',
				summary: 'Fast diagnosis table for common operational issues plus standard Digital Out-of-Home terminology.',
				roles: ['All Roles'],
				readMinutes: 6,
				sections: [
					{
						id: 'troubleshooting-matrix',
						heading: 'Common Issues & Immediate Fixes',
						table: {
							headers: ['Symptom', 'Most Likely Cause', 'Resolution Steps'],
							rows: [
								['Screen shows blank / empty playlist', 'No active Line Item targets the screen, or flight dates/caps expired.', 'Open Delivery -> Preview Ad Loop for the screen; verify Campaign, Line Item, and Creative are all Active/Approved and within dates.'],
								['Creative missing in Choose from Library', 'Creative is still Pending/Rejected or its orientation does not match the screen.', 'Check Creatives status (must be Approved) and compare Landscape vs. Portrait orientation against the target screen.'],
								['Cannot delete Vendor or Venue', 'Active child Venues or Screens are still attached (safety delete guard).', 'Set child Screens to Inactive and delete or reassign them before deleting the parent Venue or Vendor.'],
								['Screen stays Offline in Venues Hub', 'Edge player network outage, wrong Screen Code, or rotated API credentials.', 'Verify player internet access and confirm device credentials match the Screen Credentials dialog.'],
								['No rows appearing in Tracking Logs', 'Date range filter excludes today, or player beacons are failing authentication.', 'Widen the Date Range filter first; test the screen in Simulator to verify beacon ingestion end-to-end.'],
							],
						},
					},
					{
						id: 'dooh-glossary',
						heading: 'DOOH Operational Glossary',
						table: {
							headers: ['Term', 'Definition'],
							rows: [
								['DOOH', 'Digital Out-of-Home — networked digital billboards, mall LEDs, airport displays, and elevator screens.'],
								['Loop / Slot Duration', 'Total repeating cycle length (e.g., 120 seconds) divided into individual ad slots (e.g., eight 15-second slots).'],
								['OTS (Opportunity to See)', 'Estimated daily footfall or audience traffic passing a venue location.'],
								['PoP (Proof-of-Play)', 'Timestamped, verified playback evidence (IMP and COMPLETE beacons) used for client reporting and billing.'],
								['Pacing (ASAP vs. Even)', 'Delivery control that either spends impression caps immediately (ASAP) or distributes plays smoothly across the day (Even).'],
								['VAST', 'Video Ad Serving Template — standard XML format for fetching third-party video ads and firing external tracking URLs.'],
							],
						},
					},
				],
			},
		],
	},
];
