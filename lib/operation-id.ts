export type OperationIdState = { transactionId: string | null; operationId: string | null };

export function beginOperation(state: OperationIdState, transactionId: string | null, createId = crypto.randomUUID()): OperationIdState {
  if (state.transactionId === transactionId && state.operationId) return state;
  return { transactionId, operationId: createId };
}

export function completeOperation(state: OperationIdState): OperationIdState {
  return { transactionId: null, operationId: null };
}
