import type { ComponentType, ReactNode } from 'react';

export interface AppRoute {
  path: string;
  element?: ReactNode;
  component?: ComponentType;
  key?: string;
  title?: string;
  label?: string;
  hideInMenu?: boolean;
  icon?: ReactNode | ComponentType;
  order?: number;
  layout?: 'main' | 'admin' | 'guest' | 'bare' | 'public';
  module?: string;
	action?: string;
	permission?: string | string[];
	roles?: string[];
  parentPath?: string;
  subMenu?: AppRoute[];
  children?: AppRoute[];
}

export type RouteDef = AppRoute;

export function isAdminRoute(route: AppRoute): boolean {
  return route.layout !== 'guest' && route.layout !== 'bare' && route.layout !== 'public';
}

export function isMenuVisibleRoute(route: AppRoute): boolean {
  return isAdminRoute(route) && !route.hideInMenu && Boolean(route.label || route.title);
}
