import { useCallback, useEffect, useMemo, useState } from 'react';
import { message } from 'antd';
import dayjs, { type Dayjs } from 'dayjs';
import { useAppDispatch, useAppSelector } from '@core/store/hooks';
import { extractErrorMessage } from '@core/utils/error';
import { downloadBlob } from '@core/utils/fileDownload';
import { logApi } from '../Action/logApi';
import { fetchTrackingLogs } from '../store/logThunk';
import type { TrackingEventType, TrackingLogFilters } from '../types/log';

interface LogQueryState {
	dateRange: [Dayjs, Dayjs];
	eventType?: TrackingEventType;
	lineItemId?: number;
	screenId?: number;
	creativeId?: number;
	page: number;
	perPage: number;
}

export const useLogData = () => {
	const dispatch = useAppDispatch();
	const log = useAppSelector((s) => s.log);
	const defaultPerPage = useAppSelector((s) => s.metadata.data?.pagination?.default_per_page ?? 20);
	const [query, setQuery] = useState<LogQueryState>(() => ({ dateRange: [dayjs().subtract(6, 'day'), dayjs()], page: 1, perPage: defaultPerPage }));
	const [exporting, setExporting] = useState(false);

	const filters = useMemo<TrackingLogFilters>(
		() => ({
			date_from: query.dateRange[0].format('YYYY-MM-DD'),
			date_to: query.dateRange[1].format('YYYY-MM-DD'),
			...(query.eventType ? { event_type: query.eventType } : {}),
			...(query.lineItemId ? { line_item_id: query.lineItemId } : {}),
			...(query.screenId ? { screen_id: query.screenId } : {}),
			...(query.creativeId ? { creative_id: query.creativeId } : {}),
			page: query.page,
			per_page: query.perPage,
		}),
		[query],
	);

	const reloadLogs = useCallback(() => {
		return dispatch(fetchTrackingLogs(filters));
	}, [dispatch, filters]);

	useEffect(() => {
		const promise = reloadLogs();
		return () => {
			promise.abort();
		};
	}, [reloadLogs]);

	const patchQuery = <K extends keyof LogQueryState>(key: K) => (val: LogQueryState[K]) => {
		setQuery((prev) => ({ ...prev, [key]: val, page: 1 }));
	};

	const handleExportCsv = async () => {
		setExporting(true);
		try {
			const { page: _p, per_page: _pp, ...exportFilters } = filters;
			const blob = await logApi.exportCsv(exportFilters);
			downloadBlob(blob, `dooh-proof-of-play-${filters.date_from}-to-${filters.date_to}.csv`);
		} catch (err: unknown) {
			message.error(extractErrorMessage(err, 'Failed to export Proof-of-Play CSV.'));
		} finally {
			setExporting(false);
		}
	};

	return {
		...log,
		dateRange: query.dateRange,
		eventType: query.eventType,
		lineItemId: query.lineItemId,
		screenId: query.screenId,
		creativeId: query.creativeId,
		exporting,
		reloadLogs,
		handleDateRangeChange: patchQuery('dateRange'),
		handleEventTypeChange: patchQuery('eventType'),
		handleLineItemChange: patchQuery('lineItemId'),
		handleScreenChange: patchQuery('screenId'),
		handleCreativeChange: patchQuery('creativeId'),
		handlePageChange: (page: number, perPage: number) => setQuery((prev) => ({ ...prev, page, perPage })),
		handleExportCsv,
	};
};
