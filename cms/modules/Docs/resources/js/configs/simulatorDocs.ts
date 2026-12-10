import type { DocsArticle } from './docsTypes';

export const simulatorDocs: DocsArticle = {
	slug: 'screen-simulator',
	categoryId: 'operations-verification',
	title: 'Simulator Module: Virtual LED Wall, Local Screens & Live Beacons',
	summary: 'Manage virtual test screens, sync/batch-sync credentials (simulator.control), render multi-format loops with VAST orientation filtering, and verify live beacons.',
	roles: ['Admin', 'Operator', 'Media Owner'],
	readMinutes: 6,
	sections: [
		{
			id: 'simulator-playback',
			heading: '1. Mount Screens & Verify Live LED Loop Playback',
			steps: [
				'Click "Simulator" (/admin/simulator) in the left sidebar (requires simulator.view) or click the Play icon on a screen in Venues.',
				'In the Partner Screen Inventory panel, click "Add to Wall" on a synced screen to mount its virtual LED bezel (Landscape 16:9 or Portrait 9:16).',
				'Watch Image, MP4 Video, sandboxed HTML5, and orientation-filtered VAST creatives loop with live slot countdown and Player Control Bar (Pause, Resume, Next, Refresh).',
				'Inspect the Beacon Summary Card (live IMP / COMPLETE counts) and Event Debug Panel to confirm IMP beacons fire only after creative playback starts, COMPLETE beacons fire at slot end, and heartbeats report online status.',
			],
			image: { src: '/images/docs/simulator.png', caption: 'Screen Simulator displaying synced partner screen inventory, LED frame playback, and live telemetry' },
		},
		{
			id: 'simulator-local-screen',
			heading: '2. Create Local Test Screens',
			steps: [
				'Click "+ Add Local Screen" (requires simulator.control) to open the Add Partner Local Screen modal.',
				'Enter Screen Name, physical Resolution (Width x Height), and Orientation.',
				'Save to add the virtual screen to your user-scoped Simulator inventory.',
			],
			image: { src: '/images/docs/simulator-local-screen.png', caption: 'Add Partner Local Screen modal for staging new test screens in Simulator' },
		},
		{
			id: 'simulator-sync-key',
			heading: '3. Sync / Batch Sync Credentials & Security Scope',
			steps: [
				'Click "Sync with API Key" on an unsynced local screen (or use Batch Sync, requires simulator.control).',
				'Enter the Screen Code and Secret Key obtained from Venues -> Screens -> Player Auth Key.',
				'Once SYNCED, the Simulator pulls live playlists directly from the Node Tracking API (/api/v1/delivery/playlist).',
				'Non-admin users can only manage or delete their own local simulator screens; view-only users cannot mutate screens or view secret keys.',
			],
			image: { src: '/images/docs/simulator-sync.png', caption: 'Sync Screen to CMS modal for pairing local test screens with X-DOOH-API-KEY credentials' },
			callout: {
				type: 'warning',
				title: 'Test Traffic Awareness',
				body: 'Synced Simulator sessions targeting live production screens fire real Proof-of-Play beacons and decrement caps. Always use dedicated QA/test screens for routine testing.',
			},
		},
	],
};
