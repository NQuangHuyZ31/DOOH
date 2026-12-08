import React, { useMemo } from 'react';
import { Table } from '@core/components/Table';
import { getVenueColumns } from '../configs/venueColumns';
import type { VenueItem } from '../types/venue';

interface VenueTableProps {
	data: VenueItem[];
	loading?: boolean;
	pagination: {
		current: number;
		pageSize: number;
		total: number;
		onChange: (page: number, pageSize: number) => void;
	};
	canEdit?: boolean;
	canDelete?: boolean;
	onEdit: (item: VenueItem) => void;
	onDelete: (id: number) => void;
}

export const VenueTable: React.FC<VenueTableProps> = ({ data, loading, pagination, canEdit = false, canDelete = false, onEdit, onDelete }) => {
	const columns = useMemo(() => getVenueColumns({ canEdit, canDelete, onEdit, onDelete }), [canEdit, canDelete, onEdit, onDelete]);

	return <Table rowKey="id" columns={columns} dataSource={data} loading={loading} pagination={pagination} />;
};

export default VenueTable;
