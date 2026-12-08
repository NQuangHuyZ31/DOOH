import React, { useState, useEffect, useCallback, useMemo } from 'react';
import { useNavigate } from 'react-router-dom';
import { Button, Space, Tabs } from 'antd';
import { PlusOutlined, ReloadOutlined, CompassOutlined } from '@ant-design/icons';
import { DynamicFilterBar } from '@core/components/DynamicFilterBar';
import { ListLayout } from '@core/components/ListLayout';
import { useCrudHandlers } from '@core/hooks/useCrudHandlers';
import { usePermission } from '@core/hooks/usePermission';
import { useAppDispatch, useAppSelector } from '@core/store/hooks';
import { VenueStatsBar } from '../components/VenueStatsBar';
import { ScreenTable } from '../components/ScreenTable';
import { VenueTable } from '../components/VenueTable';
import { VenueFormModal } from '../components/VenueFormModal';
import { ScreenFormModal } from '../components/ScreenFormModal';
import { ScreenCredentialsModal } from '../components/ScreenCredentialsModal';
import { VenueMapModal } from '../components/VenueMapModal';
import { getScreenFilterConfigs } from '../configs/screenFilterConfigs';
import { getVenueFilterConfigs } from '../configs/venueFilterConfigs';
import { setScreenFilters, setScreenPagination, setVenueFilters, setVenuePagination } from '../store/venueSlice';
import { fetchVenues, fetchScreens, createVenue, updateVenue, deleteVenue, createScreen, updateScreen, deleteScreen } from '../store/venueThunk';
import type { VenueItem, ScreenItem, VenueQueryParams, ScreenQueryParams } from '../types/venue';

type VenueModalState = { type: 'venue'; item: VenueItem | null } | { type: 'screen'; item: ScreenItem | null } | { type: 'credentials'; screenId: number } | { type: 'map' } | null;

