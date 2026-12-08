import type { AuthUser } from '@core/types/auth';

export type { AuthUser };

export interface LoginPayload {
	email?: string;
	username_or_email: string;
	password: string;
	remember?: boolean;
}

export interface VerifyOtpPayload {
	temp_token: string;
	code: string;
}

export interface ResendOtpPayload {
	temp_token: string;
}

export interface ResetPasswordPayload {
	email: string;
	token: string;
	password: string;
	password_confirmation: string;
}

export interface ResendOtpResponse {
	step: 'email_otp';
	require_otp: boolean;
	temp_token: string;
	email: string;
	message?: string;
}

export interface AuthResponse {
	step: 'completed' | 'email_otp';
	require_otp?: boolean;
	temp_token?: string;
	email?: string;
	token?: string;
	token_type?: string;
	user?: AuthUser;
	message?: string;
}
