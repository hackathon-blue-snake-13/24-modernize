# COBOL Student Account Test Plan

This plan describes the behavior of the current COBOL application, not
recommended policy. Unless stated otherwise, start each test with a fresh
application run and the initial balance of `1000.00`. Test results and status
are pending execution with business stakeholders; record observations in the
Actual Result column and change Status to Pass or Fail.

The current application has one in-memory balance and no student identifiers
or separate fee, cafeteria, or school-supply accounts. Amounts use COBOL
numeric fields with two decimal places. The negative-amount cases below record
the behavior observed with the current GnuCOBOL build and should be confirmed
as intended policy.

| Test Case ID | Test Case Description | Pre-conditions | Test Steps | Expected Result | Actual Result | Status (Pass/Fail) | Comments |
|---|---|---|---|---|---|---|---|
| TC-001 | Initialize a new application balance | Application is not running. | 1. Start the application.<br>2. Select `1` to view the balance. | Balance is `1000.00` (currently displayed as `001000.00`). | Not run | Not run | Confirms the initial value in `data.cob`. |
| TC-002 | View balance without changing it | Fresh run; balance is `1000.00`. | 1. Select `1`.<br>2. Select `1` again. | Both views show the same balance, `1000.00`. | Not run | Not run | A read should not mutate stored balance. |
| TC-003 | Credit a positive amount | Fresh run; balance is `1000.00`. | 1. Select `2`.<br>2. Enter `125.50`.<br>3. Select `1`. | Credit succeeds; new and subsequently viewed balance is `1125.50`. | Not run | Not run | Covers add and write/read flow with cents. |
| TC-004 | Debit an amount less than the balance | Fresh run; balance is `1000.00`. | 1. Select `3`.<br>2. Enter `250.75`.<br>3. Select `1`. | Debit succeeds; new and subsequently viewed balance is `749.25`. | Not run | Not run | Confirms normal subtraction. |
| TC-005 | Debit the exact available balance | Fresh run; balance is `1000.00`. | 1. Select `3`.<br>2. Enter `1000.00`.<br>3. Select `1`. | Debit succeeds because balance is equal to amount; resulting balance is `0.00`. | Not run | Not run | Confirms the inclusive `balance >= amount` condition. |
| TC-006 | Reject a debit greater than the balance | Fresh run; balance is `1000.00`. | 1. Select `3`.<br>2. Enter `1000.01`.<br>3. Select `1`. | Insufficient-funds message is shown; balance remains `1000.00`. | Not run | Not run | Confirms failed debit does not write a changed balance. |
| TC-007 | Credit zero | Fresh run; balance is `1000.00`. | 1. Select `2`.<br>2. Enter `0.00`.<br>3. Select `1`. | Credit path completes; balance remains `1000.00`. | Not run | Not run | No explicit zero-amount rejection exists. Confirm desired policy. |
| TC-008 | Debit zero | Fresh run; balance is `1000.00`. | 1. Select `3`.<br>2. Enter `0.00`.<br>3. Select `1`. | Debit path completes; balance remains `1000.00`. | Not run | Not run | Zero satisfies the current sufficient-funds comparison. |
| TC-009 | Enter a negative credit amount | Fresh run; balance is `1000.00`. | 1. Select `2`.<br>2. Enter `-25.00`.<br>3. Select `1`. | In the current GnuCOBOL build, input is treated as `25.00`; balance becomes `1025.00`. | Not run | Not run | Observed behavior; stakeholder decision needed on whether negative amounts should be rejected. |
| TC-010 | Enter a negative debit amount | Fresh run; balance is `1000.00`. | 1. Select `3`.<br>2. Enter `-25.00`.<br>3. Select `1`. | In the current GnuCOBOL build, input is treated as `25.00`; balance becomes `975.00`. | Not run | Not run | Observed behavior; stakeholder decision needed on whether negative amounts should be rejected. |
| TC-011 | Handle invalid numeric menu choices | Application is running at the menu. | 1. Enter `0`.<br>2. Enter `5` when the menu is displayed again. | Each entry displays the invalid-choice message; the menu remains available and balance is unchanged. | Not run | Not run | Covers numeric choices outside `1`–`4`. |
| TC-012 | Preserve balance across operations in one run | Fresh run; balance is `1000.00`. | 1. Credit `10.00`.<br>2. Debit `5.00`.<br>3. View balance. | Final balance is `1005.00`; each operation uses the previously stored value. | Not run | Not run | Covers multiple reads and writes in a single process. |
| TC-013 | Reset balance after restarting | Fresh run; balance is `1000.00`. | 1. Credit `10.00` and exit.<br>2. Start a new process.<br>3. View balance. | New process shows `1000.00`, not the previous run's `1010.00`. | Not run | Not run | Balance is held in memory and is not persisted between runs. |
| TC-014 | Confirm the single-account limitation | Application is running. | 1. Review the menu and attempt to find or select a student/account identifier. | The application offers only one generic balance; it cannot select or distinguish student accounts. | Not run | Not run | Record as a product gap or accepted scope with stakeholders. |
| TC-015 | Exit the application | Application is running at the menu. | 1. Select `4`. | Application leaves the menu loop and displays the goodbye message. | Not run | Not run | Confirms normal exit flow. |
