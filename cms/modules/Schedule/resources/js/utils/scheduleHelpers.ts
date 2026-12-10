import type { ScheduleLineItem, ScheduleScreen } from '../types/schedule';

export const formatScheduleDate = (month: string, day: number): string => `${month}-${String(day).padStart(2, '0')}`;

export const getActiveItemsOnDate = (screen: ScheduleScreen, dateStr: string): ScheduleLineItem[] =>
	screen.items.filter((item) => dateStr >= item.start_date && dateStr <= item.end_date);

export const clampMonthBounds = (startDate: string, endDate: string, month: string, daysInMonth: number): { startDay: number; endDay: number } => {
	const monthStart = `${month}-01`;
	const monthEnd = formatScheduleDate(month, daysInMonth);
	const startDay = startDate <= monthStart ? 1 : Number(startDate.slice(8, 10));
	const endDay = endDate >= monthEnd ? daysInMonth : Number(endDate.slice(8, 10));
	return { startDay, endDay };
};
