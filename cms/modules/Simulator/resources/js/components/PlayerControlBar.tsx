import React from 'react';
import { Button, Space, Tooltip } from 'antd';
import { AudioMutedOutlined, PauseCircleOutlined, PlayCircleOutlined, SoundOutlined, StepForwardOutlined, WifiOutlined } from '@ant-design/icons';

interface PlayerControlBarProps {
	isPlaying: boolean;
	isMuted: boolean;
	isOffline: boolean;
	hasSlots: boolean;
	compact?: boolean;
	onTogglePlay: () => void;
	onToggleMute: () => void;
	onToggleOffline: () => void;
	onNext: () => void;
}

export const PlayerControlBar: React.FC<PlayerControlBarProps> = ({ isPlaying, isMuted, isOffline, hasSlots, compact = false, onTogglePlay, onToggleMute, onToggleOffline, onNext }) => {
	const btnSize = compact ? 'small' : 'middle';
	return (
		<Space size={compact ? 6 : 8} wrap>
			<Button size={btnSize} type="primary" icon={isPlaying ? <PauseCircleOutlined /> : <PlayCircleOutlined />} disabled={!hasSlots} onClick={onTogglePlay}>
				{isPlaying ? 'Pause' : 'Play'}
			</Button>
			<Button size={btnSize} icon={<StepForwardOutlined />} disabled={!hasSlots || !isPlaying} onClick={onNext}>
				{compact ? 'Next' : 'Next Slot'}
			</Button>
			<Tooltip title={isMuted ? 'Unmute audio' : 'Mute audio'}>
				<Button size={btnSize} icon={isMuted ? <AudioMutedOutlined /> : <SoundOutlined />} onClick={onToggleMute}>
					{isMuted ? (compact ? 'Mute' : 'Muted') : compact ? 'Audio' : 'Audio On'}
				</Button>
			</Tooltip>
			<Button size={btnSize} danger={isOffline} icon={<WifiOutlined />} onClick={onToggleOffline}>
				{isOffline ? (compact ? 'Offline' : 'Offline Mode (Queueing)') : 'Online'}
			</Button>
		</Space>
	);
};

export default PlayerControlBar;
