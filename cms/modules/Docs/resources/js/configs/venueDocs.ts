import type { DocsArticle } from './docsTypes';

export const venueDocs: DocsArticle[] = [
	{
		slug: 'venue-management',
		categoryId: 'supply-management',
		title: 'Venue Module: Physical Locations & Interactive GPS Map',
		summary: 'Manage physical DOOH locations, KPI summary cards, Media Owner binding, operating hours, OTS traffic, and interactive Leaflet GPS map.',
		roles: ['Admin', 'Media Owner'],
		readMinutes: 6,
		sections: [
			{
				id: 'venue-hub',
				heading: '1. Navigate the DOOH Screen & Venue Hub',
				steps: [
					'Click "Venues (Screens)" (/admin/venues) in the left sidebar.',
					'Review the top KPI strip: Total Venues, Total Screens, Online/Offline Edge Devices, and Estimated Daily Traffic (OTS).',
					'Switch between the "Screens" tab and "Venues" tab, and use Dynamic Filter Bars (Search, Type, City/Province, Status, Venue).',
				],
				image: { src: '/images/docs/venues-tab.png', caption: 'DOOH Screen & Venue Hub showing the Venues tab, KPI summary cards, and location table' },
			},
			{
				id: 'venue-create-edit',
				heading: '2. Create, Edit & Protect Venue Ownership',
				steps: [
					'Switch to the "Venues" tab and click "+ Add Venue" (requires venue.create) or the Edit icon (requires venue.edit).',
					'Enter Venue Name (use Auto-Generate Code to derive a unique city-prefixed code like SGN-...), Venue Type, Address, City/Province, and GPS Latitude/Longitude.',
					'On the Operations & Contact tab, set Opening/Closing hours (or toggle 24/7), Estimated Daily Traffic (OTS), Contact details, and Status.',
					'Admins can assign Media Owner; non-admin Media Owners are automatically bound to their own account (preventing cross-owner assignment).',
					'Note: Deleting a venue is blocked while it still has attached screens — delete or reassign child screens first.',
				],
				image: { src: '/images/docs/venue-form.png', caption: 'Create New Venue Location modal with vendor binding, address, and GPS fields' },
			},
			{
				id: 'venue-map-view',
				heading: '3. Inspect Venues on the Interactive GPS Map',
				steps: [
					'Click "View on Map" in the top-right toolbar.',
					'Use the quick-search dropdown to fly directly to any mapped venue, or pan/zoom across all pinned locations.',
					'Click any status-colored pin to view its popup with Venue Code, address, Screen count, and Daily OTS.',
				],
				image: { src: '/images/docs/venue-map.png', caption: 'Interactive GPS Venue Map modal displaying pinned DOOH locations' },
			},
		],
	},
	{
		slug: 'screen-management',
		categoryId: 'supply-management',
		title: 'Venue Module: LED Screens, Specs & Edge Player Keys',
		summary: 'Register LED/LCD screens, configure resolutions and loop/slot durations, manage HMAC-scoped secret keys, and enforce delete guards.',
		roles: ['Admin', 'Media Owner'],
		readMinutes: 7,
		sections: [
			{
				id: 'screen-register-edit',
				heading: '1. Register or Edit a Screen Device',
				steps: [
					'On the "Screens" tab, click "+ Register Screen" (requires venue.create) or click Edit on a row (requires venue.edit).',
					'Select a parent Venue you own, enter Screen Name, Spot/Sub-location, and optionally auto-generate a unique Screen Code.',
					'Choose Screen Type and resolution preset (or enter custom Width x Height). Orientation (landscape, portrait, square, ribbon) and Aspect Ratio are auto-derived.',
					'Set Loop Duration (default 120s) and Default Slot Duration (default 15s; validated so slot_duration <= loop_duration).',
					'On Hardware & Physical Specs tab, configure physical dimensions (m), pixel pitch (mm), brightness (nits), audio support, and hardware device UID.',
				],
				image: { src: '/images/docs/screen-form.png', caption: 'Register New Screen Device modal with physical dimensions, orientation, and loop pacing' },
			},
			{
				id: 'screen-actions',
				heading: '2. Row Actions & Delete Protection',
				table: {
					headers: ['Action Icon', 'Required Permission', 'Function'],
					rows: [
						['Play Icon', 'simulator.view', 'Opens the Screen Simulator to test live playlist playback for the screen.'],
						['Key Icon', 'venue.edit', 'Opens Edge Player Credentials modal showing Screen Code and HMAC secret key (hidden from view-only users).'],
						['Pencil Icon', 'venue.edit', 'Updates screen specs, loop/slot settings, or status (automatically evicts Redis playlist cache).'],
						['Trash Icon', 'venue.delete', 'Soft-deletes a screen. Blocked with 422 if targeted by any active Line Item — pause or detach the Line Item first.'],
					],
				},
			},
			{
				id: 'screen-credentials-security',
				heading: '3. Edge Player Credentials & Key Rotation',
				steps: [
					'Click the Key icon (requires venue.edit) to open Edge Player Credentials.',
					'Copy the Screen Code and HMAC-scoped Secret Key into your hardware player environment variables.',
					'To rotate a compromised key, click "Regenerate Key" (POST /admin/api/venue/screen/{id}/regenerate-key, requires venue.edit).',
					'Verify Connectivity transitions from Offline to Online once the player sends heartbeats (automated cron marks screens offline after > 5 minutes without heartbeat).',
				],
				image: { src: '/images/docs/screen-credentials.png', caption: 'Edge Player Credentials modal displaying Screen Code, masked HMAC secret, and Regenerate Key action' },
				callout: {
					type: 'warning',
					title: 'Strict Secret Protection',
					body: 'Screen secret keys are hidden from read-only/viewer responses and authorize playlist delivery plus heartbeat ingestion. Never share real keys in screenshots or public chats.',
				},
			},
		],
	},
];
