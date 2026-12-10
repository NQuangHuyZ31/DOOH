import type { DocsArticle } from './docsTypes';

export const userDocs: DocsArticle[] = [
	{
		slug: 'users-management',
		categoryId: 'getting-started',
		title: 'User Module: Account Management & Direct Permissions',
		summary: 'Complete guide to searching, filtering, creating, editing, assigning direct per-user permissions, and deactivating CMS accounts.',
		roles: ['Admin'],
		readMinutes: 6,
		sections: [
			{
				id: 'user-list',
				heading: '1. Browse, Search & Filter Users',
				steps: [
					'In the left sidebar, expand "Users" and select Users (/admin/user).',
					'Search accounts by Full Name or Email.',
					'Filter by Role and Account Status (Active / Inactive) to narrow down operational teams.',
					'Click "Refresh" to reload current user records and assigned permission modes.',
				],
				image: { src: '/images/docs/users.png', caption: 'Users directory toolbar, search/filter controls, and account table structure' },
			},
			{
				id: 'user-create-edit',
				heading: '2. Create, Edit & Assign Role or Direct Permissions',
				steps: [
					'Click "+ Add User" at top-right (visible to users with user.create) or click the Edit icon on a row (requires user.edit).',
					'Fill in Full Name, unique Work Email, Role, and Status (Active / Inactive).',
					'If the user is a Media Owner, optionally bind them to a Vendor record (User-Vendor link) so their supply queries scope automatically.',
					'For new users, set and confirm a strong initial password; when editing, leave password blank unless resetting it.',
					'Permission Mode: Choose Role-Based (inherits permissions from the assigned Role) or Direct Permissions (grant custom per-user permissions via the user.permissions capability).',
					'Click "Save" to apply changes immediately.',
				],
				image: { src: '/images/docs/user-form.png', caption: 'Add New User modal showing identity, role assignment, and status fields' },
			},
			{
				id: 'user-deactivate-delete',
				heading: '3. Send Password Reset Email, Deactivate & Delete',
				steps: [
					'Send Password Reset Email (requires user.edit): Click the Key icon in the Actions column and confirm to dispatch a time-limited reset password email to that user (disabled for your own account and Admin / Super Admin accounts).',
					'Deactivate: To revoke login access while keeping historical audit trails intact, edit the user and switch Status to Inactive.',
					'Delete: To soft-delete an unused account, click the Delete icon (requires user.delete) and confirm.',
				],
				image: { src: '/images/docs/user-reset-password.png', caption: 'Admin-initiated Send Password Reset Email confirmation on the Users table' },
				callout: {
					type: 'info',
					title: 'Offboarding Recommendation',
					body: 'Prefer setting a departed team member to Inactive rather than deleting them so creative approvals and campaign ownership remain traceable.',
				},
			},
		],
	},
	{
		slug: 'roles-and-permissions',
		categoryId: 'getting-started',
		title: 'User Module: Roles & Permissions Registry (RBAC)',
		summary: 'Configure RBAC roles, assign granular module permissions (creative.approve, simulator.control, user.permissions), and manage the permission registry.',
		roles: ['Admin'],
		readMinutes: 6,
		sections: [
			{
				id: 'role-list',
				heading: '1. Manage Roles',
				steps: [
					'Expand "Users" in the left sidebar and click "Roles" (/admin/user/role).',
					'Review each role name, display label, assigned permission count, and user count.',
					'Search by role name or click "Refresh" to update counts.',
				],
				image: { src: '/images/docs/roles.png', caption: 'Roles management table listing system and custom RBAC roles' },
			},
			{
				id: 'role-create-edit',
				heading: '2. Create or Edit a Role & Permission Matrix',
				steps: [
					'Click "+ Add Role" (or the Edit icon on an existing role) to open the Role Form modal.',
					'Enter Role Name and description, then toggle permissions grouped by module (User, Vendor, Venue, Creative, Delivery, Simulator, Report, Log).',
					'Assign sensitive capabilities carefully: user.permissions (manage direct user permissions), creative.approve (approve/reject creatives), simulator.control (sync/delete simulator screens), and venue.edit (view/regenerate screen keys).',
					'Click "Save" to update the role permission matrix immediately.',
				],
				image: { src: '/images/docs/role-form.png', caption: 'Role configuration modal with grouped module permission checkboxes' },
			},
			{
				id: 'permission-registry',
				heading: '3. Permission Registry',
				steps: [
					'Expand "Users" and select "Permissions" (/admin/user/permission) to browse all registered capabilities.',
					'Filter by module or search by permission slug (e.g., creative.approve, venue.edit).',
					'Authorized admins can click "+ Add Permission" or Edit to register or update a permission entry.',
				],
				image: { src: '/images/docs/permissions.png', caption: 'Permissions directory displaying module-scoped access capabilities' },
			},
			{
				id: 'permission-form-guide',
				heading: '4. Permission Entry Modal',
				paragraphs: [
					'Only system administrators should add or modify permission entries. Renaming or deleting an active permission used by middleware guards can restrict access until reassigned.',
				],
				image: { src: '/images/docs/permission-form.png', caption: 'Add Permission modal for defining a new RBAC permission' },
			},
		],
	},
];
