import axios from 'axios';
import http from './api';
import type { ApiResponse } from '../types/api';

export interface UploadResponseData {
	url: string;
	path: string;
	original_name: string;
	file_size: number;
	mime_type: string;
	extension: string;
}

interface PresignResponseData {
	mode: 's3' | 'local';
	upload_url?: string;
	headers?: Record<string, string>;
	path?: string;
	url?: string;
}

export const uploadApi = {
	async uploadFile(file: File, folder: string = 'general', onProgress?: (percent: number) => void) {
		const contentType = file.type || 'application/octet-stream';
		const presignRes = await http.post<ApiResponse<PresignResponseData>>('/core/upload/presign', {
			filename: file.name,
			content_type: contentType,
			folder,
			file_size: file.size,
		});

		const presign = presignRes.data?.data;
		if (presign?.mode === 's3' && presign.upload_url && presign.url && presign.path) {
			await axios.put(presign.upload_url, file, {
				headers: { ...presign.headers, 'Content-Type': contentType },
				timeout: 300000,
				onUploadProgress: (e) => {
					if (onProgress && e.total) onProgress(Math.round((e.loaded * 100) / e.total));
				},
			});

			const ext = file.name.includes('.') ? file.name.split('.').pop()?.toLowerCase() || 'bin' : 'bin';
			return {
				data: {
					status: 'success',
					message: 'File uploaded to S3.',
					data: { url: presign.url, path: presign.path, original_name: file.name, file_size: file.size, mime_type: contentType, extension: ext },
				},
			};
		}

		const formData = new FormData();
		formData.append('file', file);
		formData.append('folder', folder);

		return http.post<ApiResponse<UploadResponseData>>('/core/upload', formData, {
			headers: { 'Content-Type': 'multipart/form-data' },
			timeout: 120000,
			onUploadProgress: (e) => {
				if (onProgress && e.total) onProgress(Math.round((e.loaded * 100) / e.total));
			},
		});
	},
};

export default uploadApi;
