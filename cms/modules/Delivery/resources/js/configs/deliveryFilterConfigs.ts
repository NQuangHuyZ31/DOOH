import type { FilterFieldConfig, FilterSelectOption } from '@core/types/filter';

export const ORIENT_COLORS: Record<string, string> = { landscape: 'cyan', portrait: 'magenta', square: 'blue', ribbon: 'purple', custom: 'default' };
export const TYPE_COLORS: Record<string, string> = { video: 'blue', image: 'green', html5: 'orange', vast: 'purple' };

export const CAMPAIGN_STATUS_OPTIONS: FilterSelectOption[] = [
	{ label: 'Active', value: 'active' },
	{ label: 'Paused', value: 'paused' },
	{ label: 'Draft', value: 'draft' },
	{ label: 'Completed', value: 'completed' },
	{ label: 'Archived', value: 'archived' },
];

export const LINE_ITEM_STATUS_OPTIONS: FilterSelectOption[] = [
	{ label: 'Active', value: 'active' },
	{ label: 'Paused', value: 'paused' },
	{ label: 'Draft', value: 'draft' },
	{ label: 'Completed', value: 'completed' },
];

export const PACING_MODE_OPTIONS: FilterSelectOption[] = [
	{ label: 'Evenly (Spread Hourly)', value: 'evenly' },
	{ label: 'ASAP (Immediate Delivery)', value: 'asap' },
];

export const getCampaignFilterConfigs = (statusOptions: FilterSelectOption[] = CAMPAIGN_STATUS_OPTIONS): FilterFieldConfig[] => [
	{ name: 'search', type: 'search', placeholder: 'Search campaign name, code...', width: 260 },
	{ name: 'status', type: 'select', placeholder: 'Status', width: 140, options: statusOptions },
];

export const getLineItemFilterConfigs = (
	renderCampaign?: FilterFieldConfig['render'],
	statusOptions: FilterSelectOption[] = LINE_ITEM_STATUS_OPTIONS,
	pacingOptions: FilterSelectOption[] = PACING_MODE_OPTIONS,
): FilterFieldConfig[] => [
	{ name: 'search', type: 'search', placeholder: 'Search line item name, code...', width: 240 },
	...(renderCampaign ? [{ name: 'campaign_id', type: 'custom' as const, render: renderCampaign }] : []),
	{ name: 'pacing_mode', type: 'select', placeholder: 'Pacing Mode', width: 150, options: pacingOptions },
	{ name: 'status', type: 'select', placeholder: 'Status', width: 130, options: statusOptions },
];
