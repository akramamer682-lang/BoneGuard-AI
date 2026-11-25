# BoneGuard AI — Medical Imaging Analysis Platform

BoneGuard AI is a full-stack medical imaging analysis platform built for orthopedic healthcare workflows: patient management, imaging study organization, secure medical image storage, asynchronous AI inference integration, interactive overlay visualization (classification, bounding boxes, segmentation masks, Grad-CAM heatmaps), and PDF clinical report generation.

> **Decision-Support Disclaimer:** AI-generated findings in BoneGuard AI are decision-support tools only and require review by a qualified healthcare professional. Mock development results are explicitly labeled `source: "mock"`.

---

## Technology Stack

- **Frontend:** React.js (JavaScript), Vite, Tailwind CSS, React Router DOM, Axios, Font Awesome (`@fortawesome/react-fontawesome`)
- **Backend:** Node.js, Express.js (JavaScript), Mongoose, Multer, PDFKit, Helmet, CORS, `express-rate-limit`, `express-validator`
- **Database:** MongoDB (local or MongoDB Atlas)

---

## Project Structure

```text
BoneGuard AI/
├── backend/
│   ├── src/
│   │   ├── config/          # database.js, environment.js
│   │   ├── controllers/     # auth, patient, study, analysis, report, dashboard, user
│   │   ├── middleware/      # auth, role, upload, validate, error
│   │   ├── models/          # User, Patient, Study, Analysis, Report, ActivityLog
│   │   ├── routes/          # REST API routes
│   │   ├── scripts/         # seed.js
│   │   ├── services/        # ai.service.js, ai.adapter.js, storage.service.js, report.service.js
│   │   ├── utils/           # ApiError, ApiResponse, asyncHandler, imageValidation, sanitize
│   │   └── validators/      # express-validator schemas
│   ├── tests/               # Supertest + mongodb-memory-server integration tests
│   ├── uploads/             # Private local storage directory (gitignored)
│   ├── .env.example
│   └── server.js
├── frontend/
│   ├── src/
│   │   ├── components/      # common, layout, viewer (MedicalImageViewer)
│   │   ├── context/         # AuthContext, ToastContext
│   │   ├── hooks/           # useDebounce
│   │   ├── pages/           # auth, dashboard, patients, studies, analysis, reports, settings
│   │   ├── routes/          # AppRouter, ProtectedRoute
│   │   ├── services/        # Axios API client & domain service modules
│   │   ├── styles/          # Tailwind & print styles
│   │   └── tests/           # Vitest + React Testing Library integration tests
│   ├── .env.example
│   └── vite.config.js
└── docs/
    └── API.md               # REST API documentation
```

---

## Setup Instructions

### 1. MongoDB Setup

- **Local MongoDB:** Install MongoDB Community Server and ensure `mongod` is listening on `mongodb://127.0.0.1:27017/boneguard_ai`.
- **MongoDB Atlas:** Create a cluster and set `MONGODB_URI` in `backend/.env` to your Atlas SRV connection string.

### 2. Backend Startup

```bash
cd backend
cp .env.example .env
# Edit .env with strong JWT_SECRET and CSRF_SECRET values
npm install
npm run seed    # Optional: populates fictional demo accounts, patients, study & report
npm run dev     # Starts API on http://localhost:5000
```

Demo accounts created by `npm run seed` (password: `DemoPass123!`):
- `admin@boneguard.demo` (Admin)
- `doctor@boneguard.demo` (Doctor)
- `radiologist@boneguard.demo` (Radiologist)
- `researcher@boneguard.demo` (Researcher)

### 3. Frontend Startup

```bash
cd frontend
cp .env.example .env
npm install
npm run dev     # Starts React app on http://localhost:5173
```

---

## Connecting the Real External AI Model

The React frontend never communicates directly with the AI model. All inference passes through `backend/src/services/ai.service.js` and `backend/src/services/ai.adapter.js`.

To connect the external AI API later without changing the frontend or database architecture:

1. Set environment variables in `backend/.env`:
   ```env
   AI_PROVIDER=external
   AI_API_URL=https://your-ai-model-endpoint.internal/v1
   AI_API_KEY=your_server_side_secret_key
   AI_API_TIMEOUT=120000
   ```
2. Update `normalizeExternalResponse()` in `backend/src/services/ai.adapter.js` if the external model uses custom field names.
3. Both synchronous (`200 OK`) and asynchronous (`202 Accepted` with `jobId` polling) external AI responses are supported out of the box.

---

## Running Tests

### Backend Tests (Supertest + In-Memory MongoDB)
```bash
cd backend
npm test
```

### Frontend Integration Tests & Production Build
```bash
cd frontend
npm test
npm run build
```
