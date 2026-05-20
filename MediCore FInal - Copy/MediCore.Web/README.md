# MediCore Web (Angular frontend)

Angular 20 + Bootstrap 5 + ng-bootstrap frontend for the MediCore .NET 8 Web API.

## Stack
- Angular 20 (standalone components, signals, control flow `@if/@for`)
- Bootstrap 5 + Bootstrap Icons
- @ng-bootstrap/ng-bootstrap 19
- JWT auth with refresh-token interceptor

## Project layout
```
src/app/
  core/auth/           AuthService, guards, JWT + error interceptors
  shared/layout/       Top navbar, sidebar, app shell
  shared/toast/        Toast service + container
  features/
    auth/              login, register, forgot-password
    dashboard/         role-aware tile dashboard
    patients/          register + list (admin)
    appointments/      slot search, book, cancel, reschedule
    emr/               create + lookup by patient
    prescriptions/     dynamic items form (doctor)
    pharmacy/          paginated queue
    dispense/          dispense by prescription ID (pharmacist)
    lab-tests/         order (doctor) / list pending+all (lab tech)
    lab-reports/       attach + paginated queue
    bills/             create with bill items + total
    compliance/        create compliance record
    users/             admin CRUD (list, edit, delete)
```

## Running

1. **Start the .NET API** (from `MediCore.Api`):
   ```
   dotnet run
   ```
   It listens on `http://localhost:5120`. Make sure the connection string in `appsettings.json` is set.

2. **Start the Angular dev server** (from this folder):
   ```
   npm start
   ```
   Opens at `http://localhost:4200`. Requests to `/api/*` are proxied to the API by `proxy.conf.json`, so no CORS setup is needed for development.

3. Sign up at `/register` (default role: Patient), sign in at `/login`. Role-aware sidebar reveals modules permitted for your role.

## Production build
```
npm run build
```
Outputs to `dist/medicore-web/`. To serve from the API in production, copy the `browser` folder into a static-files directory and add CORS or static-file middleware to the .NET app.

## API endpoints used
| Module        | Endpoint                                          |
| ------------- | ------------------------------------------------- |
| Auth          | POST `/api/v1/Auth/login`, `/refresh-token`       |
| Users         | POST `/User/register`, `/forgotpassword`; PUT `/update/{id}`; DELETE `/delete/{id}`; GET `/GetAll` |
| Patients      | POST `/Patient/register`; GET `/Patient/GetAll`   |
| Appointments  | GET `/Appointment/Schedules`; POST `/Create`; PUT `/cancel/{id}`, `/{id}/reschedule` |
| EMR           | POST `/Emr`; GET `/Emr?patientId=`                |
| Prescriptions | POST `/Prescription`                              |
| Pharmacy      | GET `/Pharmacy/queue?pageNumber&pageSize&doctorId`|
| Dispense      | POST `/Dispense`                                  |
| Lab tests     | POST `/LabTest/lab/tests/`; GET `/lab/testStatus`, `/lab/allTests` |
| Lab reports   | POST `/LabReport/attach`; GET `/queued`           |
| Bills         | POST `/Bill`                                      |
| Compliance    | POST `/Compliance`                                |

## Roles → modules
- **Admin** — everything
- **Patient** — Patients (register only), Appointments
- **Doctor** — EMR, Prescriptions, Lab Tests (create)
- **Pharmacist** — Pharmacy, Dispense
- **Lab_Technician** — Lab Tests (list), Lab Reports
- **Finance_Officer** — Bills, Compliance
- **Nurse** — Dashboard only (no module assigned in API yet)
