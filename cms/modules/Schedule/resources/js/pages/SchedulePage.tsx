import React, { useCallback, useEffect } from 'react';
import { Alert, Button, DatePicker, Grid, Segmented, Select, Space, Spin } from 'antd';
import { CalendarOutlined, ReloadOutlined, UnorderedListOutlined } from '@ant-design/icons';
import dayjs from 'dayjs';
import { ListLayout } from '@core/components/ListLayout';
import { useAppDispatch, useAppSelector } from '@core/store/hooks';
import { ScheduleDayDrawer } from '../components/ScheduleDayDrawer';
import { ScheduleMonthView } from '../components/ScheduleMonthView';
import { ScheduleTimelineView } from '../components/ScheduleTimelineView';
import { setScheduleDrawer, setScheduleMonth, setScheduleViewMode, setSelectedScreenId } from '../store/scheduleSlice';
import { fetchSchedule } from '../store/scheduleThunk';
import type { ScheduleViewMode } from '../types/schedule';

export const SchedulePage: React.FC = () => {
	const dispatch = useAppDispatch();
	const bp = Grid.useBreakpoint();
	const isMobile = Object.keys(bp).length > 0 && !bp.md;
	const { month, daysInMonth, screens, selectedScreenId, viewMode, drawer, loading, error } = useAppSelector((state) => state.schedule);

	const loadSchedule = useCallback(() => {
		dispatch(fetchSchedule({ month }));
	}, [dispatch, month]);

	useEffect(() => {
		loadSchedule();
	}, [loadSchedule]);

	const filteredScreens = selectedScreenId ? screens.filter((s) => s.id === selectedScreenId) : screens;

	const extraActions = (
		<Space wrap>
			<Segmented
				value={viewMode}
				onChange={(val) => dispatch(setScheduleViewMode(val as ScheduleViewMode))}
				options={[
					{ value: 'timeline', label: 'Timeline', icon: <UnorderedListOutlined /> },
					{ value: 'calendar', label: 'Calendar', icon: <CalendarOutlined /> },
				]}
			/>
			<DatePicker picker="month" allowClear={false} value={dayjs(`${month}-01`)} onChange={(d) => d && dispatch(setScheduleMonth(d.format('YYYY-MM')))} />
			<Select
				allowClear
				showSearch
				optionFilterProp="label"
				placeholder="All screens"
				style={{ width: isMobile ? '100%' : 230, minWidth: isMobile ? 180 : undefined }}
				value={selectedScreenId}
				onChange={(val) => dispatch(setSelectedScreenId(val))}
				options={screens.map((s) => ({ value: s.id, label: `${s.code} — ${s.venue_name}` }))}
			/>
			<Button icon={<ReloadOutlined />} onClick={loadSchedule} loading={loading}>
				Refresh
			</Button>
		</Space>
	);

	return (
		<ListLayout title="Screen Playback Schedule" description="View active line items per screen across the calendar without opening line items individually" extraActions={extraActions}>
			{error && <Alert type="error" message={error} showIcon style={{ marginBottom: 16 }} />}
			<Spin spinning={loading}>
				{viewMode === 'timeline' ? (
					<ScheduleTimelineView month={month} daysInMonth={daysInMonth} screens={filteredScreens} onOpenDay={(date, screenId) => dispatch(setScheduleDrawer({ date, screenId }))} />
				) : (
					<ScheduleMonthView
						month={month}
						daysInMonth={daysInMonth}
						screens={filteredScreens}
						singleScreenMode={Boolean(selectedScreenId)}
						onOpenDay={(date, screenId) => dispatch(setScheduleDrawer({ date, screenId }))}
					/>
				)}
			</Spin>
			<ScheduleDayDrawer drawer={drawer} screens={screens} onClose={() => dispatch(setScheduleDrawer(null))} />
		</ListLayout>
	);
};

export default SchedulePage;
