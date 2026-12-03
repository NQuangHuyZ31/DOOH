import React, { useCallback, useEffect } from 'react';
import { Button, Card, Space, Tag, Tooltip } from 'antd';
import { CloseOutlined, EyeOutlined, ReloadOutlined } from '@ant-design/icons';
import { UREKA_COLORS } from '@core/configs/theme';
import { toScreenMeta } from '../Action/simulatorApi';
import { usePlayerEngine } from '../hooks/usePlayerEngine';
import type { FocusedScreenTelemetry, GlobalPlaybackCommand, SimulatorPlaylistData, SimulatorScreenItem } from '../types/simulator';
import { LedFrameMockup } from './LedFrameMockup';

interface ScreenPlayerCardProps {
	screen: SimulatorScreenItem;
	playlistData: SimulatorPlaylistData | null;
	loading: boolean;
	isFocused: boolean;
	globalCommand: GlobalPlaybackCommand | null;
	onFocus: (screenId: number) => void;
	onRefresh: (screen: SimulatorScreenItem) => void;
	onRemove: (screenId: number) => void;
	onReportTelemetry: (telemetry: FocusedScreenTelemetry) => void;
}

export const ScreenPlayerCard: React.FC<ScreenPlayerCardProps> = ({ screen, playlistData, loading, isFocused, globalCommand, onFocus, onRefresh, onRemove, onReportTelemetry }) => {
	const handleAutoRefresh = useCallback(() => onRefresh(screen), [onRefresh, screen]);
	const engine = usePlayerEngine(playlistData, handleAutoRefresh, screen, globalCommand);
	const screenMeta = toScreenMeta(screen);

	useEffect(() => {
		if (!isFocused) return;
		onReportTelemetry({
			screenId: screen.id,
			activeIndex: engine.activeIndex,
			remainingSeconds: engine.remainingSeconds,
			refreshCountdown: engine.refreshCountdown,
			offlineQueuedCount: engine.offlineQueuedCount,
			jumpToSlot: engine.jumpToSlot,
		});
	}, [isFocused, screen.id, engine.activeIndex, engine.remainingSeconds, engine.refreshCountdown, engine.offlineQueuedCount, engine.jumpToSlot, onReportTelemetry]);

	return (
		<Card
			size="small"
			onClick={() => !isFocused && onFocus(screen.id)}
			style={{ borderColor: isFocused ? UREKA_COLORS.primary : undefined, cursor: isFocused ? 'default' : 'pointer' }}
			title={
				<Space size={6} wrap>
					<span>{`${screen.name} [${screen.code}]`}</span>
					{isFocused && (
						<Tag color="magenta" style={{ margin: 0 }}>
							Inspecting
						</Tag>
					)}
				</Space>
			}
			extra={
				<Space size={4} onClick={(e) => e.stopPropagation()}>
					{!isFocused && (
						<Tooltip title="Inspect telemetry & queue">
							<Button size="small" type="text" icon={<EyeOutlined />} onClick={() => onFocus(screen.id)} />
						</Tooltip>
					)}
					<Tooltip title="Refresh Node playlist">
						<Button size="small" type="text" icon={<ReloadOutlined spin={loading} />} onClick={() => onRefresh(screen)} />
					</Tooltip>
					<Tooltip title="Remove from wall">
						<Button size="small" type="text" danger icon={<CloseOutlined />} onClick={() => onRemove(screen.id)} />
					</Tooltip>
				</Space>
			}
		>
			<LedFrameMockup screen={screenMeta} hasSlots={(playlistData?.playlist.length || 0) > 0} engine={engine} />
		</Card>
	);
};

export default ScreenPlayerCard;
