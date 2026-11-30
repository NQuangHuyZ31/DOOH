export interface AuthUser {
	id: number;
	name: string;
	email: string;
	permission_type?: 'role' | 'direct';
	role?: string | null;
	roles?: string[];
	permissions?: string[];
	created_at?: string | null;
}
