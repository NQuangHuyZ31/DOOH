import dayjs, { type Dayjs } from 'dayjs';

export const DATE_RANGE_PRESETS: Array<{ label: string; value: [Dayjs, Dayjs] }> = [
	{ label: 'Today', value: [dayjs(), dayjs()] },
	{ label: 'Yesterday', value: [dayjs().subtract(1, 'day'), dayjs().subtract(1, 'day')] },
	{ label: 'Last 7 Days', value: [dayjs().subtract(6, 'day'), dayjs()] },
	{ label: 'Last 30 Days', value: [dayjs().subtract(29, 'day'), dayjs()] },
	{ label: 'This Month', value: [dayjs().startOf('month'), dayjs()] },
];
