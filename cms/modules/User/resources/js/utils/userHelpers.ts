import type { PermissionItem } from '../types/permission';

export const ROLE_COLORS: Record<string, string> = {
	super_admin: 'red',
	admin: 'blue',
	operator: 'green',
	viewer: 'orange',
	media_owner: 'purple',
};

export const groupPermissionsByModule = <K extends 'id' | 'name'>(permissions: PermissionItem[], valueKey: K): { label: string; options: { label: string; value: PermissionItem[K] }[] }[] => {
	const groups: Record<string, { label: string; value: PermissionItem[K] }[]> = {};
	for (const p of permissions) {
		const mod = (p.module || 'general').toUpperCase();
		if (!groups[mod]) groups[mod] = [];
		groups[mod].push({ label: `${p.display_name || p.name} (${p.name})`, value: p[valueKey] });
	}
	return Object.entries(groups).map(([label, options]) => ({ label, options }));
};
