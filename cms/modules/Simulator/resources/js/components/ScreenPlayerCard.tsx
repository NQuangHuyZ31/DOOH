import React, { useCallback, useEffect } from 'react';
import { Button, Card, Space, Tag, Tooltip, Typography } from 'antd';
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
	compact?: boolean;
	globalCommand: GlobalPlaybackCommand | null;
	onFocus: (screenId: number) => void;
	onRefresh: (screen: SimulatorScreenItem) => void;
	onRemove: (screenId: number) => void;
	onReportTelemetry: (telemetry: FocusedScreenTelemetry) => void;
}

export const ScreenPlayerCard: React.FC<ScreenPlayerCardProps> = ({ screen, playlistData, loading, isFocused, compact = false, globalCommand, onFocus, onRefresh, onRemove, onReportTelemetry }) => {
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
			style={{ height: '100%', borderColor: isFocused ? UREKA_COLORS.primary : undefined, cursor: isFocused ? 'default' : 'pointer' }}
			title={
				<div style={{ display: 'flex', alignItems: 'center', gap: 6, minWidth: 0 }}>
					<Typography.Text strong ellipsis={{ tooltip: `${screen.name} [${screen.code}]` }} style={{ maxWidth: '100%', fontSize: 13 }}>
						{`${screen.name} [${screen.code}]`}
					</Typography.Text>
					{isFocused && <Tag color="magenta" style={{ margin: 0, flexShrink: 0 }}>Inspecting</Tag>}
				</div>
			}
			extra={
				<Space size={2} onClick={(e) => e.stopPropagation()}>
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
			<LedFrameMockup screen={screenMeta} hasSlots={(playlistData?.playlist.length || 0) > 0} engine={engine} compact={compact} />
		</Card>
	);
};

export default ScreenPlayerCard;
