import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { message } from 'antd';
import dayjs, { type Dayjs } from 'dayjs';
import { useDebounce } from '@core/hooks/useDebounce';
import { useAppDispatch, useAppSelector } from '@core/store/hooks';
import { extractErrorMessage } from '@core/utils/error';
import { downloadBlob } from '@core/utils/fileDownload';
import { hasPermission } from '@core/utils/permission';
import { fetchCampaigns } from '@modules/Delivery/resources/js/store/deliveryThunk';
import { reportApi } from '../Action/reportApi';
import { setReportGroupBy } from '../store/reportSlice';
import { fetchReportBreakdown, fetchReportOverview } from '../store/reportThunk';
import type { ReportBreakdownRow, ReportExportMode, ReportFilters, ReportGroupBy } from '../types/report';

export const useReportData = () => {
	const dispatch = useAppDispatch();
	const report = useAppSelector((s) => s.report);
	const user = useAppSelector((s) => s.auth.user);
	const campaigns = useAppSelector((s) => s.delivery.campaigns || []);

	const [dateRange, setDateRange] = useState<[Dayjs, Dayjs]>([dayjs().subtract(6, 'day'), dayjs()]);
	const [campaignId, setCampaignId] = useState<number | undefined>(undefined);
	const [tableSearch, setTableSearch] = useState('');
	const [exporting, setExporting] = useState(false);
	const bootstrappedRef = useRef(false);

	const debouncedSearch = useDebounce(tableSearch.trim(), 350);
	const canExport = hasPermission(user, 'report.export');

	// Bootstrap Campaign dropdown once per mount when delivery store is empty
	useEffect(() => {
		if (bootstrappedRef.current) return;
		bootstrappedRef.current = true;
		if (campaigns.length === 0) dispatch(fetchCampaigns({ per_page: 200 }));
	}, [dispatch]);

	// Only bind group_by into overviewFilters when a search keyword is active (avoids redundant overview fetches on tab switches)
	const activeSearchGroup = debouncedSearch ? report.groupBy : undefined;
	const overviewFilters = useMemo<ReportFilters>(
		() => ({
			date_from: dateRange[0].format('YYYY-MM-DD'),
			date_to: dateRange[1].format('YYYY-MM-DD'),
			...(campaignId ? { campaign_id: campaignId } : {}),
			...(debouncedSearch ? { search: debouncedSearch, group_by: activeSearchGroup } : {}),
		}),
		[dateRange, campaignId, debouncedSearch, activeSearchGroup],
	);

	useEffect(() => {
		dispatch(fetchReportOverview(overviewFilters));
	}, [dispatch, overviewFilters]);

	useEffect(() => {
		dispatch(fetchReportBreakdown({ ...overviewFilters, group_by: report.groupBy }));
	}, [dispatch, overviewFilters, report.groupBy]);

	const reloadReport = useCallback(() => {
		dispatch(fetchReportOverview(overviewFilters));
		dispatch(fetchReportBreakdown({ ...overviewFilters, group_by: report.groupBy }));
	}, [dispatch, overviewFilters, report.groupBy]);

	const handleGroupChange = (nextGroup: ReportGroupBy) => {
		setTableSearch('');
		dispatch(setReportGroupBy(nextGroup));
	};

	const handleRowDrillDown = (record: ReportBreakdownRow) => {
		if (report.groupBy === 'campaign') {
			setCampaignId(record.id);
			setTableSearch('');
			dispatch(setReportGroupBy('line_item'));
		}
	};

	const handleExportCsv = async (exportMode: ReportExportMode = 'summary') => {
		setExporting(true);
		try {
			const filters: ReportFilters = { ...overviewFilters, group_by: report.groupBy, export_mode: exportMode };
			const blob = await reportApi.exportCsv(filters);
			const filename = exportMode === 'daily_detail' ? `dooh-report-daily-detail-${filters.date_from}-to-${filters.date_to}.csv` : `dooh-report-${report.groupBy}-${filters.date_from}-to-${filters.date_to}.csv`;
			downloadBlob(blob, filename);
		} catch (err: unknown) {
			message.error(extractErrorMessage(err, 'Failed to export CSV report.'));
		} finally {
			setExporting(false);
		}
	};

	return {
		...report,
		campaigns,
		dateRange,
		setDateRange,
		campaignId,
		setCampaignId,
		tableSearch,
		setTableSearch,
		canExport,
		exporting,
		reloadReport,
		handleGroupChange,
		handleRowDrillDown,
		handleExportCsv,
	};
};
