import { useCallback, useEffect, useMemo, useState } from 'react';
import { message } from 'antd';
import dayjs, { type Dayjs } from 'dayjs';
import { useDebounce } from '@core/hooks/useDebounce';
import { useAppDispatch, useAppSelector } from '@core/store/hooks';
import { extractErrorMessage } from '@core/utils/error';
import { downloadBlob } from '@core/utils/fileDownload';
import { hasPermission } from '@core/utils/permission';
import type { RemoteOption } from '@core/components/RemoteSearchSelect';
import { reportApi } from '../Action/reportApi';
import { setReportGroupBy } from '../store/reportSlice';
import { fetchReportBreakdown, fetchReportOverview } from '../store/reportThunk';
import type { ReportBreakdownRow, ReportExportMode, ReportFilters, ReportGroupBy } from '../types/report';

export const useReportData = () => {
	const dispatch = useAppDispatch();
	const report = useAppSelector((s) => s.report);
	const user = useAppSelector((s) => s.auth.user);

	const [dateRange, setDateRange] = useState<[Dayjs, Dayjs]>([dayjs().subtract(6, 'day'), dayjs()]);
	const [campaignId, setCampaignId] = useState<number | undefined>(undefined);
	const [campaignOption, setCampaignOption] = useState<RemoteOption | null>(null);
	const [tableSearch, setTableSearch] = useState('');
	const [exporting, setExporting] = useState(false);

	const debouncedSearch = useDebounce(tableSearch.trim(), 350);
	const canExport = hasPermission(user, 'report.export');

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
		const promise = dispatch(fetchReportOverview(overviewFilters));
		return () => promise.abort();
	}, [dispatch, overviewFilters]);

	useEffect(() => {
		const promise = dispatch(fetchReportBreakdown({ ...overviewFilters, group_by: report.groupBy }));
		return () => promise.abort();
	}, [dispatch, overviewFilters, report.groupBy]);

	const reloadReport = useCallback(() => {
		dispatch(fetchReportOverview(overviewFilters));
		dispatch(fetchReportBreakdown({ ...overviewFilters, group_by: report.groupBy }));
	}, [dispatch, overviewFilters, report.groupBy]);

	const handleGroupChange = (nextGroup: ReportGroupBy) => {
		setTableSearch('');
		dispatch(setReportGroupBy(nextGroup));
	};

	const handleCampaignChange = (nextId?: number) => {
		setCampaignId(nextId);
		if (!nextId) setCampaignOption(null);
	};

	const handleRowDrillDown = (record: ReportBreakdownRow) => {
		if (report.groupBy === 'campaign') {
			setCampaignId(record.id);
			setCampaignOption({ value: record.id, label: `${record.code} — ${record.name}` });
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
		dateRange,
		setDateRange,
		campaignId,
		campaignOption,
		setCampaignId: handleCampaignChange,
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
