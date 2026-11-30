import { useCallback, useEffect, useState } from 'react';
import { message } from 'antd';
import dayjs, { type Dayjs } from 'dayjs';
import { useAppDispatch, useAppSelector } from '@core/store/hooks';
import { extractErrorMessage } from '@core/utils/error';
import { hasPermission } from '@core/utils/permission';
import { fetchCampaigns, fetchLineItems } from '@modules/Delivery/resources/js/store/deliveryThunk';
import { fetchScreens, fetchVenues } from '@modules/Venue/resources/js/store/venueThunk';
import { reportApi } from '../Action/reportApi';
import { setReportGroupBy } from '../store/reportSlice';
import { fetchReportBreakdown, fetchReportOverview } from '../store/reportThunk';
import type { ReportBreakdownRow, ReportExportMode, ReportFilters, ReportGroupBy } from '../types/report';

export const useReportData = () => {
	const dispatch = useAppDispatch();
	const report = useAppSelector((s) => s.report);
	const user = useAppSelector((s) => s.auth.user);
	const campaigns = useAppSelector((s) => s.delivery.campaigns || []);
	const lineItems = useAppSelector((s) => s.delivery.lineItems || []);
	const venues = useAppSelector((s) => s.venue.venues || []);
	const screens = useAppSelector((s) => s.venue.screens || []);

	const [dateRange, setDateRange] = useState<[Dayjs, Dayjs]>([dayjs().subtract(6, 'day'), dayjs()]);
	const [campaignId, setCampaignId] = useState<number | undefined>(undefined);
	const [lineItemId, setLineItemId] = useState<number | undefined>(undefined);
	const [venueId, setVenueId] = useState<number | undefined>(undefined);
	const [screenId, setScreenId] = useState<number | undefined>(undefined);
	const [exporting, setExporting] = useState(false);

	const canExport = hasPermission(user, 'report.export');

	useEffect(() => {
		if (campaigns.length === 0) dispatch(fetchCampaigns({ per_page: 200 }));
		if (lineItems.length === 0) dispatch(fetchLineItems({ per_page: 200 }));
		if (venues.length === 0) dispatch(fetchVenues({ per_page: 200 }));
		if (screens.length === 0) dispatch(fetchScreens({ per_page: 200 }));
	}, [dispatch, campaigns.length, lineItems.length, venues.length, screens.length]);

	const buildFilters = useCallback(
		(groupBy: ReportGroupBy = report.groupBy, exportMode?: ReportExportMode): ReportFilters => ({
			date_from: dateRange[0].format('YYYY-MM-DD'),
			date_to: dateRange[1].format('YYYY-MM-DD'),
			...(campaignId ? { campaign_id: campaignId } : {}),
			...(lineItemId ? { line_item_id: lineItemId } : {}),
			...(venueId ? { venue_id: venueId } : {}),
			...(screenId ? { screen_id: screenId } : {}),
			group_by: groupBy,
			...(exportMode ? { export_mode: exportMode } : {}),
		}),
		[dateRange, campaignId, lineItemId, venueId, screenId, report.groupBy],
	);

	const reloadReport = useCallback(() => {
		const filters = buildFilters(report.groupBy);
		dispatch(fetchReportOverview(filters));
		dispatch(fetchReportBreakdown(filters));
	}, [dispatch, buildFilters, report.groupBy]);

	useEffect(() => {
		reloadReport();
	}, [reloadReport]);

	const handleCampaignChange = (val?: number) => {
		setCampaignId(val);
		setLineItemId(undefined);
	};

	const handleVenueChange = (val?: number) => {
		setVenueId(val);
		setScreenId(undefined);
	};

	const handleGroupChange = (nextGroup: ReportGroupBy) => {
		dispatch(setReportGroupBy(nextGroup));
	};

	const handleRowDrillDown = (record: ReportBreakdownRow) => {
		if (report.groupBy === 'campaign') {
			setCampaignId(record.id);
			setLineItemId(undefined);
			dispatch(setReportGroupBy('line_item'));
		} else if (report.groupBy === 'venue') {
			setVenueId(record.id);
			setScreenId(undefined);
			dispatch(setReportGroupBy('screen'));
		}
	};

	const handleExportCsv = async (exportMode: ReportExportMode = 'summary') => {
		setExporting(true);
		try {
			const filters = buildFilters(report.groupBy, exportMode);
			const blob = await reportApi.exportCsv(filters);
			const url = window.URL.createObjectURL(blob);
			const a = document.createElement('a');
			a.href = url;
			a.download = exportMode === 'daily_detail' ? `dooh-report-daily-detail-${filters.date_from}-to-${filters.date_to}.csv` : `dooh-report-${report.groupBy}-${filters.date_from}-to-${filters.date_to}.csv`;
			a.click();
			window.URL.revokeObjectURL(url);
		} catch (err: unknown) {
			message.error(extractErrorMessage(err, 'Failed to export CSV report.'));
		} finally {
			setExporting(false);
		}
	};

	return {
		...report,
		campaigns,
		lineItems: campaignId ? lineItems.filter((li) => li.campaign_id === campaignId) : lineItems,
		venues,
		screens: venueId ? screens.filter((sc) => sc.venue_id === venueId) : screens,
		dateRange,
		setDateRange,
		campaignId,
		lineItemId,
		setLineItemId,
		venueId,
		screenId,
		setScreenId,
		canExport,
		exporting,
		reloadReport,
		handleCampaignChange,
		handleVenueChange,
		handleGroupChange,
		handleRowDrillDown,
		handleExportCsv,
	};
};
