import type { IncomingMessage, ServerResponse } from 'node:http';
import { config, normalizePathPrefix } from '@core/config/config.js';
import type { MiddlewareHandler, RouteContext } from '@core/router/router.js';
import { extractClientIp, sendError } from '@core/utils/httpUtil.js';
import type { AuthContext, AuthPolicy, AuthRouteRule } from '../types/auth.types.js';
import { AuthService, defaultAuthService } from '../services/authService.js';
import { extractApiKey, extractScreenKey, extractSignatureHeaders } from '../utils/hmacUtil.js';
import { defaultRateLimiter, RateLimiter } from '../utils/rateLimiter.js';

export const buildDefaultAuthRules = (apiPrefix: string = config.apiPrefix): AuthRouteRule[] => {
	const base = normalizePathPrefix(apiPrefix);
	return [
		{ prefix: '/', exact: true, policy: 'public' },
		{ prefix: '/health', exact: true, policy: 'public' },
		{ prefix: `${base}/log/`, policy: 'public' },
		{ prefix: `${base}/partner/`, policy: 'vendor' },
		{ prefix: `${base}/player/`, policy: 'screen' },
		{ prefix: `${base}/delivery/`, policy: 'screen_or_vendor' },
		{ prefix: `${base}/venue/screens/batch`, exact: true, policy: 'vendor' },
		{ prefix: `${base}/venue/screens`, exact: true, policy: 'vendor' },
		{ prefix: `${base}/venue/screens/`, policy: 'screen' },
		{ prefix: `${base}/venue/`, policy: 'screen_or_vendor' },
	];
};

const resolveScreenCode = (ctx: RouteContext): string | null => {
	const fromParam = ctx.params.code || ctx.params.screen_code;
	if (fromParam && fromParam.trim().length > 0) return fromParam.trim();
	const fromQuery = ctx.query.get('screen_code') || ctx.query.get('code');
	return fromQuery && fromQuery.trim().length > 0 ? fromQuery.trim() : null;
};

const resolvePolicy = (pathname: string, rules: AuthRouteRule[], apiPrefix: string): AuthPolicy => {
	for (const rule of rules) {
		if (rule.exact ? pathname === rule.prefix : pathname.startsWith(rule.prefix)) {
			return rule.policy;
		}
	}
	return pathname.startsWith(`${normalizePathPrefix(apiPrefix)}/`) ? 'screen_or_vendor' : 'public';
};

export const requireVendorAuth = (service: AuthService = defaultAuthService): MiddlewareHandler => {
	return async (req: IncomingMessage, res: ServerResponse, ctx: RouteContext, next: () => Promise<void>) => {
		const result = await service.authenticateVendor(extractApiKey(req));
		if (!result.ok) {
			sendError(res, result.code, result.message);
			return;
		}
		ctx.auth = result.auth;
		await next();
	};
};

export const requireScreenAuth = (service: AuthService = defaultAuthService): MiddlewareHandler => {
	return async (req: IncomingMessage, res: ServerResponse, ctx: RouteContext, next: () => Promise<void>) => {
		const result = await service.authenticateScreen(extractScreenKey(req), resolveScreenCode(ctx));
		if (!result.ok) {
			sendError(res, result.code, result.message);
			return;
		}
		ctx.auth = result.auth;
		await next();
	};
};

export const requireScreenOrVendorAuth = (service: AuthService = defaultAuthService): MiddlewareHandler => {
	return async (req: IncomingMessage, res: ServerResponse, ctx: RouteContext, next: () => Promise<void>) => {
		const screenKey = extractScreenKey(req);
		const apiKey = extractApiKey(req);

		const result = screenKey ? await service.authenticateScreen(screenKey, resolveScreenCode(ctx)) : await service.authenticateVendor(apiKey);

		if (!result.ok) {
			sendError(res, result.code, result.message);
			return;
		}
		ctx.auth = result.auth;
		await next();
	};
};

export const requireHmacSignature = (service: AuthService = defaultAuthService, secretResolver?: (ctx: RouteContext) => string | null): MiddlewareHandler => {
	return async (req: IncomingMessage, res: ServerResponse, ctx: RouteContext, next: () => Promise<void>) => {
		const { signature, timestamp } = extractSignatureHeaders(req);
		const auth = ctx.auth as AuthContext | undefined;
		const secret = secretResolver ? secretResolver(ctx) : auth?.type === 'screen' ? auth.screen.secret_key : null;

		if (!secret) {
			sendError(res, 401, 'Unauthorized: signing secret unavailable');
			return;
		}

		const canonicalPayload = `${(req.method || 'GET').toUpperCase()}:${ctx.pathname}`;
		const result = service.verifyRequestSignature(canonicalPayload, signature, timestamp, secret);
		if (!result.ok) {
			sendError(res, result.code, result.message);
			return;
		}
		await next();
	};
};

export interface AuthGuardOptions {
	service?: AuthService;
	rules?: AuthRouteRule[];
	apiPrefix?: string;
	rateLimiter?: RateLimiter;
}

const applyRateLimit = async (res: ServerResponse, limiter: RateLimiter, scope: 'vendor' | 'screen' | 'ip', id: string | number): Promise<boolean> => {
	const decision = await limiter.check(scope, id);
	res.setHeader('X-RateLimit-Limit', String(decision.limit));
	res.setHeader('X-RateLimit-Remaining', String(decision.remaining));
	if (!decision.allowed) {
		res.setHeader('Retry-After', String(decision.resetSeconds));
		sendError(res, 429, 'Too many requests, please retry later');
		return false;
	}
	return true;
};

export const createAuthGuard = (options: AuthGuardOptions = {}): MiddlewareHandler => {
	const service = options.service ?? defaultAuthService;
	const apiPrefix = options.apiPrefix ?? config.apiPrefix;
	const rules = options.rules ?? buildDefaultAuthRules(apiPrefix);
	const rateLimiter = options.rateLimiter ?? defaultRateLimiter;
	const vendorMw = requireVendorAuth(service);
	const screenMw = requireScreenAuth(service);
	const dualMw = requireScreenOrVendorAuth(service);

	return async (req: IncomingMessage, res: ServerResponse, ctx: RouteContext, next: () => Promise<void>) => {
		const policy = resolvePolicy(ctx.pathname, rules, apiPrefix);
		if (policy === 'public') {
			const internalLogPrefix = `${normalizePathPrefix(apiPrefix)}/log/internal/`;
			if (ctx.pathname !== '/' && ctx.pathname !== '/health' && !ctx.pathname.startsWith(internalLogPrefix)) {
				const ip = extractClientIp(req) || 'unknown';
				if (!(await applyRateLimit(res, rateLimiter, 'ip', ip))) return;
			}
			await next();
			return;
		}

		const nextWithRateLimit = async () => {
			const auth = ctx.auth as AuthContext | undefined;
			if (auth?.type === 'vendor') {
				if (!(await applyRateLimit(res, rateLimiter, 'vendor', auth.vendor.vendor_id))) return;
			} else if (auth?.type === 'screen') {
				if (!(await applyRateLimit(res, rateLimiter, 'screen', auth.screen.screen_id))) return;
			}
			await next();
		};

		if (policy === 'vendor') {
			await vendorMw(req, res, ctx, nextWithRateLimit);
			return;
		}
		if (policy === 'screen') {
			await screenMw(req, res, ctx, nextWithRateLimit);
			return;
		}
		await dualMw(req, res, ctx, nextWithRateLimit);
	};
};
