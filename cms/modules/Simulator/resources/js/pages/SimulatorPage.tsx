import React, { useState } from 'react';
import { Alert, Card, Col, Empty, Row, Space } from 'antd';
import { useSimulatorActions } from '../hooks/useSimulatorActions';
import type { FocusedScreenTelemetry } from '../types/simulator';
import { SimulatorToolbar } from '../components/SimulatorToolbar';
import { PartnerScreenList } from '../components/PartnerScreenList';
import { LocalScreenFormModal } from '../components/LocalScreenFormModal';
import { SyncApiKeyModal } from '../components/SyncApiKeyModal';
import { ScreenPlayerCard } from '../components/ScreenPlayerCard';
import { BeaconSummaryCard } from '../components/BeaconSummaryCard';
import { EventDebugPanel } from '../components/EventDebugPanel';

const noopJump = () => {};

export const SimulatorPage: React.FC = () => {
	const sim = useSimulatorActions();
	const [telemetry, setTelemetry] = useState<FocusedScreenTelemetry | null>(null);

	const focusedPlaylist = sim.focusedScreen ? sim.playlistsByScreenId[sim.focusedScreen.id] ?? null : null;
	const activeTelemetry = telemetry && sim.focusedScreen && telemetry.screenId === sim.focusedScreen.id ? telemetry : null;
	const cardColSpan = sim.activeScreens.length <= 1 ? 24 : 12;

	return (
		<Space direction="vertical" size={16} style={{ width: '100%' }}>
			<SimulatorToolbar
				syncedScreens={sim.syncedScreens}
				activeCount={sim.activeScreens.length}
				loadingAny={sim.loadingPlaylistIds.length > 0}
				onAddScreen={(id) => {
					const found = sim.syncedScreens.find((s) => s.id === id);
					if (found) sim.handleAddScreen(found);
				}}
				onRefreshAll={sim.handleRefreshAll}
				onPlayAll={() => sim.triggerGlobalCommand('play')}
				onPauseAll={() => sim.triggerGlobalCommand('pause')}
				onClearWall={sim.handleClearWall}
				onOpenCreateModal={() => sim.setCreateModalOpen(true)}
			/>
			<PartnerScreenList
				screens={sim.localScreens}
				pagination={sim.screenPagination}
				search={sim.search}
				activeScreenIds={sim.activeScreenIds}
				syncingScreenId={sim.syncingScreenId}
				batchSyncing={sim.batchSyncing}
				loading={sim.loadingScreens}
				onSearchChange={sim.setSearch}
				onPageChange={sim.handlePageChange}
				onSyncToCms={(screen) => sim.setSyncTargets([screen])}
				onBatchSyncAll={(unsynced) => sim.setSyncTargets(unsynced)}
				onAddToWall={sim.handleAddScreen}
				onRemoveFromWall={sim.handleRemoveScreen}
				onDelete={sim.handleDeleteScreen}
			/>
			{sim.error && <Alert type="error" message={sim.error} showIcon />}
			<Row gutter={[16, 16]}>
				<Col xs={24} lg={16}>
					<Space direction="vertical" size={16} style={{ width: '100%' }}>
						{sim.activeScreens.length === 0 ? (
							<Card size="small" title="LED Display Wall (0/4)">
								<Empty image={Empty.PRESENTED_IMAGE_SIMPLE} description='Click "Add to Wall" on up to 4 synced screens to run simultaneous playback' />
							</Card>
						) : (
							<Row gutter={[12, 12]}>
								{sim.activeScreens.map((screen) => (
									<Col key={screen.id} xs={24} xl={cardColSpan}>
										<ScreenPlayerCard
											screen={screen}
											playlistData={sim.playlistsByScreenId[screen.id] ?? null}
											loading={sim.loadingPlaylistIds.includes(screen.id)}
											isFocused={sim.focusedScreen?.id === screen.id}
											compact={sim.activeScreens.length > 1}
											globalCommand={sim.globalCommand}
											onFocus={sim.handleFocusScreen}
											onRefresh={sim.handleFetchNodePlaylist}
											onRemove={sim.handleRemoveScreen}
											onReportTelemetry={setTelemetry}
										/>
									</Col>
								))}
							</Row>
						)}
						<BeaconSummaryCard stats={sim.beaconStats} />
					</Space>
				</Col>
				<Col xs={24} lg={8}>
					<EventDebugPanel
						activeScreens={sim.activeScreens}
						playlistsByScreenId={sim.playlistsByScreenId}
						focusedScreenId={sim.focusedScreen?.id ?? null}
						playlistData={focusedPlaylist}
						activeIndex={activeTelemetry?.activeIndex ?? 0}
						remainingSeconds={activeTelemetry?.remainingSeconds ?? 0}
						refreshCountdown={activeTelemetry?.refreshCountdown ?? 0}
						offlineQueuedCount={activeTelemetry?.offlineQueuedCount ?? 0}
						beaconLogs={sim.beaconLogs}
						onFocusScreen={sim.handleFocusScreen}
						onSelectSlot={activeTelemetry?.jumpToSlot ?? noopJump}
						onClearLogs={sim.handleClearLogs}
					/>
				</Col>
			</Row>
			<LocalScreenFormModal open={sim.createModalOpen} loading={sim.submitting} onCancel={() => sim.setCreateModalOpen(false)} onSubmit={sim.handleCreateLocalScreen} />
			<SyncApiKeyModal open={sim.syncTargets.length > 0} targets={sim.syncTargets} loading={sim.syncingScreenId !== null || sim.batchSyncing} onCancel={() => sim.setSyncTargets([])} onConfirm={sim.handleConfirmSync} />
		</Space>
	);
};

export default SimulatorPage;
