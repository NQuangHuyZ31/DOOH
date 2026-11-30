import { config } from '@core/config/config.js';

const formatterCache = new Map<string, Intl.DateTimeFormat>();

const getDateFormatter = (timeZone: string): Intl.DateTimeFormat => {
	let formatter = formatterCache.get(timeZone);
	if (!formatter) {
		formatter = new Intl.DateTimeFormat('en-CA', { timeZone, year: 'numeric', month: '2-digit', day: '2-digit' });
		formatterCache.set(timeZone, formatter);
	}
	return formatter;
};

// Format a Date, epoch ms, or ISO timestamp into YYYY-MM-DD in the configured business timezone
export const formatBusinessDate = (input: Date | string | number, timeZone: string = config.timezone): string => {
	const date = input instanceof Date ? input : new Date(input);
	if (Number.isNaN(date.getTime())) return '';
	try {
		return getDateFormatter(timeZone).format(date);
	} catch {
		return getDateFormatter('UTC').format(date);
	}
};
