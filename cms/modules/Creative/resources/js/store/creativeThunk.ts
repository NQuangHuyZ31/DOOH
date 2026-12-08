import { createAsyncThunk } from '@reduxjs/toolkit';
import { extractErrorMessage } from '@core/utils/error';
import { creativeApi } from '../Action/creativeApi';
import type { CreativeQueryParams, CreativeFormData, CreativeReviewPayload } from '../types/creative';

export const fetchCreatives = createAsyncThunk(
	'creative/fetchCreatives',
	async (params: CreativeQueryParams | undefined, { rejectWithValue }) => {
		try {
			const res = await creativeApi.getCreatives(params);
			return res.data;
		} catch (err: unknown) {
			return rejectWithValue(extractErrorMessage(err, 'Failed to fetch creatives.'));
		}
	},
);

export const createCreative = createAsyncThunk(
	'creative/createCreative',
	async (payload: CreativeFormData, { rejectWithValue }) => {
		try {
			const res = await creativeApi.createCreative(payload);
			return res.data?.data;
		} catch (err: unknown) {
			return rejectWithValue(extractErrorMessage(err, 'Failed to create creative.'));
		}
	},
);

export const updateCreative = createAsyncThunk(
	'creative/updateCreative',
	async ({ id, payload }: { id: number; payload: Partial<CreativeFormData> }, { rejectWithValue }) => {
		try {
			const res = await creativeApi.updateCreative(id, payload);
			return res.data?.data;
		} catch (err: unknown) {
			return rejectWithValue(extractErrorMessage(err, 'Failed to update creative.'));
		}
	},
);

export const deleteCreative = createAsyncThunk(
	'creative/deleteCreative',
	async (id: number, { rejectWithValue }) => {
		try {
			await creativeApi.deleteCreative(id);
			return id;
		} catch (err: unknown) {
			return rejectWithValue(extractErrorMessage(err, 'Failed to delete creative.'));
		}
	},
);

export const reviewCreative = createAsyncThunk(
	'creative/reviewCreative',
	async ({ id, payload }: { id: number; payload: CreativeReviewPayload }, { rejectWithValue }) => {
		try {
			const res = await creativeApi.reviewCreative(id, payload);
			return res.data?.data;
		} catch (err: unknown) {
			return rejectWithValue(extractErrorMessage(err, 'Failed to review creative.'));
		}
	},
);

export const createBatchCreatives = createAsyncThunk(
	'creative/createBatchCreatives',
	async (items: CreativeFormData[], { rejectWithValue }) => {
		try {
			const res = await creativeApi.createBatch(items);
			return res.data?.data;
		} catch (err: unknown) {
			return rejectWithValue(extractErrorMessage(err, 'Failed to create batch creatives.'));
		}
	},
);

export const batchReviewCreatives = createAsyncThunk(
	'creative/batchReviewCreatives',
	async ({ ids, payload }: { ids: number[]; payload: CreativeReviewPayload }, { rejectWithValue }) => {
		try {
			const res = await creativeApi.batchReview(ids, payload);
			return res.data?.data;
		} catch (err: unknown) {
			return rejectWithValue(extractErrorMessage(err, 'Failed to batch review creatives.'));
		}
	},
);

export const parseVastCreative = createAsyncThunk(
	'creative/parseVast',
	async (payload: { url?: string; xml?: string }, { rejectWithValue }) => {
		try {
			const res = await creativeApi.parseVast(payload);
			return res.data?.data;
		} catch (err: unknown) {
			return rejectWithValue(extractErrorMessage(err, 'Failed to inspect VAST XML.'));
		}
	},
);
