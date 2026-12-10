import type { DocsArticle } from './docsTypes';

export const referenceDocs: DocsArticle[] = [
	{
		slug: 'training-labs',
		categoryId: 'training-reference',
		title: 'Hands-On Training Labs (Interactive)',
		summary: 'Practice end-to-end DOOH workflows using interactive checklists for Ad Ops, Media Owners, and QA engineers.',
		roles: ['All Roles'],
		readMinutes: 10,
		sections: [
			{
				id: 'lab-1-launch',
				heading: 'Lab 1: End-to-End Test Campaign Launch (20 mins)',
				paragraphs: ['Goal: Onboard a test venue and screen, approve a landscape creative, schedule a line item, and verify live Proof-of-Play in Simulator, Reports, and Tracking Logs.'],
				checklist: [
					'Create or select a staging Vendor in Vendors (/admin/vendors).',
					'Create a test Venue with valid GPS coordinates and confirm it appears on View on Map.',
					'Register a 1920x1080 Landscape Screen (120s loop, 15s slot) under that Venue and view its Player Auth Key.',
					'Upload a 1920x1080 JPG/MP4 creative in Creatives, inspect it in Creative Preview, and Approve it.',
					'Create an Active Campaign and Active Line Item in Delivery targeting your test Screen and Approved Creative.',
					'Open Preview Ad Loop in Delivery and confirm your creative appears in the generated slots.',
					'Sync the Screen in Simulator, confirm playback starts, and verify imp + complete rows appear in Tracking Logs and Reports.',
				],
			},
			{
				id: 'lab-2-moderation',
				heading: 'Lab 2: Creative Rejection & Orientation Mismatch QA (10 mins)',
				paragraphs: ['Goal: Enforce creative quality gates so unapproved or wrong-orientation assets never reach live LED screens.'],
				checklist: [
					'Upload a Portrait (1080x1920) test image in Creatives and leave it in Pending Review status.',
					'Confirm the Pending creative does NOT appear in Delivery -> Choose from Library.',
					'Reject the creative with a clear rejection reason, then verify the Rejected status badge.',
					'Upload a corrected Landscape (1920x1080) asset, preview it, approve it, and confirm it appears in the Landscape library.',
				],
			},
			{
				id: 'lab-3-reconciliation',
				heading: 'Lab 3: Monthly Client Proof-of-Play Reconciliation (10 mins)',
				paragraphs: ['Goal: Produce a clean client delivery report and raw Proof-of-Play audit package.'],
				checklist: [
					'Open Reports, select a 7-day date range, and filter to a single Campaign.',
					'Verify Total Impressions, Completion Rate, Hourly trend, and per-screen breakdown.',
					'Export the Summary / Daily Detail CSV and confirm columns open cleanly in Excel.',
					'Open Tracking Logs with the identical Date Range and Line Item filter, inspect client_hash rows, and export the Audit CSV.',
				],
			},
		],
	},
	{
		slug: 'partner-api-integration',
		categoryId: 'training-reference',
		title: 'Partner & Edge Player Tracking API Reference',
		summary: 'Accurate integration guide for Node.js Tracking & Delivery API: headers (X-DOOH-Screen-Key, X-DOOH-API-Key), playlist, 204 beacons, heartbeat, and screen registration.',
		roles: ['Admin', 'Media Owner'],
		readMinutes: 7,
		sections: [
			{
				id: 'api-playlist',
				heading: '1. Fetch Active Screen Playlist & Signed Tracking URLs',
				paragraphs: ['Edge players poll GET /api/v1/delivery/playlist using X-DOOH-Screen-Key (or Vendors pass X-DOOH-API-Key + ?screen_code=). Each slot returns AES-256-GCM signed tracking URLs.'],
				codeBlock: {
					label: 'HTTP GET — Fetch Screen Playlist',
					code: `GET https://<your-api-domain>/api/v1/delivery/playlist
X-DOOH-Screen-Key: <YOUR_SCREEN_SECRET_KEY>

// 200 OK (Example Response)
{
  "status": "success",
  "data": {
    "screen_id": 12,
    "venue_id": 5,
    "orientation": "landscape",
    "refresh_seconds": 120,
    "total_duration_seconds": 15,
    "slots_count": 1,
    "playlist": [
      {
        "line_item_id": 101,
        "line_item_name": "Brand Launch HCMC",
        "campaign_id": 10,
        "creative_id": 502,
        "type": "video",
        "media_url": "https://<your-cdn-domain>/storage/creatives/sample-15s.mp4",
        "duration": 15,
        "tracking": {
          "imp": "https://<your-api-domain>/api/v1/log/imp/<AES_GCM_TOKEN>",
          "complete": "https://<your-api-domain>/api/v1/log/complete/<AES_GCM_TOKEN>"
        }
      }
    ]
  }
}`,
				},
			},
			{
				id: 'api-tracking',
				heading: '2. Fire 204 Beacons & Screen Heartbeat',
				paragraphs: ['Fire tracking.imp via GET when rendering starts and tracking.complete via GET when the slot finishes (returns 204 No Content). Send heartbeats via POST with X-DOOH-Screen-Key.'],
				codeBlock: {
					label: 'HTTP GET / POST — Beacons & Heartbeat',
					code: `# 1) Impression & Completion Beacons (returns 204 No Content)
GET https://<your-api-domain>/api/v1/log/imp/<AES_GCM_TOKEN>
GET https://<your-api-domain>/api/v1/log/complete/<AES_GCM_TOKEN>

# 2) Screen Heartbeat (Screen auth)
POST https://<your-api-domain>/api/v1/venue/screens/<SCREEN_CODE>/heartbeat
Content-Type: application/json
X-DOOH-Screen-Key: <YOUR_SCREEN_SECRET_KEY>

{
  "player_app_version": "1.2.0",
  "storage_free_mb": 4096
}`,
				},
			},
			{
				id: 'api-partner-screens',
				heading: '3. Partner Screen Registration (Vendor API)',
				paragraphs: ['Media Owners / Partners can register screens programmatically using X-DOOH-API-Key.'],
				codeBlock: {
					label: 'HTTP POST — Partner Screen Registration',
					code: `POST https://<your-api-domain>/api/v1/venue/screens
Content-Type: application/json
X-DOOH-API-Key: <YOUR_VENDOR_API_KEY>

{
  "venue_code": "SGN-LM81",
  "venue_name": "Landmark 81",
  "name": "Main Lobby LED",
  "resolution_width": 1920,
  "resolution_height": 1080,
  "hardware_device_uid": "BOX-SGN-LM81-01"
}`,
				},
				callout: {
					type: 'warning',
					title: 'Auth Header Separation & Rate Limits',
					body: 'Always send requests over HTTPS. Screen keys (X-DOOH-Screen-Key) and Vendor keys (X-DOOH-API-Key) are strictly separated by AuthGuard and protected by Redis rate limiting.',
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
						['Screen shows blank / empty playlist', 'No active Line Item targets the screen, or flight dates/caps expired.', 'Open Delivery -> Preview Ad Loop for the screen; verify Campaign, Line Item, and Creative are Active/Approved and within dates.'],
						['Creative missing in Choose from Library', 'Creative is Pending/Rejected or its orientation does not match the screen.', 'Approve the creative (requires creative.approve) and match Landscape/Portrait/Square/Ribbon orientation to the screen.'],
						['Cannot delete Screen, Creative, Venue, or Vendor', 'Active Line Items still target the Screen/Creative, or child Screens/Venues remain attached.', 'Pause or detach active Line Items before deleting a Screen/Creative; remove child assets before deleting a Venue/Vendor.'],
						['Screen stays Offline in Venues Hub', 'Player network outage, wrong Screen Code, or rotated X-DOOH-Screen-Key.', 'Verify player internet access and update credentials from Venues -> Screens -> Player Auth Key.'],
						['No rows appearing in Tracking Logs', 'Date filter excludes today, or Logstash / LogFlushWorker is not enabled.', 'Widen the Date Range filter; test playback in Simulator and verify Logstash (LOGSTASH_ENABLED=true) or LogFlushWorker is running.'],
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
						['PoP (Proof-of-Play)', 'Timestamped, verified playback evidence (imp and complete beacons) stored in MongoDB for reporting and billing.'],
						['Pacing (ASAP vs. Even)', 'Delivery control that either spends impression caps immediately (ASAP) or distributes plays smoothly across the day (Even).'],
						['VAST', 'Video Ad Serving Template — XML standard for fetching third-party video ads and firing external tracking URLs.'],
					],
				},
			},
		],
	},
];
