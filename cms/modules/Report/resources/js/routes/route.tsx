import React from 'react';
import { BarChartOutlined } from '@ant-design/icons';
import type { AppRoute } from '@core/routes/types';
import ReportPage from '../pages/ReportPage';

export const reportRoutes: AppRoute[] = [
	{
		path: '/admin/report',
		key: 'report',
		title: 'Delivery & Impression Reports',
		label: 'Reports',
		icon: <BarChartOutlined />,
		order: 40,
		module: 'report',
		permission: 'report.view',
		element: <ReportPage />,
	},
];

export default reportRoutes;
