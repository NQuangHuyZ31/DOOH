import type { DocsArticle } from './docsTypes';

export const authDocs: DocsArticle = {
	slug: 'login-and-security',
	categoryId: 'getting-started',
	title: 'Auth Module: Sign In, Email OTP, Password Reset & Sessions',
	summary: 'Complete guide to Auth module features: Sanctum sign-in, Remember Me, Email OTP verification, password reset flow, and session security.',
	roles: ['All Roles'],
	readMinutes: 4,
	sections: [
		{
			id: 'sign-in-steps',
			heading: '1. Sign In & Remember Me',
			steps: [
				'Open your organization CMS portal URL (/admin/login) in Chrome, Edge, or Firefox.',
				'Enter your assigned Work Email and password (use the eye icon to verify characters in private).',
				'Optional: Check "Remember me" only on a trusted personal workstation.',
				'Click "Sign In". If Email OTP is disabled for your environment, you are signed in immediately and the sidebar renders only modules permitted for your account.',
			],
			image: { src: '/images/docs/login.png', caption: 'DOOH CMS Sign-In screen with credential inputs and Remember Me option' },
		},
		{
			id: 'email-otp-flow',
			heading: '2. Email OTP Two-Step Verification',
			paragraphs: [
				'When Email OTP enforcement is enabled, signing in with a valid email and password triggers a time-limited 6-digit verification code sent to your inbox.',
			],
			steps: [
				'Check your email inbox for the 6-digit OTP verification code.',
				'Enter the code on the OTP Verification screen and submit to complete Sanctum token issuance.',
				'If the code expires or fails to arrive, use the Resend OTP control (rate-limited for brute-force protection).',
			],
			image: { src: '/images/docs/otp-verification.png', caption: 'Email OTP Verification screen with 6-digit code inputs, Resend Code, and Back to Login' },
		},
		{
			id: 'password-reset',
			heading: '3. Completing an Admin-Initiated Password Reset',
			paragraphs: [
				'Self-service "Forgot password?" is intentionally disabled on the Login page for security governance. Password resets are initiated by an Administrator from the Users module.',
			],
			steps: [
				'Contact your Administrator if you are locked out; the Admin triggers "Send Password Reset Email" from the Users table.',
				'Open the secure time-limited reset link sent to your work email (/admin/login?reset-password=1&token=...&email=...).',
				'Enter and confirm your new password (minimum 8 characters) on the Set New Password form and submit.',
				'Sign in with your new password (existing active Sanctum tokens are revoked automatically upon reset).',
			],
			image: { src: '/images/docs/reset-password.png', caption: 'Set New Password (Reset Password) form reached via the Admin-sent email link' },
		},
		{
			id: 'sign-out-hygiene',
			heading: '4. Session Security, Rate Limiting & Logout',
			steps: [
				'Check your active account name and role badge at the top-right corner of the CMS header.',
				'Click "Logout" whenever stepping away from a shared workstation to immediately revoke your current Sanctum access token.',
				'If a session expires or returns 401 Unauthorized, the CMS redirects cleanly to the Sign-In screen.',
			],
			callout: {
				type: 'warning',
				title: 'Rate Limiting & Credential Hygiene',
				body: 'Login, OTP verification, and CMS read/write endpoints enforce rate limits. Never share passwords, OTP codes, or Bearer tokens in chats or external documents.',
			},
		},
	],
};
