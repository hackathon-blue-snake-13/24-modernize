# COBOL Student Account System

This directory documents the legacy COBOL accounting application in
`src/cobol/`. The exercise places it in the context of Mergington High
School's student accounts, but the current implementation manages one
generic balance; it does not identify individual students or separate fees,
cafeteria purchases, or school-supply purchases.

## COBOL programs

### `main.cob` — menu and application flow

Displays the account-management menu, reads the user's choice, and dispatches
the requested action to `Operations`:

- `1` views the balance (`TOTAL `).
- `2` credits the account.
- `3` debits the account.
- `4` exits the program.

Other choices display an invalid-choice message and return to the menu.

### `operations.cob` — account operations

Implements the actions selected in the menu:

- **View balance:** asks `DataProgram` to read the stored balance and displays
  it.
- **Credit:** reads an amount, adds it to the stored balance, saves the result,
  and displays the new balance.
- **Debit:** reads an amount and compares it with the stored balance. If
  sufficient funds are available, it subtracts and saves the amount; otherwise
  it displays an insufficient-funds message and leaves the balance unchanged.

### `data.cob` — balance storage

Handles `READ` and `WRITE` requests from `Operations`. Its
`STORAGE-BALANCE` starts at `1000.00`; a read copies that value to the caller
and a write replaces it. The value is held in program memory, not in a file or
database, so it is not persisted between application runs.

## Student-account business rules and current limitations

- The application has a single balance initialized to `1000.00`; there are no
  student records, account identifiers, or per-student balances.
- Credits increase the balance by the entered amount. The code applies no
  positive-amount or other validation.
- Debits are allowed only when the current balance is at least the entered
  amount. An attempted debit above the balance is rejected without changing
  the balance.
- The application has no explicit sign validation. In the current GnuCOBOL
  run, entering `-25.00` was treated as `25.00`: a negative credit increased
  the balance and a negative debit decreased it. Confirm the intended policy
  with stakeholders before carrying this behavior into the Node.js version.
- Balances are held only in memory and reset to `1000.00` on a new run.

## Build and run

With GnuCOBOL installed, compile from the repository root and run:

```sh
cobc -x src/cobol/main.cob src/cobol/operations.cob src/cobol/data.cob -o accountsystem
./accountsystem
```

## Node.js application

The equivalent menu application is in `src/accounting/index.js` and requires
Node.js 18 or later. From the repository root:

```sh
cd src/accounting
npm install
npm start
```

Run `npm test` in the same directory for the automated checks, including unit
tests mapped to the cases in [TESTPLAN.md](TESTPLAN.md). The tests use Node's
built-in test runner and need no additional packages. Alternatively,
select **Run Node.js accounting application** in VS Code's Run and Debug view;
the menu opens in the integrated terminal.

The Node.js version retains one in-memory balance, resets it on restart, and
uses integer cents for arithmetic. As in the observed GnuCOBOL runtime, a sign
on an entered amount is ignored. Unlike the legacy program, it explicitly
rejects malformed amounts and credits that would exceed `999999.99` instead
of allowing invalid input or balance overflow to silently corrupt the result.
Review these input policies with stakeholders before replacing the legacy app.

## Sequence diagram

```mermaid
sequenceDiagram
    actor User
    participant Main as MainProgram
    participant Ops as Operations
    participant Data as DataProgram

    loop Until the user selects Exit
        Main->>User: Display menu and prompt for choice
        User-->>Main: Enter choice
        alt Choice 1: View balance
            Main->>Ops: CALL 'TOTAL '
            Ops->>Data: CALL 'READ', FINAL-BALANCE
            Data->>Data: Copy STORAGE-BALANCE to BALANCE
            Data-->>Ops: Return balance
            Ops-->>User: Display current balance
        else Choice 2: Credit account
            Main->>Ops: CALL 'CREDIT'
            Ops->>User: Prompt for credit amount
            User-->>Ops: Enter amount
            Ops->>Data: CALL 'READ', FINAL-BALANCE
            Data->>Data: Copy STORAGE-BALANCE to BALANCE
            Data-->>Ops: Return balance
            Ops->>Ops: Add amount to FINAL-BALANCE
            Ops->>Data: CALL 'WRITE', FINAL-BALANCE
            Data->>Data: Replace STORAGE-BALANCE
            Data-->>Ops: Return
            Ops-->>User: Display credited amount and new balance
        else Choice 3: Debit account
            Main->>Ops: CALL 'DEBIT '
            Ops->>User: Prompt for debit amount
            User-->>Ops: Enter amount
            Ops->>Data: CALL 'READ', FINAL-BALANCE
            Data->>Data: Copy STORAGE-BALANCE to BALANCE
            Data-->>Ops: Return balance
            alt Balance is at least the debit amount
                Ops->>Ops: Subtract amount from FINAL-BALANCE
                Ops->>Data: CALL 'WRITE', FINAL-BALANCE
                Data->>Data: Replace STORAGE-BALANCE
                Data-->>Ops: Return
                Ops-->>User: Display debited amount and new balance
            else Insufficient funds
                Ops-->>User: Display insufficient-funds message
            end
        else Choice 4: Exit
            Main->>Main: Set CONTINUE-FLAG to NO
        else Invalid choice
            Main-->>User: Display invalid-choice message
        end
    end
    Main-->>User: Display goodbye message
```
