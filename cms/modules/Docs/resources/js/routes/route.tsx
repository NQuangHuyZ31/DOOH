import React from 'react';
import type { AppRoute } from '@core/routes/types';
import { DocsPortalPage } from '../pages/DocsPortalPage';

export const docsRoutes: AppRoute[] = [
	{
		path: '/docs',
		key: 'docs-home',
		title: 'DOOH CMS Documentation',
		layout: 'public',
		hideInMenu: true,
		module: 'docs',
		element: <DocsPortalPage />,
	},
	{
		path: '/docs/:slug',
		key: 'docs-article',
		title: 'DOOH CMS Documentation',
		layout: 'public',
		hideInMenu: true,
		module: 'docs',
		element: <DocsPortalPage />,
	},
];

export default docsRoutes;
