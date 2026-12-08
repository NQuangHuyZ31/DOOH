import { createAsyncThunk } from '@reduxjs/toolkit';
import { extractErrorMessage } from '@core/utils/error';
import { authApi } from '../Action/authApi';
import type { AuthResponse, AuthUser, LoginPayload, ResendOtpPayload, ResendOtpResponse, ResetPasswordPayload, VerifyOtpPayload } from '../types/auth';

export const loginAccount = createAsyncThunk<AuthResponse, LoginPayload, { rejectValue: string }>('auth/login', async (payload, { rejectWithValue }) => {
	try {
		const response = await authApi.login(payload);
		return response.data.data;
	} catch (err: unknown) {
		return rejectWithValue(extractErrorMessage(err, 'Invalid credentials or server unavailable.'));
	}
});

export const verifyOtpCode = createAsyncThunk<AuthResponse, VerifyOtpPayload, { rejectValue: string }>('auth/verifyOtp', async (payload, { rejectWithValue }) => {
	try {
		const response = await authApi.verifyOtp(payload);
		return response.data.data;
	} catch (err: unknown) {
		return rejectWithValue(extractErrorMessage(err, 'Verification failed. Please check the code.'));
	}
});

export const resendOtpCode = createAsyncThunk<ResendOtpResponse, ResendOtpPayload, { rejectValue: string }>('auth/resendOtp', async (payload, { rejectWithValue }) => {
	try {
		const response = await authApi.resendOtp(payload);
		return response.data.data;
	} catch (err: unknown) {
		return rejectWithValue(extractErrorMessage(err, 'Failed to resend code. Please try again.'));
	}
});

export const resetAccountPassword = createAsyncThunk<void, ResetPasswordPayload, { rejectValue: string }>('auth/resetPassword', async (payload, { rejectWithValue }) => {
	try {
		await authApi.resetPassword(payload);
	} catch (err: unknown) {
		return rejectWithValue(extractErrorMessage(err, 'Failed to reset password. The link may have expired.'));
	}
});

export const fetchMe = createAsyncThunk<AuthUser, void, { rejectValue: string }>('auth/fetchMe', async (_, { rejectWithValue }) => {
	try {
		const response = await authApi.me();
		return response.data.data;
	} catch (err: unknown) {
		return rejectWithValue(extractErrorMessage(err, 'Session expired.'));
	}
});

export const logout = createAsyncThunk<void, void>('auth/logout', async () => {
	try {
		await authApi.logout();
	} catch {
		// Ignore network or token expiration errors on logout
	}
});
