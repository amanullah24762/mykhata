import test from 'node:test';
import assert from 'node:assert/strict';

const begin = (state, transactionId, id) => state.transactionId === transactionId && state.operationId ? state : { transactionId, operationId: id };
const complete = () => ({ transactionId: null, operationId: null });

test('new edit gets an operation id and retry reuses it', () => {
  const first = begin({ transactionId: null, operationId: null }, 'income-1', 'op-1');
  const retry = begin(first, 'income-1', 'op-2');
  assert.equal(first.operationId, 'op-1');
  assert.equal(retry.operationId, 'op-1');
});

test('successful edit clears the pending operation', () => {
  assert.deepEqual(complete(), { transactionId: null, operationId: null });
});

test('a different transaction receives a fresh operation id', () => {
  const first = begin({ transactionId: 'income-1', operationId: 'op-1' }, 'income-2', 'op-2');
  assert.equal(first.operationId, 'op-2');
});
