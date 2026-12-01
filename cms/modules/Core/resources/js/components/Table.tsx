import React, { useMemo } from 'react';
import { Table as AntTable, TableProps as AntTableProps } from 'antd';
import { defaultPagination } from '../configs/pagination';
import { useAppSelector } from '../store/hooks';

export interface TableProps<T> extends AntTableProps<T> {
	onPageChange?: (page: number, pageSize: number) => void;
}

export function Table<T extends object>({ columns, dataSource, loading, pagination, rowKey = 'id', onPageChange, ...rest }: TableProps<T>) {
	const metaPagination = useAppSelector((state) => state.metadata.data?.pagination);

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

	return <AntTable<T> rowKey={rowKey} columns={columns} dataSource={dataSource} loading={loading} pagination={paginationConfig} {...rest} />;
}

export default Table;
