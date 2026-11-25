# BoneGuard AI — REST API Reference

Base URL: `http://localhost:5000/api`

All authenticated requests use `HttpOnly` JWT cookie (`boneguard_token`) plus `X-CSRF-Token` header matching the `boneguard_csrf` cookie for mutating requests (`POST`, `PUT`, `PATCH`, `DELETE`).

## Standard Response Envelope

Success:
```json
{
  "success": true,
  "message": "Operation completed successfully",
  "data": {}
}
```

Error:
```json
{
  "success": false,
  "message": "Error description",
  "errors": []
}
```

## Endpoints

### Health & System
- `GET /api/health` — Database & AI provider health status
- `GET /api/system/info` — Authenticated system configuration metadata

### Authentication
- `POST /api/auth/register` — Register doctor, radiologist, or researcher account
- `POST /api/auth/login` — Authenticate and set HttpOnly JWT + CSRF cookies
- `POST /api/auth/logout` — Clear session cookies
- `POST /api/auth/forgot-password` — Request password reset token
- `POST /api/auth/reset-password` — Reset password using token
- `GET /api/auth/me` — Retrieve authenticated user profile
- `PUT /api/auth/profile` — Update profile & preferences
- `PUT /api/auth/password` — Change password

### Patients
- `GET /api/patients` — List patients (`page`, `limit`, `search`, `gender`)
- `POST /api/patients` — Create patient record
- `GET /api/patients/:id` — Get patient details, studies, and analyses
- `PUT /api/patients/:id` — Update patient record
- `DELETE /api/patients/:id` — Delete patient and cascade linked records (`admin`, `doctor`, `radiologist`)

### Studies & Medical Images
- `GET /api/studies` — List imaging studies (`patientId`, `modality`, `status`, `search`, `page`, `limit`)
- `POST /api/studies` — Create imaging study
- `GET /api/studies/:id` — Get study details and linked analyses
- `PUT /api/studies/:id` — Update imaging study
- `DELETE /api/studies/:id` — Delete study and stored image files
- `POST /api/studies/:id/images` — Multipart upload (`images` field, JPG/JPEG/PNG verified by magic bytes)
- `GET /api/studies/:id/images` — List study image metadata
- `GET /api/images/:id/content` — Stream private medical image after authorization check
- `DELETE /api/images/:id` — Delete medical image from storage and study

### AI Analysis
- `POST /api/studies/:id/analysis` — Queue AI analysis job (`imageId`, `resultType`, `simulateFailure`)
- `GET /api/analysis` — List analyses (`search`, `patientId`, `status`, `dateFrom`, `dateTo`, `page`)
- `GET /api/analysis/:id` — Retrieve full analysis results
- `GET /api/analysis/:id/status` — Poll lightweight processing status
- `POST /api/analysis/:id/retry` — Safely retry a `Failed` analysis

### Medical Reports
- `POST /api/reports/:analysisId` — Generate structured medical report from a completed analysis
- `GET /api/reports` — List reports (`patientId`, `reviewStatus`, `page`)
- `GET /api/reports/:id` — View structured report
- `PATCH /api/reports/:id` — Update clinician notes and review status
- `GET /api/reports/:id/pdf` — Download generated PDF report

### Dashboard & Users
- `GET /api/dashboard/stats` — Database counts, 7-day trend, status distribution, recent patients/studies
- `GET /api/dashboard/recent-activity` — Recent audit activity logs
- `GET /api/dashboard/recent-analyses` — Recent AI analyses
- `GET /api/users` — List all users (`admin` only)
- `GET /api/users/:id` — Get user details (`admin` or self)
- `PUT /api/users/:id` — Update user (`admin` or self)
- `PATCH /api/users/:id/status` — Activate/deactivate user account (`admin` only)
