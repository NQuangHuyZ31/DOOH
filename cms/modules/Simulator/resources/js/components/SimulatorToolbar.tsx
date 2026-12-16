import React, { useCallback, useRef } from 'react';
import { Button, Card, Space, Tag, Typography } from 'antd';
import { ClearOutlined, CloudDownloadOutlined, PauseCircleOutlined, PlayCircleOutlined, PlusOutlined } from '@ant-design/icons';
import { RemoteSearchSelect } from '@core/components/RemoteSearchSelect';
import { MAX_ACTIVE_SCREENS } from '../store/simulatorSlice';
import type { SimulatorScreenItem } from '../types/simulator';

interface SimulatorToolbarProps {
	syncedScreens: SimulatorScreenItem[];
	activeCount: number;
	loadingAny: boolean;
	onAddScreen: (screen: SimulatorScreenItem) => void;
	onRefreshAll: () => void;
	onPlayAll: () => void;
	onPauseAll: () => void;
	onClearWall: () => void;
	onOpenCreateModal: () => void;
}

export const SimulatorToolbar: React.FC<SimulatorToolbarProps> = ({ syncedScreens, activeCount, loadingAny, onAddScreen, onRefreshAll, onPlayAll, onPauseAll, onClearWall, onOpenCreateModal }) => {
	const screenPoolRef = useRef<Map<number, SimulatorScreenItem>>(new Map());
	const handleItemsLoaded = useCallback((items: SimulatorScreenItem[]) => {
		items.forEach((s) => screenPoolRef.current.set(s.id, s));
	}, []);

	return (
		<Card size="small">
			<div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 12 }}>
				<Space wrap>
					<Typography.Title level={5} style={{ margin: 0 }}>
						DOOH Partner Mini-CMS & Multi-Screen Player
					</Typography.Title>
					<RemoteSearchSelect<SimulatorScreenItem>
						endpoint="/simulator/screen"
						filterItem={(s) => s.sync_status === 'synced'}
						initialOptions={syncedScreens.map((s) => ({ value: s.id, label: `${s.name} [${s.code}] — ${s.resolution_width}×${s.resolution_height}` }))}
						mapOption={(s) => ({ value: s.id, label: `${s.name} [${s.code}] — ${s.resolution_width}×${s.resolution_height}` })}
						onItemsLoaded={handleItemsLoaded}
						placeholder="Add a synced screen to wall..."
						style={{ width: 260, maxWidth: '100%' }}
						value={null}
						disabled={activeCount >= MAX_ACTIVE_SCREENS}
						onChange={(id) => {
							const found = screenPoolRef.current.get(Number(id)) || syncedScreens.find((s) => s.id === Number(id));
							if (found) onAddScreen(found);
						}}
					/>
				<Button type="primary" icon={<PlayCircleOutlined />} disabled={activeCount === 0} onClick={onPlayAll}>
					Play All
				</Button>
				<Button icon={<PauseCircleOutlined />} disabled={activeCount === 0} onClick={onPauseAll}>
					Pause All
				</Button>
				<Button icon={<CloudDownloadOutlined />} loading={loadingAny} disabled={activeCount === 0} onClick={onRefreshAll}>
					Refresh All
				</Button>
				{activeCount > 0 && (
					<Button danger type="text" icon={<ClearOutlined />} onClick={onClearWall}>
						Clear Wall
					</Button>
				)}
			</Space>
			<Space wrap>
				<Tag color={activeCount > 0 ? 'success' : 'default'}>{`Active: ${activeCount}/${MAX_ACTIVE_SCREENS}`}</Tag>
				<Button icon={<PlusOutlined />} onClick={onOpenCreateModal}>
					Add Local Screen
				</Button>
			</Space>
		</div>
	</Card>
	);
};

export default SimulatorToolbar;
