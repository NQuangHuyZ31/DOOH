import React, { useMemo } from 'react';
import { Grid, Table as AntTable, TableProps as AntTableProps } from 'antd';
import { defaultPagination } from '../configs/pagination';
import { useAppSelector } from '../store/hooks';

export interface TableProps<T> extends AntTableProps<T> {
	onPageChange?: (page: number, pageSize: number) => void;
}

export function Table<T extends object>({ columns, dataSource, loading, pagination, rowKey = 'id', onPageChange, scroll, size, ...rest }: TableProps<T>) {
	const metaPagination = useAppSelector((state) => state.metadata.data?.pagination);
	const screens = Grid.useBreakpoint();
	const isCompact = Object.keys(screens).length > 0 && !screens.md;

	const basePagination = useMemo(
		() => ({
			showSizeChanger: defaultPagination.showSizeChanger,
			defaultPageSize: metaPagination?.default_per_page ?? defaultPagination.pageSize,
			pageSizeOptions: metaPagination?.per_page_options ? metaPagination.per_page_options.map(String) : defaultPagination.pageSizeOptions,
		}),
		[metaPagination],
	);

	const customOnChange = typeof pagination === 'object' ? pagination.onChange : undefined;
	const mergedOnChange =
		customOnChange || onPageChange
			? (page: number, pageSize: number) => {
					customOnChange?.(page, pageSize);
					onPageChange?.(page, pageSize);
				}
			: undefined;

	const paginationConfig =
		pagination === false
			? false
			: {
					...basePagination,
					...(typeof pagination === 'object' ? pagination : {}),
					...(mergedOnChange ? { onChange: mergedOnChange } : {}),
				};

	const enhancedColumns = useMemo(
		() =>
			columns?.map((col) => {
				if (col.fixed === undefined && (col.key === 'actions' || col.key === 'action')) {
					return { ...col, fixed: 'right' as const };
				}
				return col;
			}),
		[columns],
	);

	return (
		<AntTable<T> rowKey={rowKey} columns={enhancedColumns} dataSource={dataSource} loading={loading} pagination={paginationConfig} scroll={{ x: 'max-content', ...scroll }} size={size ?? (isCompact ? 'small' : undefined)} {...rest} />
	);
}

export default Table;
