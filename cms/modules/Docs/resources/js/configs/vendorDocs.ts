import type { DocsArticle } from './docsTypes';

export const vendorDocs: DocsArticle = {
	slug: 'vendor-management',
	categoryId: 'supply-management',
	title: 'Vendor Module: Media Owners, API Keys & Account Linking',
	summary: 'Complete guide to managing media supply partners, revenue share terms, per-vendor API rate limits, linked portal accounts, and Partner API Key rotation.',
	roles: ['Admin', 'Media Owner'],
	readMinutes: 6,
	sections: [
		{
			id: 'vendor-list',
			heading: '1. Browse, Search & Filter Vendors',
			steps: [
				'Click "Vendors" (/admin/vendors) in the left sidebar to open the Media Owners & Vendors directory.',
				'Search by vendor name, partner code, or contact information.',
				'Filter by Status (Active / Inactive) to isolate operational supply partners.',
				'Inspect each row for Partner Code, Legal Name, Revenue Share (%), linked portal user, and masked API Key preview.',
			],
			image: { src: '/images/docs/vendors.png', caption: 'Media Owners & Vendors list with search, status filter, and pinned row actions' },
		},
		{
			id: 'vendor-create-edit',
			heading: '2. Create or Edit a Vendor & Link Portal Account',
			steps: [
				'Click "+ Add Vendor" (requires vendor.create) or click the Edit icon on an existing vendor row (requires vendor.edit).',
				'Enter Vendor Display Name, Legal Company Name, Tax ID, and Revenue Share (%).',
				'Configure primary Contact Name, Phone, Email, and optional per-vendor API rate limit.',
				'Optional: Link a CMS User account (1-to-1) so the Media Owner portal login automatically scopes Venues and Screens to this vendor.',
				'Set Status to Active and click "Save". A unique Partner Code and SHA-256 hashed Partner Ingestion API Key are generated automatically.',
			],
			image: { src: '/images/docs/vendor-form.png', caption: 'Add New Vendor / Media Owner modal for onboarding supply partners' },
		},
		{
			id: 'vendor-apikey-and-delete',
			heading: '3. Regenerate Partner API Key & Delete Guard',
			steps: [
				'To rotate a partner API key, click the Key icon in the Actions column and confirm regeneration (requires vendor.edit).',
				'Copy the newly generated plaintext key immediately — only its SHA-256 hash is stored in the database, so the full key is shown once.',
				'To delete a vendor (requires vendor.delete), click the Trash icon. Deletion is blocked if the vendor still owns active venues — reassign or remove child assets first.',
			],
			image: { src: '/images/docs/vendor-api-key.png', caption: 'Vendor API Key regeneration confirmation and masked API key list preview' },
			callout: {
				type: 'warning',
				title: 'Key Rotation Impact',
				body: 'Regenerating a Vendor API Key immediately evicts the cached auth key in Redis and invalidates the previous key. Coordinate with partner engineers before rotating production keys.',
			},
		},
	],
};
