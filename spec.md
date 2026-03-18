# Aura Standard — Full MVP

## Current State
- Three portals: Patient, Doctor, Admin exist
- Backend has patients, doctors, appointments, medical reports, inventory, reviews, Stripe, auth
- Appointment booking has been broken across several versions
- No lab/test referral system
- No Excel/CSV export
- Doctor portal missing: today's appointments view, test referral creation
- Patient portal missing: showing test reports
- Admin missing: Excel export, comprehensive patient/doctor dashboards

## Requested Changes (Diff)

### Add
- Lab test referral type + backend functions (doctor refers patient for tests)
- Test report type + backend functions (save test results, view by patient/doctor)
- Admin Excel/CSV export for appointments, patients, doctors
- Doctor portal: Today's Appointments tab, Test Referral creation per appointment
- Patient portal: Test Reports section in dashboard
- Doctor dashboard stats: total patients seen, appointments today, pending reports
- Admin: Patient Dashboard (list all patients + their appointments), Doctor Dashboard (list all doctors + their stats), consolidated finance view, medicine stock management, patient reviews/feedback per doctor

### Modify
- Fix appointment booking: seed sample doctors on load, allow booking by department, doctor selection works end-to-end
- Medical report flow: doctor completes appointment -> creates report -> visible in both patient and doctor dashboards immediately
- Patient portal: show reports section always (premium gates full content, not the list)
- Doctor portal restructure: Dashboard / Today's Appointments / My Patients / Reports / Test Referrals / Reviews
- Admin portal restructure: Overview / Patient Dashboard / Doctor Dashboard / Medicine Stocks / Finance / Feedback

### Remove
- Broken specialty/availability object display bugs
- Hard dependency on doctor ID for booking

## Implementation Plan
1. Add `TestReferral` and `TestReport` types + CRUD to backend
2. Add `getAppointmentsForDate`, `getTodayAppointments`, `getPatientTestReports`, `getDoctorTestReferrals` backend queries
3. Add `exportAppointmentsCSV` admin query returning CSV text
4. Frontend: Patient Portal — Book Appointment (department filter -> doctor select -> confirm), My Appointments, My Reports (medical + test), Premium upgrade
5. Frontend: Doctor Portal — Dashboard stats, Today tab, My Patients, Reports (create/view), Test Referrals, Reviews
6. Frontend: Admin Portal — Overview stats, Patient Dashboard table, Doctor Dashboard table, Medicine Stocks CRUD, Finance summary, Feedback/Reviews
