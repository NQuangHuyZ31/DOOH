import React from 'react';
import { Tooltip, Typography, theme } from 'antd';
import dayjs from 'dayjs';
import { UREKA_COLORS } from '@core/configs/theme';
import type { ScheduleScreen } from '../types/schedule';
import { formatScheduleDate, getActiveItemsOnDate } from '../utils/scheduleHelpers';

interface ScheduleMonthViewProps {
	month: string;
	daysInMonth: number;
	screens: ScheduleScreen[];
	singleScreenMode: boolean;
	onOpenDay: (date: string, screenId?: number) => void;
}

const WEEKDAYS = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];

export const ScheduleMonthView: React.FC<ScheduleMonthViewProps> = ({ month, daysInMonth, screens, singleScreenMode, onOpenDay }) => {
	const { token } = theme.useToken();
	const today = dayjs().format('YYYY-MM-DD');
	const startOffset = (dayjs(`${month}-01`).day() + 6) % 7;
	const totalCells = Math.ceil((startOffset + daysInMonth) / 7) * 7;

	return (
		<div style={{ overflowX: 'auto', border: `1px solid ${token.colorBorderSecondary}`, borderRadius: token.borderRadiusLG, background: token.colorBgContainer }}>
			<div style={{ minWidth: 680 }}>
				<div style={{ display: 'grid', gridTemplateColumns: 'repeat(7, minmax(0, 1fr))', background: token.colorFillAlter, borderBottom: `1px solid ${token.colorBorderSecondary}` }}>
					{WEEKDAYS.map((day) => (
						<div key={day} style={{ padding: '8px 0', textAlign: 'center', fontSize: 12, fontWeight: 600, color: token.colorTextSecondary }}>
							{day}
						</div>
					))}
				</div>
				<div style={{ display: 'grid', gridTemplateColumns: 'repeat(7, minmax(0, 1fr))' }}>
					{Array.from({ length: totalCells }, (_, idx) => {
						const dayNum = idx - startOffset + 1;
						const borderStyle = { borderRight: (idx + 1) % 7 !== 0 ? `1px solid ${token.colorBorderSecondary}` : 'none', borderBottom: idx < totalCells - 7 ? `1px solid ${token.colorBorderSecondary}` : 'none' };
						if (dayNum < 1 || dayNum > daysInMonth) {
							return <div key={idx} style={{ minHeight: 96, padding: 8, background: token.colorFillQuaternary, ...borderStyle }} />;
						}

						const dateStr = formatScheduleDate(month, dayNum);
						const dayScreens = screens.map((screen) => ({ screen, items: getActiveItemsOnDate(screen, dateStr) })).filter((entry) => entry.items.length > 0);
						const totalLineItems = dayScreens.reduce((sum, entry) => sum + entry.items.length, 0);
						const isToday = dateStr === today;
						const tipText = dayScreens.length
							? `${dateStr}: ${dayScreens.length} screen(s), ${totalLineItems} Line Item(s) — ${dayScreens.map((e) => `${e.screen.code} (${e.items.length})`).join(', ')}`
							: `${dateStr}: No scheduled playback`;

						return (
							<Tooltip key={idx} title={tipText}>
								<div
									onClick={() => onOpenDay(dateStr, singleScreenMode ? screens[0]?.id : undefined)}
									style={{ minHeight: 96, padding: 8, cursor: 'pointer', display: 'flex', flexDirection: 'column', justifyContent: 'space-between', gap: 6, ...borderStyle }}
								>
									<div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
										<span
											style={{
												width: 24,
												height: 24,
												borderRadius: '50%',
												display: 'inline-flex',
												alignItems: 'center',
												justifyContent: 'center',
												fontSize: 12,
												fontWeight: isToday ? 600 : 500,
												background: isToday ? UREKA_COLORS.primary : 'transparent',
												color: isToday ? token.colorWhite : token.colorTextSecondary,
											}}
										>
											{dayNum}
										</span>
										{totalLineItems > 0 && (
											<Typography.Text type="secondary" style={{ fontSize: 11 }}>
												{totalLineItems} LI
											</Typography.Text>
										)}
									</div>
									<div style={{ display: 'flex', flexDirection: 'column', gap: 3, fontSize: 12 }}>
										{singleScreenMode && dayScreens[0]
											? dayScreens[0].items.slice(0, 3).map((item) => (
													<div key={item.id} style={{ display: 'flex', alignItems: 'center', gap: 6, minWidth: 0 }}>
														<span style={{ width: 5, height: 5, borderRadius: '50%', background: UREKA_COLORS.primary, flexShrink: 0 }} />
														<Typography.Text ellipsis style={{ fontSize: 12 }}>
															{item.campaign_name}
														</Typography.Text>
													</div>
												))
											: dayScreens.slice(0, 3).map((entry) => (
													<div key={entry.screen.id} style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 4, minWidth: 0 }}>
														<span style={{ display: 'flex', alignItems: 'center', gap: 6, minWidth: 0 }}>
															<span style={{ width: 5, height: 5, borderRadius: '50%', background: UREKA_COLORS.primary, flexShrink: 0 }} />
															<Typography.Text ellipsis style={{ fontSize: 12 }}>
																{entry.screen.code}
															</Typography.Text>
														</span>
														<Typography.Text type="secondary" style={{ fontSize: 11, flexShrink: 0 }}>
															{entry.items.length}
														</Typography.Text>
													</div>
												))}
										{!dayScreens.length && (
											<Typography.Text type="secondary" style={{ fontSize: 12, opacity: 0.4 }}>
												·
											</Typography.Text>
										)}
										{(singleScreenMode ? (dayScreens[0]?.items.length ?? 0) : dayScreens.length) > 3 && (
											<Typography.Text type="secondary" style={{ fontSize: 11, paddingLeft: 11 }}>
												+{(singleScreenMode ? dayScreens[0].items.length : dayScreens.length) - 3} more
											</Typography.Text>
										)}
									</div>
								</div>
							</Tooltip>
						);
					})}
				</div>
			</div>
		</div>
	);
};

export default ScheduleMonthView;
