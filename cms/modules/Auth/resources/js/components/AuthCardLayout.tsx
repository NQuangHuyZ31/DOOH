import React from 'react';
import { Card, Grid } from 'antd';
import { AUTH_PAGE_WRAPPER_STYLE, AUTH_CARD_STYLE } from '../configs/authConfig';
import { LoginHeroBanner } from './LoginHeroBanner';
import { LoginHeaderBadge } from './LoginHeaderBadge';

export interface AuthCardLayoutProps {
	otpMode?: boolean;
	mode?: 'login' | 'otp' | 'reset-password';
	error: string | null;
	onCloseError: () => void;
	children: React.ReactNode;
}

export const AuthCardLayout: React.FC<AuthCardLayoutProps> = ({ otpMode = false, mode = 'login', error, onCloseError, children }) => {
	const screens = Grid.useBreakpoint();
	const isMobile = Object.keys(screens).length > 0 && !screens.md;

	return (
		<div style={{ ...AUTH_PAGE_WRAPPER_STYLE, minHeight: '100dvh', padding: isMobile ? 12 : 24 }}>
			<Card style={{ ...AUTH_CARD_STYLE, maxWidth: isMobile ? 440 : 960 }} styles={{ body: { padding: 0 } }}>
				<div style={{ display: 'flex', minHeight: isMobile ? undefined : 560 }}>
					{!isMobile && (
						<div style={{ width: '48%', display: 'flex' }}>
							<LoginHeroBanner />
						</div>
					)}
					<div
						style={{
							flex: 1,
							minWidth: 0,
							padding: isMobile ? '28px 20px' : '40px 36px',
							display: 'flex',
							flexDirection: 'column',
							justifyContent: 'center',
							background: '#ffffff',
						}}
					>
						<LoginHeaderBadge otpMode={otpMode} mode={mode} error={error} onCloseError={onCloseError} />
						{children}
					</div>
				</div>
			</Card>
		</div>
	);
};

export default AuthCardLayout;
