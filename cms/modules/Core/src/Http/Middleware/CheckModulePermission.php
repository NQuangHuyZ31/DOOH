<?php

namespace Modules\Core\Http\Middleware;

use Closure;
use Illuminate\Http\Request;
use Modules\Core\Support\ApiResponseTrait;
use Symfony\Component\HttpFoundation\Response;

class CheckModulePermission
{
    use ApiResponseTrait;

    protected array $exemptModules = [
        'auth',
    ];

    protected array $authOnlyModules = [
        'core',
    ];

    public function handle(Request $request, Closure $next, ?string $module = null, ?string $permission = null): Response
    {
        $resolvedModule = $this->resolveModuleName($request, $module);

        if (in_array($resolvedModule, $this->exemptModules, true)) {
            return $next($request);
        }

        $user = $this->resolveAuthenticatedUser($request);
        if (!$user) {
            return $this->respondUnauthorized('Unauthenticated.');
        }

        if (in_array($resolvedModule, $this->authOnlyModules, true)) {
            return $next($request);
        }

        if (method_exists($user, 'hasRole') && $user->hasRole('super_admin')) {
            return $next($request);
        }

        $requiredPermission = $this->resolveRequiredPermission($request, $resolvedModule, $permission);
        if (method_exists($user, 'hasPermission') && $user->hasPermission($requiredPermission)) {
            return $next($request);
        }

        return $this->respondForbidden('Access denied: insufficient permissions');
    }

    protected function resolveModuleName(Request $request, ?string $module): string
    {
        if ($module) {
            return strtolower($module);
        }

        $prefix = trim($request->route()?->getPrefix() ?? '', '/');
        $segments = explode('/', $prefix);

        return strtolower((string) end($segments));
    }

    protected function resolveAuthenticatedUser(Request $request): mixed
    {
        $user = $request->user() ?? auth('sanctum')->user();

        if ($user) {
            if (!$request->user()) {
                $request->setUserResolver(fn () => $user);
            }
            auth()->setUser($user);
        }

        return $user;
    }

    protected function resolveRequiredPermission(Request $request, string $module, ?string $permission): string
    {
        if ($permission !== null) {
            return $permission;
        }

        $method = strtoupper($request->method());
        if ($module === 'schedule') {
            return 'delivery.view';
        }
        if ($module === 'simulator' && $method !== 'GET' && $method !== 'HEAD') {
            return 'simulator.control';
        }
        if ($module === 'venue' && $method !== 'GET' && $method !== 'HEAD' && preg_match('#/venue/screen/\d+/regenerate-key(/|$)#i', '/' . ltrim($request->path(), '/'))) {
            return 'venue.edit';
        }
        if ($module === 'creative') {
            $path = '/' . ltrim($request->path(), '/');
            if ($method !== 'GET' && $method !== 'HEAD' && preg_match('#/creative/(\d+/status|batch-status)(/|$)#i', $path)) {
                return 'creative.approve';
            }
            if ($method === 'POST') {
                return 'creative.upload';
            }
        }
        if ($module === 'user' && $method !== 'GET' && $method !== 'HEAD' && preg_match('#/user/(role|permission)(/|$)#i', '/' . ltrim($request->path(), '/'), $matches)) {
            return strtolower($matches[1]) === 'permission' ? 'user.permissions' : 'user.roles';
        }

        $action = match ($method) {
            'POST' => 'create',
            'PUT', 'PATCH' => 'edit',
            'DELETE' => 'delete',
            default => 'view',
        };

        return "{$module}.{$action}";
    }
}
