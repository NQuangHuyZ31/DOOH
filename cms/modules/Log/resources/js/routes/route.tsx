import React from 'react';
import { FileSearchOutlined } from '@ant-design/icons';
import type { AppRoute } from '@core/routes/types';
import LogPage from '../pages/LogPage';

export const logRoutes: AppRoute[] = [
	{
		path: '/admin/log',
		key: 'log',
		title: 'Tracking Logs (Proof of Play)',
		label: 'Tracking Logs',
		icon: <FileSearchOutlined />,
		order: 45,
		module: 'log',
		permission: 'log.view',
		element: <LogPage />,
	},
];

export default logRoutes;
