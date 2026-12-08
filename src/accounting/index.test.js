'use strict';

const { spawnSync } = require('node:child_process');
const path = require('node:path');
const test = require('node:test');
const assert = require('node:assert/strict');

const app = path.join(__dirname, 'index.js');

function run(input) {
  return spawnSync(process.execPath, [app], { input, encoding: 'utf8', timeout: 5000 });
}

test('views and updates a single balance across operations', () => {
  const result = run('1\n2\n125.50\n3\n250.75\n1\n4\n');
  assert.equal(result.status, 0, result.stderr);
  assert.match(result.stdout, /Current balance: 001000\.00/);
  assert.match(result.stdout, /Amount credited\. New balance: 001125\.50/);
  assert.match(result.stdout, /Amount debited\. New balance: 000874\.75/);
  assert.match(result.stdout, /Current balance: 000874\.75/);
  assert.match(result.stdout, /Exiting the program\. Goodbye!/);
});

test('accepts an exact debit and rejects an overdraft without changing balance', () => {
  const result = run('3\n1000.01\n1\n3\n1000.00\n1\n4\n');
  assert.equal(result.status, 0, result.stderr);
  assert.match(result.stdout, /Insufficient funds for this debit\.[\s\S]*Current balance: 001000\.00/);
  assert.match(result.stdout, /Amount debited\. New balance: 000000\.00[\s\S]*Current balance: 000000\.00/);
});

test('accepts zero and treats signed amounts as unsigned like the legacy runtime', () => {
  const result = run('2\n0\n3\n0\n2\n-25.00\n3\n-25.00\n1\n4\n');
  assert.equal(result.status, 0, result.stderr);
  assert.match(result.stdout, /Amount credited\. New balance: 001000\.00/);
  assert.match(result.stdout, /Amount debited\. New balance: 001000\.00/);
  assert.match(result.stdout, /Amount credited\. New balance: 001025\.00/);
  assert.match(result.stdout, /Current balance: 001000\.00/);
});

test('rejects invalid input and overflow without losing the balance', () => {
  const result = run('5\n2\nabc\n1.234\n999999.99\n0.01\n1\n4\n');
  assert.equal(result.status, 0, result.stderr);
  assert.match(result.stdout, /Invalid choice, please select 1-4\./);
  assert.equal((result.stdout.match(/Invalid amount\./g) || []).length, 2);
  assert.match(result.stdout, /Credit exceeds the maximum balance of 999999\.99\./);
  assert.match(result.stdout, /Current balance: 001000\.01/);
});

test('starts a new process with the initial balance and reports unexpected EOF', () => {
  assert.match(run('2\n10\n4\n').stdout, /New balance: 001010\.00/);
  const fresh = run('1\n4\n');
  assert.equal(fresh.status, 0, fresh.stderr);
  assert.match(fresh.stdout, /Current balance: 001000\.00/);
  const eof = run('2\n');
  assert.equal(eof.status, 1);
  assert.match(eof.stderr, /Input ended before the application was exited\./);
});
