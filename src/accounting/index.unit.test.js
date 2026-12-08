'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const { runApplication } = require('./index');

async function run(answers) {
  const output = [];
  let next = 0;
  await runApplication(
    async (prompt) => {
      output.push(prompt);
      assert.ok(next < answers.length, `Unexpected prompt: ${prompt}`);
      return answers[next++];
    },
    (message) => output.push(message)
  );
  return { output, remaining: answers.slice(next) };
}

function linesStartingWith(output, prefix) {
  return output.filter((line) => line.startsWith(prefix));
}

test('TC-001: a new application starts with a balance of 1000.00', async () => {
  const { output } = await run(['1', '4']);
  assert.deepEqual(linesStartingWith(output, 'Current balance:'), ['Current balance: 001000.00']);
});

test('TC-002: viewing the balance twice does not change it', async () => {
  const { output } = await run(['1', '1', '4']);
  assert.deepEqual(linesStartingWith(output, 'Current balance:'), [
    'Current balance: 001000.00',
    'Current balance: 001000.00'
  ]);
});

const amountCases = [
  ['TC-003', 'credit a positive amount', '2', '125.50', 'credited', '001125.50'],
  ['TC-004', 'debit less than the balance', '3', '250.75', 'debited', '000749.25'],
  ['TC-005', 'debit the exact balance', '3', '1000.00', 'debited', '000000.00'],
  ['TC-007', 'credit zero', '2', '0.00', 'credited', '001000.00'],
  ['TC-008', 'debit zero', '3', '0.00', 'debited', '001000.00'],
  ['TC-009', 'credit a negative amount as unsigned', '2', '-25.00', 'credited', '001025.00'],
  ['TC-010', 'debit a negative amount as unsigned', '3', '-25.00', 'debited', '000975.00']
];

for (const [id, description, choice, amount, action, balance] of amountCases) {
  test(`${id}: ${description}`, async () => {
    const { output } = await run([choice, amount, '1', '4']);
    assert.ok(output.includes(`Amount ${action}. New balance: ${balance}`));
    assert.deepEqual(linesStartingWith(output, 'Current balance:'), [`Current balance: ${balance}`]);
  });
}

test('TC-006: a debit above the balance is rejected without changing it', async () => {
  const { output } = await run(['3', '1000.01', '1', '4']);
  assert.ok(output.includes('Insufficient funds for this debit.'));
  assert.deepEqual(linesStartingWith(output, 'Amount debited.'), []);
  assert.deepEqual(linesStartingWith(output, 'Current balance:'), ['Current balance: 001000.00']);
});

test('TC-011: invalid numeric choices show errors and leave the balance unchanged', async () => {
  const { output } = await run(['0', '5', '1', '4']);
  assert.equal(linesStartingWith(output, 'Invalid choice').length, 2);
  assert.equal(linesStartingWith(output, 'Enter your choice').length, 4);
  assert.deepEqual(linesStartingWith(output, 'Current balance:'), ['Current balance: 001000.00']);
});

test('TC-012: successive operations use the balance from the previous operation', async () => {
  const { output } = await run(['2', '10.00', '3', '5.00', '1', '4']);
  assert.ok(output.includes('Amount credited. New balance: 001010.00'));
  assert.ok(output.includes('Amount debited. New balance: 001005.00'));
  assert.deepEqual(linesStartingWith(output, 'Current balance:'), ['Current balance: 001005.00']);
});

test('TC-013: a new application run resets the in-memory balance', async () => {
  const first = await run(['2', '10.00', '4']);
  const second = await run(['1', '4']);
  assert.ok(first.output.includes('Amount credited. New balance: 001010.00'));
  assert.deepEqual(linesStartingWith(second.output, 'Current balance:'), ['Current balance: 001000.00']);
});

test('TC-014: the menu offers a single account and no student selection', async () => {
  const { output } = await run(['student123', '1', '4']);
  assert.deepEqual(output.slice(0, 7), [
    '--------------------------------',
    'Account Management System',
    '1. View Balance',
    '2. Credit Account',
    '3. Debit Account',
    '4. Exit',
    '--------------------------------'
  ]);
  assert.ok(output.includes('Invalid choice, please select 1-4.'));
  assert.deepEqual(linesStartingWith(output, 'Current balance:'), ['Current balance: 001000.00']);
});

test('TC-015: exit displays goodbye and stops processing input', async () => {
  const { output, remaining } = await run(['4', '1']);
  assert.equal(output.at(-1), 'Exiting the program. Goodbye!');
  assert.deepEqual(remaining, ['1']);
});
