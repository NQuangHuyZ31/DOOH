import React from 'react';
import { CalendarOutlined } from '@ant-design/icons';
import type { AppRoute } from '@core/routes/types';
import SchedulePage from '../pages/SchedulePage';

export const scheduleRoutes: AppRoute[] = [
	{
		path: '/admin/schedule',
		key: 'schedule',
		title: 'Screen Schedule',
		label: 'Schedule',
		icon: <CalendarOutlined />,
		order: 35,
		module: 'schedule',
		permission: 'delivery.view',
		element: <SchedulePage />,
	},
];

export default scheduleRoutes;
