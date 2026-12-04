import type { DocsCategory } from './docsTypes';

export const DOCS_CATEGORIES_PART_1: DocsCategory[] = [
	{
		id: 'getting-started',
		title: '1. Getting Started & Access Control',
		shortTitle: 'Getting Started',
		description: 'Platform architecture, authentication, User management, and Role/Permission (RBAC) administration.',
		articles: [
			{
				slug: 'system-overview',
				categoryId: 'getting-started',
				title: 'System Overview & CMS Interface Tour',
				summary: 'High-level introduction to DOOH Ureka Media CMS: business purpose, workspace layout, user roles, 6-stage lifecycle, and module map.',
				roles: ['All Roles'],
				readMinutes: 6,
				sections: [
					{
						id: 'what-is-dooh-cms',
						heading: '1. What is DOOH Ureka Media CMS?',
						paragraphs: [
							'DOOH Ureka Media CMS is an enterprise Digital Out-of-Home (DOOH) Ad Server and Operations Platform designed to manage physical LED/LCD billboard networks, validate multi-format advertising creatives, schedule dynamic ad-loop playlists, simulate playback before launch, and deliver verified Proof-of-Play reporting.',
							'Instead of managing screens via USB drives or disconnected spreadsheets, Media Owners, Advertisers, and Ad Operations teams collaborate in a single cloud portal with automated orientation matching, pacing controls, and real-time playback auditing.',
						],
						bullets: [
							'Centralized Supply Hub: Track every Media Owner, Venue GPS location, physical Screen spec, and live Online/Offline connectivity.',
							'Zero-Error Media Compliance: Automatic resolution, orientation, and duration validation across Image/GIF, MP4 Video, HTML5 ZIP, and VAST XML.',
							'Dynamic Delivery & Pacing: Schedule Campaigns and Line Items with flight dates, daily/lifetime caps, priority, and automatic playlist cache refresh.',
							'Transparent Proof-of-Play: Timestamped playback beacons power KPI dashboards and sanitized billing CSV exports.',
						],
					},
					{
						id: 'workspace-tour',
						heading: '2. CMS Workspace Layout & Navigation Tour',
						paragraphs: [
							'Every module inside the CMS follows a consistent layout so operators can learn one screen and immediately navigate the entire platform:',
						],
						bullets: [
							'Left Navigation Sidebar: Houses module links filtered automatically by your RBAC role (Vendors, Venues, Creatives, Users, Delivery, Simulator, Reports, Tracking Logs). Collapse it on smaller screens for extra table width.',
							'Top Header Bar: Displays the platform title, your signed-in account name and role badge, quick link to Public Docs, and the Logout button.',
							'KPI Summary Strip & Tabs: High-level real-time counts (for example: Total Venues, Screens, Online Edge Devices, Daily OTS) sit above tab switchers and filter bars.',
							'Search, Filter Toolbar & Action Table: Every directory supports instant search, status/entity dropdown filters, Refresh, primary Create button at top-right, and pinned row Actions (Preview, Edit, Credentials, Delete).',
						],
						image: { src: '/images/docs/venues.png', caption: 'DOOH CMS workspace layout: Left sidebar navigation, top header, KPI summary cards, filter bar, and pinned row actions' },
					},
					{
						id: 'stakeholder-roles',
						heading: '3. Stakeholder Roles & Daily Responsibilities',
						table: {
							headers: ['Role', 'Primary Focus', 'Key Modules Used Daily'],
							rows: [
								['Admin / Ad Ops', 'Full network governance, creative moderation, campaign QA, and user/RBAC administration.', 'All 9 Modules (Users, Vendors, Venues, Creatives, Delivery, Simulator, Reports, Logs)'],
								['Media Owner (Vendor)', 'Onboard venues and LED screens, monitor screen online health, and verify supply utilization.', 'Vendors, Venues & Screens, Simulator, Reports, Tracking Logs'],
								['Advertiser / Agency', 'Upload campaign creatives, build campaigns/line items, preview playlists, and track delivery.', 'Creatives, Delivery, Simulator, Reports, Tracking Logs'],
								['Viewer / Finance Auditor', 'Read-only KPI monitoring, Proof-of-Play verification, and monthly CSV billing reconciliation.', 'Reports, Tracking Logs'],
							],
						},
					},
					{
						id: 'lifecycle',
						heading: '4. End-to-End 6-Stage Operational Lifecycle',
						paragraphs: [
							'DOOH CMS manages the complete advertising workflow in six sequential stages. Every entity builds on the previous layer so teams can onboard inventory, validate creatives, launch campaigns, and audit delivery cleanly.',
						],
						table: {
							headers: ['Stage', 'Module', 'Primary Owner', 'Outcome'],
							rows: [
								['1. Access & Governance', 'Users, Roles & Permissions', 'Admin', 'Staff accounts created with least-privilege RBAC roles'],
								['2. Supply Onboarding', 'Vendors, Venues & Screens', 'Admin / Media Owner', 'Physical locations and LED screens registered with specs and credentials'],
								['3. Media Compliance', 'Creatives', 'Advertiser / Admin', 'Image, Video, HTML5, or VAST creatives uploaded, previewed, and approved'],
								['4. Campaign Delivery', 'Delivery (Campaigns & Line Items)', 'Advertiser / Ops', 'Flight dates, pacing, caps, screens, and creatives scheduled into ad loops'],
								['5. Pre-Flight QA', 'Screen Simulator', 'Ad Ops / QA', 'Live ad loop and tracking beacons verified before broadcast'],
								['6. Proof-of-Play Audit', 'Reports & Tracking Logs', 'Ops / Finance / Client', 'KPI performance analyzed and verified billing CSVs exported'],
							],
						},
					},
					{
						id: 'entity-hierarchy',
						heading: '5. Core Entity Hierarchy & Data Isolation',
						bullets: [
							'Vendor (Media Owner) -> owns multiple Venues -> each Venue hosts multiple Screens.',
							'Campaign -> contains multiple Line Items -> each Line Item targets selected Screens and attaches Approved Creatives.',
							'Edge Players / Simulator -> fetch the active ad loop playlist -> send verified playback beacons into Reports and Tracking Logs.',
						],
						callout: {
							type: 'info',
							title: 'Data Isolation by Role',
							body: 'Every workspace view automatically enforces role-based access control. Media Owners manage their assigned supply, Advertisers manage their own creatives and campaigns, and Admins oversee the full network.',
						},
					},
				],
			},
			{
				slug: 'login-and-security',
				categoryId: 'getting-started',
				title: 'Sign In, Session & Account Security',
				summary: 'Step-by-step guide to signing in, maintaining session security, and signing out safely.',
				roles: ['All Roles'],
				readMinutes: 3,
				sections: [
					{
						id: 'sign-in-steps',
						heading: 'How to Sign In',
						steps: [
							'Open your organization CMS portal URL in Chrome, Edge, or Firefox.',
							'Enter your assigned Work Email or Username in the first field.',
							'Enter your personal password. Click the eye icon if you need to verify typed characters in private.',
							'Optional: Check "Remember me" only on your personal work computer. Leave it unchecked on shared or public devices.',
							'Click "Sign In". Upon successful authentication, the sidebar displays only the modules granted to your role.',
						],
						image: { src: '/images/docs/login.png', caption: 'DOOH CMS Sign-In screen with credential inputs and Remember Me option' },
					},
					{
						id: 'sign-out-hygiene',
						heading: 'Signing Out & Security Best Practices',
						steps: [
							'Check your active account name and role badge at the top-right corner of the CMS header.',
							'Click "Logout" in the top-right corner whenever you finish working or step away from a shared workstation.',
							'If your session expires after inactivity, the portal redirects you cleanly to the Sign-In screen.',
						],
						callout: {
							type: 'warning',
							title: 'Credential Hygiene',
							body: 'Never share personal login credentials, screenshots containing active API keys, or authentication tokens in public chats or external documents. Contact your Administrator immediately if an account or key may be compromised.',
						},
					},
				],
			},
			{
				slug: 'users-management',
				categoryId: 'getting-started',
				title: 'User Management',
				summary: 'Complete guide to searching, filtering, creating, editing, and removing CMS user accounts.',
				roles: ['Admin'],
				readMinutes: 5,
				sections: [
					{
						id: 'user-list',
						heading: '1. Browse, Search & Filter Users',
						steps: [
							'In the left sidebar, expand "Users" and select the main Users list.',
							'Use the search bar to locate accounts by name or email.',
							'Use the Role and Status filter dropdowns to narrow the list to specific operational teams.',
							'Click "Refresh" to reload the latest user statuses from the server.',
						],
						image: { src: '/images/docs/users.png', caption: 'Users directory toolbar, search/filter controls, and account table structure' },
					},
					{
						id: 'user-create-edit',
						heading: '2. Create or Edit a User Account',
						steps: [
							'Click "+ Add User" at the top-right to create a new account, or click the Edit (pencil) icon on an existing user row.',
							'Fill in Full Name and Work Email (must be unique across the platform).',
							'Assign the appropriate Role (for example: Admin, Media Owner, Advertiser, or Viewer) to control sidebar visibility and write permissions.',
							'When creating a new user, set a strong initial password and confirm it. When editing an existing user, leave the password fields blank unless resetting the password.',
							'Set the account Status (Active or Inactive) and click "Save" / "Create".',
						],
						image: { src: '/images/docs/user-form.png', caption: 'Add New User modal showing identity, role assignment, and status fields' },
					},
					{
						id: 'user-deactivate-delete',
						heading: '3. Deactivate or Delete a User',
						steps: [
							'To temporarily revoke access while preserving historical audit trails, edit the user and switch Status to Inactive.',
							'To permanently remove an unused account, click the Delete (trash) icon in the Actions column and confirm the prompt.',
						],
						callout: {
							type: 'info',
							title: 'Offboarding Recommendation',
							body: 'Prefer setting a departed team member to Inactive rather than hard-deleting them so campaign creation and creative approval records remain traceable.',
						},
					},
				],
			},
			{
				slug: 'roles-and-permissions',
				categoryId: 'getting-started',
				title: 'Roles & Permissions (RBAC)',
				summary: 'Configure role-based access control, assign module permissions, and manage the permission registry.',
				roles: ['Admin'],
				readMinutes: 6,
				sections: [
					{
						id: 'role-list',
						heading: '1. Manage Roles',
						steps: [
							'Expand "Users" in the left sidebar and click "Roles".',
							'Review each role name, description, assigned permission count, and user count.',
							'Use the search bar to locate a specific role or click "Refresh" to update counts.',
						],
						image: { src: '/images/docs/roles.png', caption: 'Roles management table listing system and custom RBAC roles' },
					},
					{
						id: 'role-create-edit',
						heading: '2. Create or Edit a Role & Permission Matrix',
						steps: [
							'Click "+ Add Role" (or the Edit icon on an existing role) to open the Role Form modal.',
							'Enter a clear Role Name and concise operational description.',
							'Check or uncheck permissions grouped by module (Vendors, Venues, Creatives, Delivery, Simulator, Reports, Logs, Users).',
							'Follow the principle of least privilege: grant View-only permissions for auditors and Write/Approve permissions only to authorized operators.',
							'Click "Save" to apply the updated permission set immediately.',
						],
						image: { src: '/images/docs/role-form.png', caption: 'Role configuration modal with grouped module permission checkboxes' },
					},
					{
						id: 'permission-registry',
						heading: '3. View, Create & Edit Permissions',
						steps: [
							'Expand "Users" in the left sidebar and select "Permissions" to view the permission registry.',
							'Use search and module filters to inspect which capabilities exist across the CMS.',
							'Click "+ Add Permission" (or the Edit icon on a row) to register or update a permission entry.',
							'Enter the permission name, group/module label, and description, then click "Save".',
						],
						image: { src: '/images/docs/permissions.png', caption: 'Permissions directory displaying module-scoped access capabilities' },
					},
					{
						id: 'permission-form-guide',
						heading: '4. Permission Entry Modal',
						paragraphs: [
							'Only system administrators should add or modify permission entries. Removing or renaming an active permission used by system guards can restrict user access until reassigned to roles.',
						],
						image: { src: '/images/docs/permission-form.png', caption: 'Add Permission modal for defining a new RBAC permission' },
					},
				],
			},
		],
	},
	{
		id: 'supply-management',
		title: '2. Supply Management (Vendors, Venues & Screens)',
		shortTitle: 'Supply Management',
		description: 'Onboard Media Owners, map physical Venues with GPS coordinates, and register LED Screens.',
		articles: [
			{
				slug: 'vendor-management',
				categoryId: 'supply-management',
				title: 'Vendors & Media Owners',
				summary: 'Complete guide to managing media supply partners, revenue-sharing terms, and partner API ingestion keys.',
				roles: ['Admin', 'Media Owner'],
				readMinutes: 6,
				sections: [
					{
						id: 'vendor-list',
						heading: '1. Browse, Search & Filter Vendors',
						steps: [
							'Click "Vendors" in the left sidebar to open the Media Owners & Vendors directory.',
							'Search by vendor name, partner code, or contact information in the search box.',
							'Filter by Status (Active / Inactive) to isolate operational supply partners.',
							'Inspect each row for Partner Code, Legal Name, Contact details, masked API Ingestion Key preview, and Revenue Share percentage.',
						],
						image: { src: '/images/docs/vendors.png', caption: 'Media Owners & Vendors list with search, status filter, and pinned row actions' },
					},
					{
						id: 'vendor-create-edit',
						heading: '2. Create or Edit a Vendor',
						steps: [
							'Click "+ Add Vendor" at the top-right (or the Edit icon on an existing vendor row).',
							'Enter Vendor Display Name, Legal Company Name, and Tax ID if required for billing.',
							'Set Revenue Share (%) according to the partner commercial agreement.',
							'Enter primary partner Contact Name, Phone, and Business Email.',
							'Set Status to Active and click "Save". The system automatically generates a unique Partner Code and API Ingestion Key.',
						],
						image: { src: '/images/docs/vendor-form.png', caption: 'Add New Vendor / Media Owner modal for onboarding supply partners' },
					},
					{
						id: 'vendor-apikey-and-delete',
						heading: '3. Regenerate Vendor API Key & Delete Protection',
						steps: [
							'To rotate a partner API key, click the Key icon in the Actions column and confirm the regeneration prompt.',
							'Copy the newly generated key immediately and transmit it to the partner through a secure encrypted channel. The full key is shown only once.',
							'To delete a vendor, click the Delete (trash) icon and confirm. The system blocks deletion if the vendor still owns active venues or screens — reassign or archive those assets first.',
						],
						callout: {
							type: 'warning',
							title: 'Key Rotation Impact',
							body: 'Regenerating a Vendor API Key immediately invalidates the previous key. Always coordinate a maintenance window with the partner engineering team before rotating production keys.',
						},
					},
				],
			},
			{
				slug: 'venue-management',
				categoryId: 'supply-management',
				title: 'Venues & Interactive GPS Map',
				summary: 'Create physical advertising locations, verify coordinates on the interactive map, and manage venue status.',
				roles: ['Admin', 'Media Owner'],
				readMinutes: 6,
				sections: [
					{
						id: 'venue-hub',
						heading: '1. Navigate the Venue & Screen Hub',
						steps: [
							'Click "Venues (Screens)" in the left sidebar to open the DOOH Screen & Venue Hub.',
							'Review the four KPI summary cards at the top: Total Venues, Total Screens, Online Edge Devices, and Estimated Daily Traffic (OTS).',
							'Switch between the "Screens" tab and the "Venues" tab depending on whether you are managing physical buildings or individual display panels.',
						],
						image: { src: '/images/docs/venues.png', caption: 'DOOH Screen & Venue Hub showing KPI summary cards, tab switcher, and filters' },
					},
					{
						id: 'venue-create-edit',
						heading: '2. Create or Edit a Venue Location',
						steps: [
							'Select the "Venues" tab and click "+ Add Venue" (or the Edit icon on an existing venue row).',
							'Select the owning Vendor (Media Owner) and enter the Venue Name and Venue Type (Mall, Airport, Office Tower, Billboard, Transit).',
							'Fill in the Street Address, City/Province, and Estimated Daily Footfall (OTS) used for reach planning.',
							'Enter Latitude and Longitude coordinates accurately so the venue pins cleanly on the network map.',
							'Click "Save" to publish the venue. Note: Venues with attached screens cannot be deleted until all child screens are removed.',
						],
						image: { src: '/images/docs/venue-form.png', caption: 'Create New Venue Location modal with vendor binding, address, and GPS fields' },
					},
					{
						id: 'venue-map-view',
						heading: '3. Inspect Venues on the Interactive Map',
						steps: [
							'Click the "View on Map" button at the top of the Venue & Screen Hub.',
							'Pan and zoom the map to inspect geographic coverage across cities and districts.',
							'Click any location pin to open its popup summary displaying venue details, screen count, and online connectivity.',
							'Close the map modal when finished inspecting geographic inventory.',
						],
						image: { src: '/images/docs/venue-map.png', caption: 'Interactive GPS Venue Map modal displaying pinned DOOH locations' },
					},
				],
			},
			{
				slug: 'screen-management',
				categoryId: 'supply-management',
				title: 'Screens & Edge Player Credentials',
				summary: 'Register LED/LCD display screens, configure loop duration and aspect ratios, launch Simulator tests, and manage player credentials safely.',
				roles: ['Admin', 'Media Owner'],
				readMinutes: 7,
				sections: [
					{
						id: 'screen-register-edit',
						heading: '1. Register or Edit a Screen Device',
						steps: [
							'On the "Venues (Screens)" page, stay on the "Screens" tab and click "+ Register Screen" (or click the Edit icon on an existing screen).',
							'Select the parent Venue and enter a descriptive Screen Name and Spot/Floor label (for example: "Main Lobby North LED - Floor 1").',
							'Select Screen Type (Indoor LED, Outdoor Billboard, Elevator LCD, Kiosk) and enter exact pixel Width and Height (for example: 1920 x 1080 for Landscape or 1080 x 1920 for Portrait).',
							'Confirm the auto-calculated Aspect Ratio and Orientation — the Creative Library uses this orientation to match compatible ads.',
							'Configure Loop Duration (default 120s) and Slot Duration (default 15s) to define how many ad slots fit in one rotation cycle.',
							'Set Status to Active and click "Save".',
						],
						image: { src: '/images/docs/screen-form.png', caption: 'Register New Screen Device modal with physical dimensions, orientation, and loop pacing' },
					},
					{
						id: 'screen-actions',
						heading: '2. Row Actions: Simulator Launch, Credentials & Delete Guard',
						table: {
							headers: ['Action Icon', 'Function', 'Operational Steps'],
							rows: [
								['Play Icon', 'Open in Simulator', 'Opens the Screen Simulator pre-targeted to this screen for instant ad-loop verification.'],
								['Key Icon', 'Edge Player Credentials', 'Opens the secure credentials dialog displaying the Screen Code and signing secret for hardware player provisioning.'],
								['Pencil Icon', 'Edit Screen', 'Updates physical specs, loop/slot duration, or operational status.'],
								['Trash Icon', 'Delete Screen', 'Deletes an inactive screen. Active screens cannot be deleted while live — set Status to Inactive first.'],
							],
						},
					},
					{
						id: 'screen-credentials-security',
						heading: '3. Provisioning Edge Player Credentials Securely',
						steps: [
							'Click the Key icon on a registered screen row to open the Edge Player Credentials dialog.',
							'Copy the Screen Code and authentication secret directly into the hardware player environment configuration (never hardcode keys in client repositories or public documents).',
							'Verify that the Connectivity badge changes from Offline to Online within 60 seconds after the player starts sending heartbeats.',
						],
						callout: {
							type: 'warning',
							title: 'Strict Secret Protection',
							body: 'Screen HMAC secrets and API keys authorize playlist delivery and Proof-of-Play ingestion. Never paste real keys into screenshots, emails, or external issue trackers.',
						},
					},
				],
			},
		],
	},
];
