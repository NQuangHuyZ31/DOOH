import { createAsyncThunk } from '@reduxjs/toolkit';
import type { PaginatedResponse } from '@core/types/api';
import { extractErrorMessage } from '@core/utils/error';
import { roleApi } from '../Action/roleApi';
import type { RoleFilterParams, RoleFormData, RoleItem } from '../types/role';

export const fetchAllRoles = createAsyncThunk<RoleItem[], void, { rejectValue: string }>('role/fetchAllRoles', async (_, { rejectWithValue }) => {
	try {
		const response = await roleApi.getRoles();
		const data = response.data;
		return data && 'data' in data && Array.isArray(data.data) ? data.data : [];
	} catch (err: unknown) {
		return rejectWithValue(extractErrorMessage(err, 'Failed to load roles.'));
	}
});

export const fetchRolesPaginated = createAsyncThunk<PaginatedResponse<RoleItem>, (RoleFilterParams & { page?: number; per_page?: number }) | undefined, { rejectValue: string }>(
	'role/fetchRolesPaginated',
	async (params, { rejectWithValue }) => {
		try {
			const response = await roleApi.getRoles({
				paginate: true,
				per_page: params?.per_page || 15,
				page: params?.page || 1,
				search: params?.search,
			});
			return response.data as PaginatedResponse<RoleItem>;
		} catch (err: unknown) {
			return rejectWithValue(extractErrorMessage(err, 'Failed to load roles.'));
		}
	},
);

export const createRole = createAsyncThunk<RoleItem, RoleFormData, { rejectValue: string }>('role/createRole', async (payload, { rejectWithValue }) => {
	try {
		const response = await roleApi.createRole(payload);
		return response.data.data;
	} catch (err: unknown) {
		return rejectWithValue(extractErrorMessage(err, 'Failed to create role.'));
	}
});

export const updateRole = createAsyncThunk<RoleItem, { id: number; payload: Partial<RoleFormData> }, { rejectValue: string }>('role/updateRole', async ({ id, payload }, { rejectWithValue }) => {
	try {
		const response = await roleApi.updateRole(id, payload);
		return response.data.data;
	} catch (err: unknown) {
		return rejectWithValue(extractErrorMessage(err, 'Failed to update role.'));
	}
});

export const deleteRole = createAsyncThunk<number, number, { rejectValue: string }>('role/deleteRole', async (id, { rejectWithValue }) => {
	try {
		await roleApi.deleteRole(id);
		return id;
	} catch (err: unknown) {
		return rejectWithValue(extractErrorMessage(err, 'Failed to delete role.'));
	}
});
