# Aura Standard

## Current State
Patient booking dialog shows all doctors as clickable cards; patient must manually select a doctor card (which internally uses the doctor's Principal ID).

## Requested Changes (Diff)

### Add
- Department search/filter input at the top of the booking dialog
- Filter doctor cards in real-time based on entered department name

### Modify
- Booking dialog: add a text input labelled "Department" that filters the doctor list
- When one doctor remains after filtering, auto-select them
- Keep existing doctor card selection for cases with multiple matches
- Confirm button validation: still requires a doctor to be selected, but selection can happen via filter-then-auto-select

### Remove
- Nothing removed; doctor ID handling stays internal (not exposed to user)

## Implementation Plan
1. Add `bookDeptFilter` state string
2. Derive `filteredDoctors` from `doctors` filtered by specialty matching the input
3. Auto-select when `filteredDoctors.length === 1`
4. Render department filter input above doctor card list
5. Reset filter on dialog close