export const VenueListPage: React.FC = () => {
	const dispatch = useAppDispatch();
	const navigate = useNavigate();
	const { hasPermission } = usePermission();
	const [canCreate, canEdit, canDelete, canViewSimulator] = [hasPermission('venue.create'), hasPermission('venue.edit'), hasPermission('venue.delete'), hasPermission('simulator.view')];

	const { venues, venuePagination, venueFilters, screens, screenPagination, screenFilters, loading, submitting } = useAppSelector((state) => state.venue);
	const metadata = useAppSelector((state) => state.metadata.data);
	const [activeTab, setActiveTab] = useState<'screens' | 'venues'>('screens');
	const [modal, setModal] = useState<VenueModalState>(null);

	const loadVenues = useCallback(() => {
		dispatch(fetchVenues({ ...venueFilters, page: venuePagination.current || 1, per_page: venuePagination.pageSize || 15 }));
	}, [dispatch, venueFilters, venuePagination.current, venuePagination.pageSize]);

	const loadScreens = useCallback(() => {
		dispatch(fetchScreens({ ...screenFilters, page: screenPagination.current || 1, per_page: screenPagination.pageSize || 15 }));
	}, [dispatch, screenFilters, screenPagination.current, screenPagination.pageSize]);

	useEffect(() => { loadVenues(); }, [loadVenues]);
	useEffect(() => { loadScreens(); }, [loadScreens]);

	const { handleSave: handleSaveVenue, handleDelete: handleDeleteVenue } = useCrudHandlers<VenueItem, Partial<VenueItem>>({
		entityName: 'Venue', editingItem: modal?.type === 'venue' ? modal.item : null, createThunk: createVenue, updateThunk: updateVenue, deleteThunk: deleteVenue,
		onSaved: () => { setModal(null); loadVenues(); },
	});

	const { handleSave: handleSaveScreen, handleDelete: handleDeleteScreen } = useCrudHandlers<ScreenItem, Partial<ScreenItem>>({
		entityName: 'Screen', editingItem: modal?.type === 'screen' ? modal.item : null, createThunk: createScreen, updateThunk: updateScreen, deleteThunk: deleteScreen,
		createSuccessMessage: 'Screen registered successfully.',
		onSaved: () => { setModal(null); loadScreens(); },
	});

	const screenFilterConfigs = useMemo(() => getScreenFilterConfigs({
		venueOptions: venues.map((v) => ({ label: `${v.name} (${v.code})`, value: v.id })),
		screenTypeOptions: metadata?.enums?.screen_types,
		statusOptions: metadata?.statuses?.common || metadata?.statuses?.venue,
	}), [venues, metadata]);

	const venueFilterConfigs = useMemo(() => getVenueFilterConfigs({
		venueTypeOptions: metadata?.enums?.venue_types,
		statusOptions: metadata?.statuses?.venue,
	}), [metadata]);

	const renderActions = (
		<Space>
			<Button icon={<CompassOutlined />} onClick={() => setModal({ type: 'map' })}>View on Map</Button>
			<Button icon={<ReloadOutlined />} onClick={() => { loadVenues(); loadScreens(); }}>Refresh</Button>
			{canCreate && (
				<Button type="primary" icon={<PlusOutlined />} onClick={() => setModal({ type: activeTab === 'screens' ? 'screen' : 'venue', item: null })}>
					{activeTab === 'screens' ? 'Register Screen' : 'Add Venue'}
				</Button>
			)}
		</Space>
	);

	const tabItems = [
		{
			key: 'screens',
			label: `Screens (${screenPagination.total || screens.length})`,
			children: (
				<Space direction="vertical" size="middle" style={{ width: '100%', padding: '12px 0' }}>
					<DynamicFilterBar filters={screenFilterConfigs} onChange={(f) => dispatch(setScreenFilters(f as ScreenQueryParams))} />
					<ScreenTable data={screens} loading={loading} pagination={{ ...screenPagination, onChange: (page, pageSize) => dispatch(setScreenPagination({ current: page, pageSize })) }} canEdit={canEdit} canDelete={canDelete} canViewSimulator={canViewSimulator} onEdit={(item) => setModal({ type: 'screen', item })} onDelete={handleDeleteScreen} onPreview={() => navigate('/admin/simulator')} onShowCredentials={(item) => setModal({ type: 'credentials', screenId: item.id })} />
				</Space>
			),
		},
		{
			key: 'venues',
			label: `Venues (${venuePagination.total || venues.length})`,
			children: (
				<Space direction="vertical" size="middle" style={{ width: '100%', padding: '12px 0' }}>
					<DynamicFilterBar filters={venueFilterConfigs} onChange={(f) => dispatch(setVenueFilters(f as VenueQueryParams))} />
					<VenueTable data={venues} loading={loading} pagination={{ ...venuePagination, onChange: (page, pageSize) => dispatch(setVenuePagination({ current: page, pageSize })) }} canEdit={canEdit} canDelete={canDelete} onEdit={(item) => setModal({ type: 'venue', item })} onDelete={handleDeleteVenue} />
				</Space>
			),
		},
	];

	return (
		<ListLayout title="DOOH Screen & Venue Hub" description="Manage physical locations, screen display specs, Edge Player credentials and telemetry" extraActions={renderActions}>
			<VenueStatsBar venues={venues} screens={screens} totalVenues={venuePagination.total} totalScreens={screenPagination.total} />
			<Tabs activeKey={activeTab} onChange={(k) => setActiveTab(k as 'screens' | 'venues')} items={tabItems} />
			<VenueFormModal open={modal?.type === 'venue'} initialValues={modal?.type === 'venue' ? modal.item : null} loading={submitting} onCancel={() => setModal(null)} onSubmit={handleSaveVenue} />
			<ScreenFormModal open={modal?.type === 'screen'} venues={venues} initialValues={modal?.type === 'screen' ? modal.item : null} loading={submitting} onCancel={() => setModal(null)} onSubmit={handleSaveScreen} />
			<ScreenCredentialsModal open={modal?.type === 'credentials'} screenId={modal?.type === 'credentials' ? modal.screenId : null} canEdit={canEdit} onClose={() => setModal(null)} />
			<VenueMapModal open={modal?.type === 'map'} venues={venues} onCancel={() => setModal(null)} />
		</ListLayout>
	);
};

export default VenueListPage;
