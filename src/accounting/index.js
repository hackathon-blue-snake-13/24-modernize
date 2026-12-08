'use strict';

const readline = require('node:readline');

const INITIAL_BALANCE = 100000;
const MAX_BALANCE = 99999999;

function parseAmount(input) {
  const match = input.trim().match(/^[+-]?(\d{1,6})(?:\.(\d{1,2}))?$/);
  if (!match) {
    return null;
  }
  return Number(match[1]) * 100 + Number((match[2] || '').padEnd(2, '0'));
}

function formatBalance(cents) {
  const whole = Math.floor(cents / 100).toString().padStart(6, '0');
  const fraction = (cents % 100).toString().padStart(2, '0');
  return `${whole}.${fraction}`;
}

async function runApplication(readLine, write) {
  let balance = INITIAL_BALANCE;

  while (true) {
    write('--------------------------------');
    write('Account Management System');
    write('1. View Balance');
    write('2. Credit Account');
    write('3. Debit Account');
    write('4. Exit');
    write('--------------------------------');

    const choice = await readLine('Enter your choice (1-4): ');
    if (choice === null) return;

    switch (choice.trim()) {
      case '1':
        write(`Current balance: ${formatBalance(balance)}`);
        break;
      case '2':
      case '3': {
        const isCredit = choice.trim() === '2';
        while (true) {
          const value = await readLine(`Enter ${isCredit ? 'credit' : 'debit'} amount: `);
          if (value === null) return;
          const amount = parseAmount(value);
          if (amount === null) {
            write('Invalid amount. Enter up to six digits and two decimal places.');
            continue;
          }
          if (isCredit && balance + amount > MAX_BALANCE) {
            write('Credit exceeds the maximum balance of 999999.99.');
            continue;
          }
          if (!isCredit && amount > balance) {
            write('Insufficient funds for this debit.');
            break;
          }
          balance += isCredit ? amount : -amount;
          write(`Amount ${isCredit ? 'credited' : 'debited'}. New balance: ${formatBalance(balance)}`);
          break;
        }
        break;
      }
      case '4':
        write('Exiting the program. Goodbye!');
        return;
      default:
        write('Invalid choice, please select 1-4.');
    }
  }
}

async function main() {
  const input = readline.createInterface({ input: process.stdin, crlfDelay: Infinity });
  const lines = input[Symbol.asyncIterator]();

  async function readLine(prompt) {
    console.log(prompt);
    const result = await lines.next();
    if (result.done) {
      console.error('Input ended before the application was exited.');
      process.exitCode = 1;
      return null;
    }
    return result.value;
  }

  try {
    await runApplication(readLine, console.log);
  } finally {
    input.close();
  }
}

if (require.main === module) {
  main().catch((error) => {
    console.error('Application error:', error);
    process.exitCode = 1;
  });
}

module.exports = { runApplication };
