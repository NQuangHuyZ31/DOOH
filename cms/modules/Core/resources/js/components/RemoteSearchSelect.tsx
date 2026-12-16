import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Select, Spin, type SelectProps } from 'antd';
import { http } from '@core/Action/api';
import { useDebouncedCallback } from '@core/hooks/useDebounce';
import type { PaginatedResponse } from '@core/types/api';

export interface RemoteOption {
	value: number | string;
	label: string;
}

export interface RemoteSearchSelectProps<T> extends Omit<SelectProps<number | string | (number | string)[]>, 'options' | 'onSearch' | 'filterOption'> {
	endpoint: string;
	mapOption: (item: T) => RemoteOption;
	filterItem?: (item: T) => boolean;
	extraParams?: Record<string, unknown>;
	pageSize?: number;
	initialOption?: RemoteOption | null;
	initialOptions?: RemoteOption[];
	onItemsLoaded?: (items: T[]) => void;
}

export function RemoteSearchSelect<T>({ endpoint, mapOption, filterItem, extraParams, pageSize = 20, initialOption = null, initialOptions = [], onItemsLoaded, ...rest }: RemoteSearchSelectProps<T>) {
	const [options, setOptions] = useState<RemoteOption[]>([]);
	const [loading, setLoading] = useState(false);
	const [hasLoaded, setHasLoaded] = useState(false);
	const pageRef = useRef(1);
	const lastPageRef = useRef(1);
	const keywordRef = useRef('');
	const isOpenRef = useRef(false);
	const requestIdRef = useRef(0);
	const paramsKey = useMemo(() => JSON.stringify(extraParams ?? {}), [extraParams]);

	useEffect(() => {
		setOptions([]);
		setHasLoaded(false);
		pageRef.current = 1;
		lastPageRef.current = 1;
		keywordRef.current = '';
	}, [endpoint, paramsKey]);

	const loadPage = useCallback(
		async (page: number, keyword: string, append: boolean) => {
			const reqId = ++requestIdRef.current;
			setLoading(true);
			try {
				const params = { ...extraParams, ...(keyword ? { search: keyword } : {}), page, per_page: pageSize };
				const res = await http.get<PaginatedResponse<T>>(endpoint, { params });
				if (reqId !== requestIdRef.current) return;

				const rawItems = res.data?.data || [];
				onItemsLoaded?.(rawItems);
				const mapped = (filterItem ? rawItems.filter(filterItem) : rawItems).map(mapOption);
				pageRef.current = res.data?.pagination?.current_page ?? page;
				lastPageRef.current = res.data?.pagination?.last_page ?? 1;
				setHasLoaded(true);

				setOptions((prev) => {
					if (!append) return mapped;
					const seen = new Set(prev.map((o) => o.value));
					return [...prev, ...mapped.filter((o) => !seen.has(o.value))];
				});
			} catch {
				// Ignore transient search errors to keep select responsive
			} finally {
				if (reqId === requestIdRef.current) setLoading(false);
			}
		},
		[endpoint, mapOption, filterItem, extraParams, pageSize, onItemsLoaded],
	);

	const debouncedSearch = useDebouncedCallback((raw: string) => {
		if (!isOpenRef.current) return;
		const keyword = raw.trim();
		if (keyword === keywordRef.current && hasLoaded) return;
		keywordRef.current = keyword;
		void loadPage(1, keyword, false);
	}, 350);

	const handleDropdownOpen = (open: boolean) => {
		isOpenRef.current = open;
		if (open && (!hasLoaded || keywordRef.current !== '') && !loading) {
			keywordRef.current = '';
			void loadPage(1, '', false);
		}
	};

	const handlePopupScroll: React.UIEventHandler<HTMLDivElement> = (e) => {
		const el = e.currentTarget;
		if (loading || pageRef.current >= lastPageRef.current) return;
		if (el.scrollTop + el.clientHeight >= el.scrollHeight - 24) {
			void loadPage(pageRef.current + 1, keywordRef.current, true);
		}
	};

	const mergedOptions = useMemo(() => {
		const seeds = [...(initialOption ? [initialOption] : []), ...initialOptions];
		if (seeds.length === 0) return options;
		const seen = new Set(options.map((o) => o.value));
		const missing = seeds.filter((s) => !seen.has(s.value));
		return [...missing, ...options];
	}, [options, initialOption, initialOptions]);

	return (
		<Select
			showSearch
			filterOption={false}
			onSearch={debouncedSearch}
			onOpenChange={handleDropdownOpen}
			onPopupScroll={handlePopupScroll}
			loading={loading}
			notFoundContent={loading ? <Spin size="small" /> : undefined}
			options={mergedOptions}
			{...rest}
		/>
	);
}

export default RemoteSearchSelect;
