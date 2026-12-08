import { useCallback, useState } from 'react';
import { message } from 'antd';
import { useLocation, useNavigate } from 'react-router-dom';
import { getDefaultRoutePath } from '@core/routes/registry';
import { useAppDispatch } from '@core/store/hooks';
import { setCredentials } from '../store/authSlice';
import { loginAccount, resendOtpCode, verifyOtpCode } from '../store/authThunk';
import type { LoginPayload } from '../types/auth';

export function useLoginFlow() {
	const [loading, setLoading] = useState(false);
	const [error, setError] = useState<string | null>(null);
	const [otpMode, setOtpMode] = useState(false);
	const [tempToken, setTempToken] = useState<string | null>(null);
	const [maskedEmail, setMaskedEmail] = useState('');

	const navigate = useNavigate();
	const location = useLocation();
	const dispatch = useAppDispatch();

	const redirectPath = (location.state as { from?: { pathname?: string } })?.from?.pathname || getDefaultRoutePath();
	const clearError = useCallback(() => setError(null), []);
	const handleBackToLogin = useCallback(() => {
		setOtpMode(false);
		setError(null);
	}, []);

	const handleLogin = useCallback(
		async (values: LoginPayload) => {
			setLoading(true);
			setError(null);
			try {
				const data = await dispatch(loginAccount(values)).unwrap();
				if (data?.require_otp || data?.step === 'email_otp') {
					setOtpMode(true);
					setTempToken(data.temp_token || null);
					setMaskedEmail(data.email || '');
					message.info('Verification code dispatched to your email.');
				} else if (data?.token) {
					dispatch(setCredentials({ token: data.token, user: data.user }));
					message.success('Login successful. Redirecting...');
					navigate(redirectPath, { replace: true });
				}
			} catch (errMsg: unknown) {
				setError(typeof errMsg === 'string' ? errMsg : 'Invalid credentials or server unavailable.');
			} finally {
				setLoading(false);
			}
		},
		[dispatch, navigate, redirectPath],
	);

	const handleVerifyOtp = useCallback(
		async (code: string) => {
			if (!tempToken) return;
			setLoading(true);
			setError(null);
			try {
				const data = await dispatch(verifyOtpCode({ temp_token: tempToken, code })).unwrap();
				if (data?.token) {
					dispatch(setCredentials({ token: data.token, user: data.user }));
					message.success('Verification passed. Redirecting...');
					navigate(redirectPath, { replace: true });
				}
			} catch (errMsg: unknown) {
				setError(typeof errMsg === 'string' ? errMsg : 'Verification failed. Please check the code.');
			} finally {
				setLoading(false);
			}
		},
		[dispatch, navigate, redirectPath, tempToken],
	);

	const handleResendOtp = useCallback(async () => {
		if (!tempToken) return;
		try {
			await dispatch(resendOtpCode({ temp_token: tempToken })).unwrap();
			message.success('Fresh verification code dispatched to your email.');
		} catch (errMsg: unknown) {
			message.error(typeof errMsg === 'string' ? errMsg : 'Failed to resend code. Please try again.');
		}
	}, [dispatch, tempToken]);

	return { loading, error, otpMode, maskedEmail, clearError, handleLogin, handleVerifyOtp, handleResendOtp, handleBackToLogin };
}

export default useLoginFlow;
