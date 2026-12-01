import { useCallback } from 'react';
import { message } from 'antd';
import { useAppDispatch } from '../store/hooks';
import { extractErrorMessage } from '../utils/error';

type Unwrappable = { unwrap: () => Promise<unknown> };

export interface UseCrudHandlersOptions<TItem extends { id: number }, TPayload> {
	entityName: string;
	editingItem: TItem | null;
	createThunk: (payload: TPayload) => unknown;
	updateThunk: (arg: { id: number; payload: TPayload }) => unknown;
	deleteThunk: (id: number) => unknown;
	onSaved?: () => void;
	onDeleted?: () => void;
	createSuccessMessage?: string;
}

export function useCrudHandlers<TItem extends { id: number }, TPayload>({ entityName, editingItem, createThunk, updateThunk, deleteThunk, onSaved, onDeleted, createSuccessMessage }: UseCrudHandlersOptions<TItem, TPayload>) {
	const dispatch = useAppDispatch();
	const lower = entityName.toLowerCase();

	const run = useCallback(
		async (thunkAction: unknown, successMessage: string, errorFallback: string, onDone?: () => void) => {
			try {
				await (dispatch(thunkAction as never) as unknown as Unwrappable).unwrap();
				message.success(successMessage);
				onDone?.();
			} catch (err: unknown) {
				message.error(extractErrorMessage(err, errorFallback));
			}
		},
		[dispatch],
	);

	const handleSave = useCallback(
		(values: TPayload) =>
			editingItem
				? run(updateThunk({ id: editingItem.id, payload: values }), `${entityName} updated successfully.`, `Failed to update ${lower}.`, onSaved)
				: run(createThunk(values), createSuccessMessage ?? `${entityName} created successfully.`, `Failed to create ${lower}.`, onSaved),
		[editingItem, updateThunk, createThunk, entityName, lower, createSuccessMessage, onSaved, run],
	);

	const handleDelete = useCallback((id: number) => run(deleteThunk(id), `${entityName} deleted successfully.`, `Failed to delete ${lower}.`, onDeleted), [deleteThunk, entityName, lower, onDeleted, run]);

	return { handleSave, handleDelete, run };
}

export default useCrudHandlers;
