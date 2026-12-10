import React, { useState } from 'react';
import { Empty, Grid, Tooltip, Typography, theme } from 'antd';
import { CaretDownOutlined, CaretRightOutlined } from '@ant-design/icons';
import dayjs from 'dayjs';
import { UREKA_COLORS } from '@core/configs/theme';
import type { ScheduleScreen } from '../types/schedule';
import { clampMonthBounds, formatScheduleDate, getActiveItemsOnDate } from '../utils/scheduleHelpers';

interface ScheduleTimelineViewProps {
	month: string;
	daysInMonth: number;
	screens: ScheduleScreen[];
	onOpenDay: (date: string, screenId?: number) => void;
}

const BAR_COLORS = [UREKA_COLORS.primary, UREKA_COLORS.info, UREKA_COLORS.purple, UREKA_COLORS.success, UREKA_COLORS.warning];
const DAY_W = 34;

export const ScheduleTimelineView: React.FC<ScheduleTimelineViewProps> = ({ month, daysInMonth, screens, onOpenDay }) => {
	const { token } = theme.useToken();
	const bp = Grid.useBreakpoint();
	const isMobile = Object.keys(bp).length > 0 && !bp.md;
	const leftW = isMobile ? 140 : 240;
	const [collapsed, setCollapsed] = useState<Record<number, boolean>>({});
	const today = dayjs().format('YYYY-MM-DD');
	const days = Array.from({ length: daysInMonth }, (_, i) => i + 1);
	const trackW = daysInMonth * DAY_W;

	if (screens.length === 0) return <Empty description="No screens match the current filter." style={{ padding: 48 }} />;

	const toggleScreen = (id: number) => setCollapsed((prev) => ({ ...prev, [id]: !prev[id] }));
	const stickyCol = (zIndex: number, bg: string): React.CSSProperties => ({
		position: 'sticky', left: 0, zIndex, width: leftW, flexShrink: 0, background: bg, borderRight: `1px solid ${token.colorBorderSecondary}`,
	});

	return (
		<div style={{ overflowX: 'auto', border: `1px solid ${token.colorBorderSecondary}`, borderRadius: token.borderRadiusLG, background: token.colorBgContainer }}>
			<div style={{ minWidth: leftW + trackW }}>
				<div style={{ display: 'flex', background: token.colorFillAlter, borderBottom: `1px solid ${token.colorBorderSecondary}`, fontSize: 12, fontWeight: 600 }}>
					<div style={{ ...stickyCol(2, token.colorFillAlter), padding: '8px 12px' }}>Screen / Line Item</div>
					{days.map((d) => {
						const isToday = formatScheduleDate(month, d) === today;
						return <div key={d} style={{ width: DAY_W, flexShrink: 0, padding: '8px 0', textAlign: 'center', borderLeft: `1px solid ${token.colorBorderSecondary}`, color: isToday ? UREKA_COLORS.primary : token.colorTextSecondary }}>{d}</div>;
					})}
				</div>
				{screens.map((screen) => {
					const isOpen = !collapsed[screen.id];
					return (
						<div key={screen.id} style={{ borderTop: `1px solid ${token.colorBorderSecondary}` }}>
							<div style={{ display: 'flex', background: token.colorFillQuaternary }}>
								<div onClick={() => toggleScreen(screen.id)} style={{ ...stickyCol(1, token.colorBgContainer), padding: '8px 12px', cursor: 'pointer', display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 8 }}>
									<div style={{ display: 'flex', alignItems: 'center', gap: 6, minWidth: 0 }}>
										{isOpen ? <CaretDownOutlined style={{ fontSize: 11, color: token.colorTextSecondary }} /> : <CaretRightOutlined style={{ fontSize: 11, color: token.colorTextSecondary }} />}
										<div style={{ minWidth: 0 }}>
											<Typography.Text strong ellipsis style={{ display: 'block', fontSize: 12 }}>{screen.code}</Typography.Text>
											{!isMobile && <Typography.Text type="secondary" ellipsis style={{ display: 'block', fontSize: 11 }}>{screen.venue_name} • {screen.operating_hours}</Typography.Text>}
										</div>
									</div>
									<Typography.Text type="secondary" style={{ fontSize: 11, flexShrink: 0 }}>{screen.items.length} LI</Typography.Text>
								</div>
								<div style={{ position: 'relative', display: 'flex', width: trackW, flexShrink: 0 }}>
									{days.map((d) => {
										const dateStr = formatScheduleDate(month, d);
										const active = getActiveItemsOnDate(screen, dateStr);
										const tip = active.length ? `${screen.code} (${dateStr}): ${active.length} Line Item(s) — ${active.map((i) => i.code).join(', ')}` : `${screen.code} (${dateStr}): Empty`;
										return (
											<Tooltip key={d} title={tip}>
												<div onClick={() => onOpenDay(dateStr, screen.id)} style={{ width: DAY_W, height: 46, flexShrink: 0, borderLeft: `1px solid ${token.colorBorderSecondary}`, cursor: 'pointer', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 11, color: active.length ? UREKA_COLORS.primary : token.colorTextQuaternary }}>
													{active.length ? `• ${active.length}` : '·'}
												</div>
											</Tooltip>
										);
									})}
								</div>
							</div>
							{isOpen && screen.items.map((item, idx) => {
								const { startDay, endDay } = clampMonthBounds(item.start_date, item.end_date, month, daysInMonth);
								const left = (startDay - 1) * DAY_W + 3;
								const width = Math.max(DAY_W - 6, (endDay - startDay + 1) * DAY_W - 6);
								const color = BAR_COLORS[idx % BAR_COLORS.length];
								return (
									<div key={item.id} style={{ display: 'flex', borderTop: `1px solid ${token.colorBorderSecondary}` }}>
										<div style={{ ...stickyCol(1, token.colorBgContainer), padding: isMobile ? '7px 8px 7px 20px' : '7px 12px 7px 28px', display: 'flex', justifyContent: 'space-between', gap: 6, fontSize: 12 }}>
											<Typography.Text type="secondary" ellipsis>{item.code}</Typography.Text>
											{!isMobile && <Typography.Text type="secondary" style={{ fontSize: 11, flexShrink: 0 }}>{startDay}–{endDay}</Typography.Text>}
										</div>
										<div style={{ position: 'relative', width: trackW, height: 34, flexShrink: 0 }}>
											<Tooltip title={`${item.code} — ${item.campaign_name} (${item.start_date} to ${item.end_date})`}>
												<div onClick={() => onOpenDay(item.start_date >= `${month}-01` ? item.start_date : `${month}-01`, screen.id)} style={{ position: 'absolute', top: 5, left, width, height: 24, borderRadius: 6, background: token.colorFillAlter, border: `1px solid ${token.colorBorderSecondary}`, borderLeft: `3px solid ${color}`, padding: '0 8px', display: 'flex', alignItems: 'center', gap: 6, cursor: 'pointer', overflow: 'hidden', fontSize: 12 }}>
													<span style={{ width: 6, height: 6, borderRadius: '50%', background: color, flexShrink: 0 }} />
													<Typography.Text ellipsis style={{ fontSize: 12 }}>{item.campaign_name}</Typography.Text>
												</div>
											</Tooltip>
										</div>
									</div>
								);
							})}
						</div>
					);
				})}
			</div>
		</div>
	);
};

export default ScheduleTimelineView;
