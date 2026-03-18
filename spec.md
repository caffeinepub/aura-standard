# Aura Standard

## Current State
- DoctorPortal has tabs: dashboard, queue (patient queue), reports, profile
- No patient listing section or reviews system exists anywhere
- Backend has appointments with patientId but no review/rating model

## Requested Changes (Diff)

### Add
- `PatientReview` type in backend: id, patientId, doctorId, rating (1-5), comment, createdAt
- `submitReview(doctorId, rating, comment)` -- patients can submit a review after a completed appointment
- `getDoctorReviews(doctorId)` -- public query returning reviews for a doctor
- `getMyPatients()` -- doctor query returning list of unique patients who have had appointments with the doctor (with PatientProfile)
- DoctorPortal: new "Patients" tab showing list of patients with name, gender, appointment count
- DoctorPortal: new "Reviews" tab showing star ratings, reviewer info, comments, and average rating summary

### Modify
- DoctorPortal Tab type to include `"patients"` and `"reviews"`
- Sidebar nav to include Patients and Reviews links

### Remove
- Nothing

## Implementation Plan
1. Add PatientReview type + state map to backend
2. Add submitReview, getDoctorReviews, getMyPatients backend functions
3. Update DoctorPortal frontend: add Patients and Reviews tabs with UI
