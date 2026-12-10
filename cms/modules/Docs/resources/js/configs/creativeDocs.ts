import type { DocsArticle } from './docsTypes';

export const creativeDocs: DocsArticle[] = [
	{
		slug: 'creative-formats',
		categoryId: 'creative-media',
		title: 'Creative Module: Formats, Orientation & Validation Rules',
		summary: 'Technical specifications for Image/GIF, MP4 Video, HTML5 ZIP bundles, and VAST XML (URL or raw XML) plus automatic orientation derivation.',
		roles: ['Operator', 'Advertiser', 'Admin'],
		readMinutes: 5,
		sections: [
			{
				id: 'format-matrix',
				heading: '1. Supported Formats & Validation Rules',
				paragraphs: [
					'Every creative submitted to the Creative module (/admin/creatives) is automatically validated for type, dimensions, aspect ratio, orientation, and duration before entering review.',
				],
				table: {
					headers: ['Format', 'Allowed Files / Input', 'Recommended Specs', 'Automated CMS Checks'],
					rows: [
						['Image / GIF', 'JPG, PNG, WebP, GIF', '1920x1080 (16:9) or 1080x1920 (9:16)', 'Auto-extracts dimensions; animated GIFs automatically generate a static thumbnail on upload.'],
						['Video', 'MP4 (H.264 / AAC)', '1080p/4K, 30fps, 10–15s matching slot', 'Validates codec/duration; promotes temporary uploads to permanent storage on save.'],
						['HTML5 Bundle', 'ZIP archive with index.html', 'Self-contained assets, responsive viewport', 'Blocks path traversal & PHP/unsafe scripts; renders inside a sandboxed iframe.'],
						['VAST XML', 'HTTPS VAST 3.0/4.0 URL or raw XML', 'Valid linear MediaFile MP4 + tracking nodes', 'SSRF-protected fetch & XML parsing; preserves null dimensions without misclassifying orientation.'],
					],
				},
			},
			{
				id: 'orientation-rule',
				heading: '2. Orientation Derivation & Matching Rules',
				bullets: [
					'Landscape (Width > Height, e.g., 1920x1080) matches Landscape screens.',
					'Portrait (Height > Width, e.g., 1080x1920) matches Portrait screens.',
					'Square (1:1, e.g., 1080x1080) and Ribbon (ultra-wide, e.g., 3840x600) match their respective screen orientations.',
					'Match creative duration (e.g., 15s) to the target screen slot duration so ad-loop timing stays exact.',
				],
			},
		],
	},
	{
		slug: 'creative-upload-and-review',
		categoryId: 'creative-media',
		title: 'Creative Module: Batch Upload, Live Preview & Approval',
		summary: 'Browse, filter, batch upload (files or VAST), preview, approve/reject (single or batch via creative.approve), edit, and safely delete creatives.',
		roles: ['Operator', 'Advertiser', 'Admin'],
		readMinutes: 7,
		sections: [
			{
				id: 'creative-library-browse',
				heading: '1. Browse, Search & Filter Creative Library',
				steps: [
					'Click "Creatives" (/admin/creatives) in the left sidebar.',
					'Search by Creative Name or Code, and filter by Type (Image, Video, HTML5, VAST), Orientation, Aspect Ratio, or Status (Pending Review, Approved, Rejected).',
					'Inspect thumbnails, dimensions, duration, orientation badge, reviewer info, and approval status.',
				],
				image: { src: '/images/docs/creatives.png', caption: 'Creative Library showing thumbnails, format/status filters, and moderation actions' },
			},
			{
				id: 'creative-batch-upload',
				heading: '2. Single & Batch Upload (Files or VAST)',
				steps: [
					'Click "+ Upload Creatives" (requires creative.create) to open the Upload modal.',
					'Drag-and-drop multiple Image/GIF/MP4/HTML5 ZIP files (long uploads use extended upload timeout) or switch to VAST URL / VAST XML parsing.',
					'Verify auto-detected dimensions, orientation, and playback duration for each queued row.',
					'Submit to save. Non-reviewers always create creatives in Pending Review status.',
				],
				image: { src: '/images/docs/creative-form.png', caption: 'Upload Creatives modal supporting batch file staging and per-asset metadata' },
			},
			{
				id: 'creative-live-preview',
				heading: '3. Live Creative Preview Modal',
				steps: [
					'Click the Preview (eye) icon on any creative row.',
					'Inspect full-resolution Image/GIF, play MP4 Video, test interactive HTML5 sandbox rendering, or verify VAST media playback and technical metadata.',
				],
				image: { src: '/images/docs/creative-preview.png', caption: 'Creative Preview modal rendering media playback and technical asset details' },
			},
			{
				id: 'creative-approve-reject-delete',
				heading: '4. Single & Batch Approval, Edit & Delete Guard',
				steps: [
					'Approve / Reject (requires creative.approve): Reviewers can approve or reject (with rejection reason) individual Pending creatives, or select multiple rows for Batch Approve / Batch Reject.',
					'Edit (requires creative.edit): Updating a creative media URL as a non-reviewer automatically resets status to Pending Review; rejected creatives also resubmit to Pending Review on edit.',
					'Delete (requires creative.delete): Blocked with 422 while the creative is attached to an active Line Item — pause or detach the Line Item first.',
				],
				callout: {
					type: 'success',
					title: 'Compliance & Cache Gate',
					body: 'Only Approved creatives appear in Delivery. Approving, rejecting, or editing a creative automatically evicts affected Redis playlist caches.',
				},
			},
		],
	},
];
