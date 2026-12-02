import type { ReactNode } from 'react';

export type FilterFieldType = 'search' | 'select' | 'date-range' | 'custom';

export interface FilterSelectOption {
	label: string;
	value: string | number;
}

export interface FilterFieldConfig {
	name: string;
	type: FilterFieldType;
	label?: string;
	placeholder?: string;
	width?: number | string;
	defaultValue?: unknown;
	options?: FilterSelectOption[];
	render?: (value: unknown, onChange: (val: unknown) => void) => ReactNode;
}
