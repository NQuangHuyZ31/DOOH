import React from 'react';
import { Button, Space, Tooltip } from 'antd';
import { AudioMutedOutlined, PauseCircleOutlined, PlayCircleOutlined, SoundOutlined, StepForwardOutlined, WifiOutlined } from '@ant-design/icons';

interface PlayerControlBarProps {
	isPlaying: boolean;
	isMuted: boolean;
	isOffline: boolean;
	hasSlots: boolean;
	onTogglePlay: () => void;
	onToggleMute: () => void;
	onToggleOffline: () => void;
	onNext: () => void;
}

export const PlayerControlBar: React.FC<PlayerControlBarProps> = ({ isPlaying, isMuted, isOffline, hasSlots, onTogglePlay, onToggleMute, onToggleOffline, onNext }) => (
	<Space wrap>
		<Button type="primary" icon={isPlaying ? <PauseCircleOutlined /> : <PlayCircleOutlined />} disabled={!hasSlots} onClick={onTogglePlay}>
			{isPlaying ? 'Pause' : 'Play'}
		</Button>
		<Button icon={<StepForwardOutlined />} disabled={!hasSlots || !isPlaying} onClick={onNext}>
			Next Slot
		</Button>
		<Tooltip title={isMuted ? 'Unmute audio' : 'Mute audio'}>
			<Button icon={isMuted ? <AudioMutedOutlined /> : <SoundOutlined />} onClick={onToggleMute}>
				{isMuted ? 'Muted' : 'Audio On'}
			</Button>
		</Tooltip>
		<Button danger={isOffline} icon={<WifiOutlined />} onClick={onToggleOffline}>
			{isOffline ? 'Offline Mode (Queueing)' : 'Online'}
		</Button>
	</Space>
);

export default PlayerControlBar;
