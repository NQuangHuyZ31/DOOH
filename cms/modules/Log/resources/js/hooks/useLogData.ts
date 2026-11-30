import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { message } from 'antd';
import dayjs, { type Dayjs } from 'dayjs';
import { useAppDispatch, useAppSelector } from '@core/store/hooks';
import { extractErrorMessage } from '@core/utils/error';
import { downloadBlob } from '@core/utils/fileDownload';
import { fetchCreatives } from '@modules/Creative/resources/js/store/creativeThunk';
import { fetchLineItems } from '@modules/Delivery/resources/js/store/deliveryThunk';
import { fetchScreens } from '@modules/Venue/resources/js/store/venueThunk';
import { logApi } from '../Action/logApi';
import { fetchTrackingLogs } from '../store/logThunk';
import type { TrackingEventType, TrackingLogFilters } from '../types/log';

export const useLogData = () => {
	const dispatch = useAppDispatch();
	const log = useAppSelector((s) => s.log);
	const lineItems = useAppSelector((s) => s.delivery.lineItems || []);
	const screens = useAppSelector((s) => s.venue.screens || []);
	const creatives = useAppSelector((s) => s.creative.creatives || []);

	const [dateRange, setDateRange] = useState<[Dayjs, Dayjs]>([dayjs().subtract(6, 'day'), dayjs()]);
	const [eventType, setEventType] = useState<TrackingEventType | undefined>(undefined);
	const [lineItemId, setLineItemId] = useState<number | undefined>(undefined);
	const [screenId, setScreenId] = useState<number | undefined>(undefined);
	const [creativeId, setCreativeId] = useState<number | undefined>(undefined);
	const [page, setPage] = useState(1);
	const [perPage, setPerPage] = useState(25);
	const [exporting, setExporting] = useState(false);
	const bootstrappedRef = useRef(false);

	// Bootstrap reference dropdown lists once per mount when store slices are empty
	useEffect(() => {
		if (bootstrappedRef.current) return;
		bootstrappedRef.current = true;
		if (lineItems.length === 0) dispatch(fetchLineItems({ per_page: 200 }));
		if (screens.length === 0) dispatch(fetchScreens({ per_page: 200 }));
		if (creatives.length === 0) dispatch(fetchCreatives({ per_page: 200 }));
	}, [dispatch]);

	const filters = useMemo<TrackingLogFilters>(
		() => ({
			date_from: dateRange[0].format('YYYY-MM-DD'),
			date_to: dateRange[1].format('YYYY-MM-DD'),
			...(eventType ? { event_type: eventType } : {}),
			...(lineItemId ? { line_item_id: lineItemId } : {}),
			...(screenId ? { screen_id: screenId } : {}),
			...(creativeId ? { creative_id: creativeId } : {}),
			page,
			per_page: perPage,
		}),
		[dateRange, eventType, lineItemId, screenId, creativeId, page, perPage],
	);

	const reloadLogs = useCallback(() => {
		dispatch(fetchTrackingLogs(filters));
	}, [dispatch, filters]);

	useEffect(() => {
		reloadLogs();
	}, [reloadLogs]);

	const handleDateRangeChange = (range: [Dayjs, Dayjs]) => {
		setDateRange(range);
		setPage(1);
	};

	const handleFilterChange =
		<T>(setter: (val: T) => void) =>
		(val: T) => {
			setter(val);
			setPage(1);
		};

	const handleExportCsv = async () => {
		setExporting(true);
		try {
			const blob = await logApi.exportCsv(filters);
			downloadBlob(blob, `dooh-proof-of-play-${filters.date_from}-to-${filters.date_to}.csv`);
		} catch (err: unknown) {
			message.error(extractErrorMessage(err, 'Failed to export Proof-of-Play CSV.'));
		} finally {
			setExporting(false);
		}
	};

	return {
		...log,
		lineItems,
		screens,
		creatives,
		dateRange,
		eventType,
		lineItemId,
		screenId,
		creativeId,
		exporting,
		reloadLogs,
		handleDateRangeChange,
		handleEventTypeChange: handleFilterChange(setEventType),
		handleLineItemChange: handleFilterChange(setLineItemId),
		handleScreenChange: handleFilterChange(setScreenId),
		handleCreativeChange: handleFilterChange(setCreativeId),
		handlePageChange: (nextPage: number, nextPerPage: number) => {
			setPage(nextPage);
			setPerPage(nextPerPage);
		},
		handleExportCsv,
	};
};
