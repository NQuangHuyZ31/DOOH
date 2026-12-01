import React, { useCallback, useMemo } from 'react';
import { Form } from 'antd';
import { RemoteSearchSelect } from '@core/components/RemoteSearchSelect';
import type { VendorItem } from '@modules/Vendor/resources/js/types/vendor';
import type { RoleItem } from '../types/role';

interface UserVendorFieldProps {
	roles: RoleItem[];
	initialVendor?: { id: number; name: string; code: string } | null;
}

export const UserVendorField: React.FC<UserVendorFieldProps> = ({ roles, initialVendor }) => {
	const roleId = Form.useWatch('role_id');
	const selectedRole = roles.find((r) => r.id === roleId);
	const isMediaOwner = selectedRole?.name === 'media_owner';

	const extraParams = useMemo(() => ({ unlinked: 1 }), []);
	const mapVendor = useCallback((v: VendorItem) => ({ label: `${v.name} (${v.code})`, value: v.id }), []);
	const initialOption = initialVendor ? { value: initialVendor.id, label: `${initialVendor.name} (${initialVendor.code})` } : null;

	if (!isMediaOwner) {
		return null;
	}

	return (
		<Form.Item name="vendor_id" label="Linked Media Owner / Vendor" tooltip="Associate this user with an existing unlinked Vendor">
			<RemoteSearchSelect<VendorItem> placeholder="Search and select unlinked Vendor" allowClear endpoint="/vendor" extraParams={extraParams} mapOption={mapVendor} initialOption={initialOption} />
		</Form.Item>
	);
};

export default UserVendorField;
