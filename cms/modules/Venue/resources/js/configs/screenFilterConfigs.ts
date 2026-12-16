import React from 'react';
import { RemoteSearchSelect, type RemoteSearchSelectProps } from '@core/components/RemoteSearchSelect';
import type { FilterFieldConfig, FilterSelectOption } from '@core/types/filter';
import type { VenueItem } from '../types/venue';

const defaultConnectivityOptions: FilterSelectOption[] = [
	{ label: 'Online', value: 'online' },
	{ label: 'Offline', value: 'offline' },
	{ label: 'Degraded', value: 'degraded' },
];

interface ScreenFilterConfigOptions {
	screenTypeOptions?: FilterSelectOption[];
	connectivityOptions?: FilterSelectOption[];
	statusOptions?: FilterSelectOption[];
}

export const getScreenFilterConfigs = ({
	screenTypeOptions = [],
	connectivityOptions = defaultConnectivityOptions,
	statusOptions = [],
}: ScreenFilterConfigOptions = {}): FilterFieldConfig[] => [
	{
		name: 'search',
		type: 'search',
		placeholder: 'Search screen name, code, device UID...',
		width: 250,
	},
	{
		name: 'venue_id',
		type: 'custom',
		width: 220,
		render: (value, onChange) =>
			React.createElement(RemoteSearchSelect as React.ComponentType<RemoteSearchSelectProps<VenueItem>>, {
				endpoint: '/venue',
				allowClear: true,
				placeholder: 'Filter by Venue',
				style: { width: '100%' },
				value: value as number | undefined,
				onChange,
				mapOption: (v: VenueItem) => ({ value: v.id, label: `${v.name} (${v.code})` }),
			}),
	},
	{
		name: 'screen_type',
		type: 'select',
		placeholder: 'Screen Type',
		width: 150,
		options: screenTypeOptions,
	},
	{
		name: 'connectivity_status',
		type: 'select',
		placeholder: 'Connectivity',
		width: 140,
		options: connectivityOptions,
	},
	{
		name: 'status',
		type: 'select',
		placeholder: 'Status',
		width: 130,
		options: statusOptions,
	},
];
