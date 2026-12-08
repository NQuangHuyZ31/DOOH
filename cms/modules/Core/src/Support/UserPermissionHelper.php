<?php

namespace Modules\Core\Support;

class UserPermissionHelper
{
	public static function canReview(mixed $user, string $permission = 'creative.approve'): bool
	{
		if (!$user) {
			return false;
		}

		if (method_exists($user, 'hasRole') && $user->hasRole('super_admin')) {
			return true;
		}

		return method_exists($user, 'hasPermission') && $user->hasPermission($permission);
	}
}
