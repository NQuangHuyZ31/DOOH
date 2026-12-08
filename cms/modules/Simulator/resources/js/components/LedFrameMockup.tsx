import React, { useEffect, useRef } from 'react';
import { Button, Space, Tag, Typography } from 'antd';
import { PlayCircleOutlined } from '@ant-design/icons';
import { UREKA_COLORS } from '@core/configs/theme';
import type { PlayerEngine } from '../hooks/usePlayerEngine';
import type { SimulatorScreenMeta } from '../types/simulator';
import { PlayerControlBar } from './PlayerControlBar';

interface LedFrameMockupProps {
	screen: SimulatorScreenMeta | null;
	hasSlots: boolean;
	engine: PlayerEngine;
	compact?: boolean;
}

const COMPACT_STAGE_HEIGHT = 240;

export const LedFrameMockup: React.FC<LedFrameMockupProps> = ({ screen, hasSlots, engine, compact = false }) => {
	const { activeSlot, playCycle, resolvedVast, isPlaying, isMuted, isOffline, remainingSeconds, togglePlay, toggleMute, toggleOffline, nextSlot, fireImpression, fireCompleteAndAdvance, handleMediaError } = engine;
	const videoRef = useRef<HTMLVideoElement | null>(null);
	const imgRef = useRef<HTMLImageElement | null>(null);
	const mediaLoadedRef = useRef(false);
	const width = screen?.resolution_width || 1920;
	const height = screen?.resolution_height || 1080;
	const ratio = width / height;
	const frameMaxWidth = compact ? Math.min(460, Math.round((COMPACT_STAGE_HEIGHT - 16) * ratio)) : ratio < 1 ? 340 : ratio > 2.4 ? 860 : 720;
	const videoSrc = activeSlot?.type === 'video' ? activeSlot.media_url : activeSlot?.type === 'vast' ? resolvedVast?.primary_media_url || null : null;

	useEffect(() => {
		mediaLoadedRef.current = false;
	}, [playCycle, activeSlot]);

	useEffect(() => {
		const el = videoRef.current;
		if (el) {
			if (isPlaying) el.play().catch(() => {});
			else el.pause();
		} else if (isPlaying && (activeSlot?.type === 'image' || activeSlot?.type === 'html5')) {
			const cachedImgLoaded = activeSlot.type === 'image' && Boolean(imgRef.current?.complete && imgRef.current.naturalWidth > 0);
			if (mediaLoadedRef.current || cachedImgLoaded) {
				mediaLoadedRef.current = true;
				fireImpression();
			}
		}
	}, [isPlaying, videoSrc, activeSlot, fireImpression]);

	return (
		<div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: compact ? 10 : 14 }}>
			<div style={{ width: '100%', height: compact ? COMPACT_STAGE_HEIGHT : undefined, display: 'flex', alignItems: 'center', justifyContent: 'center', background: compact ? '#f1f5f9' : undefined, borderRadius: compact ? 10 : undefined, padding: compact ? 8 : 0 }}>
				<div
					style={{
						width: compact && ratio < 1 ? 'auto' : '100%',
						height: compact && ratio < 1 ? '100%' : undefined,
						maxWidth: frameMaxWidth,
						maxHeight: compact ? '100%' : undefined,
						background: '#111827',
						border: compact ? '6px solid #1f2937' : '10px solid #1f2937',
						borderRadius: compact ? 10 : 14,
						boxShadow: compact ? '0 8px 20px rgba(17, 24, 39, 0.25)' : '0 16px 40px rgba(17, 24, 39, 0.35)',
						overflow: 'hidden',
						position: 'relative',
						aspectRatio: `${width} / ${height}`,
						display: 'flex',
						alignItems: 'center',
						justifyContent: 'center',
					}}
				>
					{!screen ? (
						<Typography.Text style={{ color: '#9ca3af', fontSize: compact ? 12 : 14, textAlign: 'center', padding: '0 10px' }}>Select or create a physical screen to preview</Typography.Text>
					) : !hasSlots ? (
						<Typography.Text style={{ color: '#9ca3af', fontSize: compact ? 11 : 14, textAlign: 'center', padding: '0 10px' }}>No active playlist slots synced for {screen.code}</Typography.Text>
					) : activeSlot && videoSrc ? (
						<video
							ref={videoRef}
							key={`${playCycle}-${activeSlot.line_item_id}-${activeSlot.creative_id}-${videoSrc}`}
							src={videoSrc}
							autoPlay={isPlaying}
							muted={isMuted}
							playsInline
							onPlaying={fireImpression}
							onEnded={fireCompleteAndAdvance}
							onError={() => handleMediaError(`Video failed to load: ${videoSrc}`)}
							style={{ width: '100%', height: '100%', objectFit: 'cover' }}
						/>
					) : activeSlot?.type === 'image' ? (
						<img
							ref={imgRef}
							key={`${playCycle}-${activeSlot.line_item_id}-${activeSlot.creative_id}`}
							src={activeSlot.media_url}
							alt={activeSlot.line_item_name || 'Creative'}
							onLoad={() => {
								mediaLoadedRef.current = true;
								if (isPlaying) fireImpression();
							}}
							onError={() => handleMediaError(`Image failed to load: ${activeSlot.media_url}`)}
							style={{ width: '100%', height: '100%', objectFit: 'cover' }}
						/>
					) : activeSlot?.type === 'html5' ? (
						<iframe
							key={`${playCycle}-${activeSlot.line_item_id}-${activeSlot.creative_id}`}
							src={activeSlot.media_url}
							title={activeSlot.line_item_name || 'HTML5 Ad'}
							sandbox="allow-scripts"
							onLoad={() => {
								mediaLoadedRef.current = true;
								if (isPlaying) fireImpression();
							}}
							onError={() => handleMediaError(`HTML5 failed to load: ${activeSlot.media_url}`)}
							style={{ width: '100%', height: '100%', border: 'none', background: '#ffffff' }}
						/>
					) : (
						<Typography.Text style={{ color: '#38bdf8', fontSize: compact ? 11 : 14 }}>Resolving VAST...</Typography.Text>
					)}

					{screen && hasSlots && !isPlaying && (
						<div style={{ position: 'absolute', inset: 0, background: 'rgba(17, 24, 39, 0.72)', display: 'flex', alignItems: 'center', justifyContent: 'center', padding: '0 8px' }}>
							<Space direction="vertical" align="center" size={6} style={{ textAlign: 'center' }}>
								<Button type="primary" size={compact ? 'small' : 'large'} icon={<PlayCircleOutlined />} onClick={togglePlay} style={{ background: UREKA_COLORS.primary, borderColor: UREKA_COLORS.primary }}>
									{compact ? 'Start' : 'Start Playback Simulation'}
								</Button>
								<Typography.Text style={{ color: '#e5e7eb', fontSize: compact ? 11 : 12 }}>{`${width}×${height} • ${screen.orientation}`}</Typography.Text>
							</Space>
						</div>
					)}

					{isPlaying && activeSlot && (
						<div style={{ position: 'absolute', top: 6, right: 6, display: 'flex', gap: 4 }}>
							<Tag color="magenta" style={{ margin: 0, fontSize: compact ? 10 : 12 }}>{activeSlot.type.toUpperCase()}</Tag>
							<Tag color="#111827" style={{ margin: 0, fontSize: compact ? 10 : 12, border: '1px solid #374151' }}>{remainingSeconds}s</Tag>
						</div>
					)}
				</div>
			</div>

			<PlayerControlBar compact={compact} isPlaying={isPlaying} isMuted={isMuted} isOffline={isOffline} hasSlots={hasSlots} onTogglePlay={togglePlay} onToggleMute={toggleMute} onToggleOffline={toggleOffline} onNext={nextSlot} />
		</div>
	);
};

export default LedFrameMockup;
