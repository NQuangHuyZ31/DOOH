import React from 'react';
import { Alert, Button, Space } from 'antd';
import { DownloadOutlined, ReloadOutlined } from '@ant-design/icons';
import { ListLayout } from '@core/components/ListLayout';
import { Table } from '@core/components/Table';
import { LogFilterBar } from '../components/LogFilterBar';
import { logColumns } from '../configs/logColumns';
import { useLogData } from '../hooks/useLogData';

export const LogPage: React.FC = () => {
	const log = useLogData();

	return (
		<Space direction="vertical" size={16} style={{ width: '100%' }}>
			<ListLayout
				title="Tracking Logs (Proof of Play)"
				description="Raw impression & complete beacons verified from MongoDB tracking_logs"
				filterBar={
					<LogFilterBar
						dateRange={log.dateRange}
						onDateRangeChange={log.handleDateRangeChange}
						eventType={log.eventType}
						onEventTypeChange={log.handleEventTypeChange}
						lineItems={log.lineItems}
						screens={log.screens}
						creatives={log.creatives}
						lineItemId={log.lineItemId}
						screenId={log.screenId}
						creativeId={log.creativeId}
						onLineItemChange={log.handleLineItemChange}
						onScreenChange={log.handleScreenChange}
						onCreativeChange={log.handleCreativeChange}
					/>
				}
				extraActions={
					<>
						<Button icon={<ReloadOutlined />} onClick={log.reloadLogs} loading={log.loading}>
							Refresh
						</Button>
						<Button type="primary" icon={<DownloadOutlined />} onClick={log.handleExportCsv} loading={log.exporting}>
							Export CSV
						</Button>
					</>
				}
			>
				{log.error && <Alert type="error" message={log.error} showIcon style={{ margin: 16 }} />}
				<Table
					rowKey="id"
					columns={logColumns}
					dataSource={log.items}
					loading={log.loading}
					pagination={{
						current: log.pagination.current_page,
						pageSize: log.pagination.per_page,
						total: log.pagination.total,
						showSizeChanger: true,
						showTotal: (total) => `${total.toLocaleString()} beacons`,
						onChange: log.handlePageChange,
					}}
				/>
			</ListLayout>
		</Space>
	);
};

export default LogPage;
