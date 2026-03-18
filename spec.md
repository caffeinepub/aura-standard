# Aura Standard - MVP Fix

## Current State
Three-portal healthcare platform (Patient, Doctor, Admin) is built and deployed. The appointment booking flow is broken and several other features have bugs.

## Requested Changes (Diff)

### Add
- `updateDoctorProfile` backend function to allow doctors to update their profile without re-registration
- Registration guard in PatientPortal (redirect unregistered users to auth)
- Registration guard in DoctorPortal (redirect non-doctors to auth)

### Modify
- Fix `specialtyLabel` and `availKey` helpers in PatientPortal to handle both string enum and Motoko object variant formats
- Fix DoctorPortal `handleProfileSave` to call `updateDoctorProfile` instead of `registerDoctor` (which throws for already-registered users)
- Fix DoctorPortal specialty/availability display
- Fix DoctorPortal `loadData` error handling for non-doctor users
- Improve booking UX: show clear error if not registered as patient
- Add `updateDoctorProfile` to `backend.d.ts`

### Remove
- Nothing removed

## Implementation Plan
1. Add `updateDoctorProfile` to `main.mo`
2. Add `updateDoctorProfile` to `backend.d.ts`
3. Rewrite PatientPortal with robust specialty/availability handling and registration guard
4. Rewrite DoctorPortal with fixed profile save, registration guard, and robust variant handling
