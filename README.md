# Brain Tumor Classification System

A full-stack brain MRI classification prototype combining the **Obsidian Radiology Console** frontend (React + TypeScript + Vite), an **ASP.NET Core 8 Web API** (`MedicalDiagnosisApi`), **SQL Server + Entity Framework Core** persistence, and a **Python / TensorFlow EfficientNetV2S** inference bridge.

> **Responsible-AI & Medical Disclaimer:** This project is strictly for **educational and research purposes**. It is **not** a certified medical device, has not been cleared by any regulatory body, and must **not** be used for clinical diagnosis, screening, or treatment decisions without review by a qualified medical professional.

---

## Table of Contents

- [System Overview & Tech Stack](#system-overview--tech-stack)
- [System Architecture & End-to-End Workflow](#system-architecture--end-to-end-workflow)
- [Repository Structure](#repository-structure)
- [Prerequisites & Local Setup Guide](#prerequisites--local-setup-guide)
- [Configuration](#configuration)
- [REST API Reference](#rest-api-reference)
- [Model & Dataset Specification](#model--dataset-specification)
- [Security Boundaries & Known Operational Limitations](#security-boundaries--known-operational-limitations)
- [Application Screenshots](#application-screenshots)

---

## System Overview & Tech Stack

The system allows authenticated users to upload axial/coronal/sagittal brain MRI images (JPEG/PNG, up to 10 MB), classify them into one of four categories using a fine-tuned **EfficientNetV2S** Keras model, inspect per-class softmax probabilities, and browse their personal prediction history with authenticated scan thumbnails.

| Layer | Technology | Details |
|---|---|---|
| **Frontend** | React 18, TypeScript 5.6, Vite 6 | Obsidian Radiology Console UI (`frontend/`), React Router 7, Axios, Lucide icons |
| **Backend API** | .NET 8 (`net8.0`), ASP.NET Core Web API | `MedicalDiagnosisApi/` with Swashbuckle OpenAPI/Swagger 6.6.2 & RFC 7807 `ProblemDetails` |
| **Auth & Identity** | ASP.NET Core Identity + JWT Bearer 8.0.0 | `IdentityRole<int>`, custom `User` (`FullName`), HMAC-SHA256 JWTs via `JwtService` |
| **Persistence** | SQL Server + EF Core 8.0.0 | `ApplicationDbContext` (`MedicalDiagnosisDB_v2`), `AspNet*` Identity tables & `PredictionLogs` |
| **ML Inference** | Python 3, TensorFlow/Keras, NumPy, Pillow | Subprocess bridge (`Scripts/predict.py`) loading `MedicalAI/best_model_v2.keras` |

---

## System Architecture & End-to-End Workflow

```mermaid
flowchart LR
    UI["React + Vite Frontend\n(Obsidian Radiology Console)\nlocalhost:5173"]
    API["ASP.NET Core 8 Web API\n(AuthController / DiagnosticController)\nlocalhost:5270 / :7222"]
    SVC["PredictionService\n(Validation, Timeout & Cleanup)"]
    PY["Python 3 Subprocess\n(Scripts/predict.py)"]
    MODEL[("EfficientNetV2S\nbest_model_v2.keras")]
    DB[("SQL Server\nMedicalDiagnosisDB_v2\n(PredictionLogs & Identity)")]
    DISK[("Local Disk\nwwwroot/uploads/")]

    UI -->|"JWT Bearer + REST / Multipart"| API
    API -->|"Validate / Authorize"| SVC
    SVC -->|"1. Save GUID image"| DISK
    SVC -->|"2. Spawn process (120s timeout)"| PY
    PY -->|"Load & predict (224×224 RGB)"| MODEL
    PY -->|"3. JSON stdout"| SVC
    SVC -->|"4. Persist PredictionLog"| DB
    UI -->|"5. GET /history & /history/{id}/image"| API
    API -->|"Verify UserId ownership"| DB
    API -->|"Stream PhysicalFile"| DISK
```
### Step-by-Step Data Flow
1. **Authentication:** The user registers (`POST /api/Auth/register`) or logs in (`POST /api/Auth/login`). The API verifies credentials via ASP.NET Core Identity and returns a signed JWT (`token`, `expiresAt`, and `user` profile). The frontend Axios client attaches `Authorization: Bearer <token>` to subsequent requests and clears the session on non-auth `401` responses.
2. **Upload & Validation:** From `/diagnosis`, the frontend submits a `multipart/form-data` request (`Image` field) to `POST /api/Diagnostic/predict`. `PredictionService` validates non-empty payload, `<= 10 MB` size, allowed extension (`.jpg`, `.jpeg`, `.png`), allowed MIME type (`image/jpeg`, `image/png`), magic bytes (`JPEG` / `PNG` header), and extension-to-content match.
3. **Safe Storage:** Valid uploads are saved under `MedicalDiagnosisApi/wwwroot/uploads/<guid>.<ext>` using a server-generated filename with path-traversal verification.
4. **Python / Keras Inference:** `PredictionService` spawns `python Scripts/predict.py <imagePath> <modelPath>` with redirected stdout/stderr, a linked cancellation token (client disconnect), and a **120-second** execution timeout. If cancelled or timed out, the entire process tree is killed and the uploaded file is deleted.
5. **Persistence:** `predict.py` writes JSON (`prediction`, `confidence`, `probabilities`) to stdout. `PredictionService` parses the output, inserts a `PredictionLog` row into SQL Server (`UserId`, `ImagePath`, `PredictedClass`, `ConfidenceScore`, `PredictionDate`), and returns `PredictionResponseDto` to the client.
6. **Authenticated History & Thumbnail Retrieval:** On `/dashboard` and `/history`, the frontend fetches `GET /api/Diagnostic/history`, which returns only the authenticated user's logs with `imagePath` pointing to `/api/Diagnostic/history/{id}/image`. `AuthenticatedScanThumbnail` fetches each image as an authenticated `Blob` through Axios; the API verifies `UserId` ownership in SQL Server before serving the file with `Cache-Control: private, no-store`.
---
## Repository Structure
├── docs/
│   └── screenshots/
│       └── .gitkeep
├── frontend/
│   ├── public/
│   │   └── assets/
│   │       └── brain-loop.mp4
│   ├── src/
│   │   ├── components/
│   │   │   ├── AuthenticatedScanThumbnail.tsx
│   │   │   ├── BrainLoopVideo.tsx
│   │   │   ├── DiagnosticResultCard.tsx
│   │   │   ├── ErrorBanner.tsx
│   │   │   ├── LoadingScreen.tsx
│   │   │   ├── ProbabilityChart.tsx
│   │   │   ├── ProtectedRoute.tsx
│   │   │   └── PublicOnlyRoute.tsx
│   │   ├── config/
│   │   │   └── env.ts
│   │   ├── context/
│   │   │   ├── AuthContext.tsx
│   │   │   └── authContextValue.ts
│   │   ├── hooks/
│   │   │   └── useAuth.ts
│   │   ├── layouts/
│   │   │   └── DashboardLayout.tsx
│   │   ├── pages/
│   │   │   ├── DashboardPage.tsx
│   │   │   ├── DiagnosisPage.tsx
│   │   │   ├── HistoryPage.tsx
│   │   │   ├── LoginPage.tsx
│   │   │   ├── ProfilePage.tsx
│   │   │   └── RegisterPage.tsx
│   │   ├── services/
│   │   │   ├── api.ts
│   │   │   ├── authService.ts
│   │   │   └── predictionService.ts
│   │   ├── styles/
│   │   │   ├── auth.css
│   │   │   ├── dashboard.css
│   │   │   ├── diagnosis.css
│   │   │   ├── global.css
│   │   │   └── history.css
│   │   ├── types/
│   │   │   ├── auth.ts
│   │   │   └── prediction.ts
│   │   ├── utils/
│   │   │   ├── error.ts
│   │   │   ├── format.ts
│   │   │   └── storage.ts
│   │   ├── App.tsx
│   │   ├── main.tsx
│   │   └── vite-env.d.ts
│   ├── .env.example
│   ├── index.html
│   ├── package.json
│   ├── tsconfig.json
│   └── vite.config.ts
│   ├── Data/
│   │   └── ApplicationDbContext.cs
│   ├── DTOs/
│   │   ├── AuthResponseDto.cs
│   │   ├── LoginDto.cs
│   │   ├── PredictionHistoryItemDto.cs
│   │   ├── PredictionRequestDto.cs
│   │   ├── PredictionResponseDto.cs
│   │   ├── RegisterDto.cs
│   │   └── UserProfileDto.cs
│   │   ├── best_model_v2.keras
│   │   └── final_model.keras
│   ├── Middleware/
│   │   └── GlobalExceptionHandler.cs
│   ├── Migrations/
│   │   ├── 20260715061850_InitialCreate.cs
│   │   ├── 20260715061850_InitialCreate.Designer.cs
│   │   └── ApplicationDbContextModelSnapshot.cs
│   ├── Models/
│   │   ├── PredictionLog.cs
│   │   └── User.cs
│   ├── Properties/
│   │   └── launchSettings.json
│   ├── Services/
│   │   ├── JwtService.cs
│   │   └── PredictionService.cs
│   ├── wwwroot/
│   │   └── uploads/
│   ├── MedicalDiagnosisApi.http
├── .gitignore
└── README.md
---
## Prerequisites & Local Setup Guide
### Prerequisites
- [.NET 8 SDK](https://dotnet.microsoft.com/download/dotnet/8.0) and the `dotnet-ef` CLI tool (`dotnet tool install --global dotnet-ef`)
- **SQL Server** (local, Express, LocalDB, or Docker container)
- **Python 3** available on `PATH` as `python` (invoked directly by `PredictionService`)
- **Node.js** (18+ / 20+ / 22+ recommended) and `npm`
- Trained Keras model file at `MedicalDiagnosisApi/MedicalAI/best_model_v2.keras`

### 1. Clone the Repository
### 2. Set Up the Python 3 Inference Environment

Install the required Python packages into the environment where `python` resolves on `PATH`:
python -m pip install --upgrade pip
python -m pip install tensorflow numpy pillow
```

Verify that `MedicalDiagnosisApi/MedicalAI/best_model_v2.keras` is present and readable, and optionally smoke-test the script:

```bash
python MedicalDiagnosisApi/Scripts/predict.py path/to/sample_mri.jpg MedicalDiagnosisApi/MedicalAI/best_model_v2.keras
### 3. Configure SQL Server & Apply EF Core Migrations
Restore .NET packages and configure your connection string and JWT settings (see [Configuration](#configuration)):
dotnet restore MedicalDiagnosisApi.sln

dotnet user-secrets init
dotnet user-secrets set "ConnectionStrings:DefaultConnection" "Server=localhost;Database=MedicalDiagnosisDB_v2;Trusted_Connection=True;TrustServerCertificate=True;"
dotnet user-secrets set "Jwt:Issuer" "MedicalDiagnosisApi"
dotnet user-secrets set "Jwt:Audience" "MedicalDiagnosisClient"
dotnet user-secrets set "Jwt:Key" "<replace-with-a-32+-character-secret-key>"
dotnet user-secrets set "Jwt:ExpiryInMinutes" "60"
```

Apply the existing EF Core migration (`20260715061850_InitialCreate`) to create `MedicalDiagnosisDB_v2`:

```bash
### 4. Run the ASP.NET Core 8 Web API

From `MedicalDiagnosisApi/`:

```bash
# HTTP profile (default, matches frontend/.env.example)
dotnet run --launch-profile http
# -> http://localhost:5270 (Swagger UI: http://localhost:5270/swagger)

# Or HTTPS + HTTP profile
dotnet run --launch-profile https
# -> https://localhost:7222 and http://localhost:5270 (Swagger UI: https://localhost:7222/swagger)
```

In Swagger UI, click **Authorize** and enter `Bearer <your-jwt-token>` (or just `<your-jwt-token>`, depending on your Swagger UI prompt) to test protected endpoints.

### 5. Configure & Run the Vite React Frontend

In a second terminal, from `frontend/`:
npm install
cp .env.example .env.local
```

Ensure `frontend/.env.local` points to your running API base URL (no trailing slash):

```env
VITE_API_BASE_URL=http://localhost:5270
Start the dev server:

```bash
npm run dev
# -> http://localhost:5173
```

Other useful frontend scripts (from `frontend/package.json`):

```bash
npm run typecheck   # TypeScript type-check (tsc --noEmit)
npm run build       # Type-check & production Vite build
npm run preview     # Preview production build locally
```

---
`appsettings.json` is intentionally omitted from source control. Provide settings via .NET User Secrets, environment variables, or a git-ignored local `appsettings.json`.
    "DefaultConnection": "Server=localhost;Database=MedicalDiagnosisDB_v2;Trusted_Connection=True;TrustServerCertificate=True;"
    "Issuer": "MedicalDiagnosisApi",
    "Audience": "MedicalDiagnosisClient",
    "Key": "<your-32+-character-secret-signing-key>",
  },
  "Cors": {
    "AllowedOrigins": [
      "http://localhost:5173",
      "http://127.0.0.1:5173"
    ]
### Runtime Notes
- **CORS (`Program.cs`):** In `Development`, if `Cors:AllowedOrigins` is not configured, it defaults to `http://localhost:5173` and `http://127.0.0.1:5173`. In non-development environments, at least one origin must be explicitly configured or startup throws `InvalidOperationException`.
- **JWT (`JwtService.cs`):** Tokens are signed with **HMAC-SHA256**, include `ClaimTypes.NameIdentifier` (`user.Id`), `ClaimTypes.Email` (`user.Email`), and `ClaimTypes.Name` (`user.FullName`), and expire at `DateTime.UtcNow.AddMinutes(Convert.ToDouble(_config["Jwt:ExpiryInMinutes"]))`.

---

## REST API Reference

Verified directly against `AuthController.cs`, `DiagnosticController.cs`, DTOs, `Program.cs`, and `GlobalExceptionHandler.cs`.

### Endpoint Summary

| Method | Endpoint | Auth Required | Request Body / Format | Description |
|---|---|---|---|---|
| `POST` | `/api/Auth/register` | No | `application/json` (`RegisterDto`) | Register a new user account |
| `POST` | `/api/Auth/login` | No | `application/json` (`LoginDto`) | Authenticate and issue a JWT |
| `GET` | `/api/Auth/me` | Yes (Bearer) | — | Get the authenticated user's profile |
| `POST` | `/api/Diagnostic/predict` | Yes (Bearer) | `multipart/form-data` (`Image`) | Upload and classify a brain MRI image |
| `GET` | `/api/Diagnostic/history` | Yes (Bearer) | — | List authenticated user's prediction history |
| `GET` | `/api/Diagnostic/history/{id}/image` | Yes (Bearer) | — | Stream a saved MRI scan owned by the user |

### `POST /api/Auth/register`

**Request (`RegisterDto`):**

```json
{
  "fullName": "Dr. Jane Doe",
  "email": "jane.doe@example.com",
  "password": "StrongPassword!123"
}
Validation attributes: `fullName` required (`maxLength: 150`), `email` required (valid email), `password` required (ASP.NET Core Identity password policy applies).
**`200 OK` Response:**
```json
{
  "message": "User registered successfully.",
  "user": {
    "id": 1,
    "fullName": "Dr. Jane Doe",
    "email": "jane.doe@example.com"
  }
}
```
**Error Response:** `400 Bad Request` returning `ValidationProblemDetails` with Identity error codes/descriptions in `errors`.
### `POST /api/Auth/login`

**Request (`LoginDto`):**
{
  "email": "jane.doe@example.com",
  "password": "StrongPassword!123"
}
**`200 OK` Response (`AuthResponseDto`):**

```json
{
  "token": "<jwt-token>",
  "expiresAt": "2027-01-01T16:56:00Z",
  "user": {
    "id": 1,
    "fullName": "Dr. Jane Doe",
    "email": "jane.doe@example.com"
  }
}
```

**Error Response:** `401 Unauthorized` `ProblemDetails` (`title: "Unauthorized"`, `detail: "Invalid email or password."`).

### `GET /api/Auth/me`
Requires `Authorization: Bearer <token>`.

**`200 OK` Response (`UserProfileDto`):**
{
  "id": 1,
  "fullName": "Dr. Jane Doe",
  "email": "jane.doe@example.com"
}
**Error Response:** `401 Unauthorized` `ProblemDetails` if the token is missing, invalid, or the user no longer exists.
### `POST /api/Diagnostic/predict`
Requires `Authorization: Bearer <token>`. Accepts `multipart/form-data` with field name `Image` (`[RequestSizeLimit]` is `10 MB + 1 MB` overhead; service enforces strict `10 MB` max file size).
curl -X POST "http://localhost:5270/api/Diagnostic/predict" \
  -F "Image=@/path/to/mri_scan.jpg"
**`200 OK` Response (`PredictionResponseDto`):**
```json
{
  "prediction": "Glioma",
  "confidence": 98.42,
  "probabilities": [
    { "label": "Glioma", "probability": 98.42 },
    { "label": "Meningioma", "probability": 1.15 },
    { "label": "No Tumor", "probability": 0.11 },
    { "label": "Pituitary", "probability": 0.32 }
  ],
  "imagePath": "/uploads/a1b2c3d4e5f6...jpg",
  "predictionDate": "2027-01-01T15:56:00.1234567Z"
}
```
**Error Responses:**
- `400 Bad Request` — Missing/empty file, unsupported extension/MIME type, invalid JPEG/PNG magic bytes, or extension/content mismatch.
- `401 Unauthorized` — Missing/invalid JWT or user identifier claim.
- `413 Payload Too Large` — File exceeds `10 MB`.
- `502 Bad Gateway` — `PredictionProcessingException` (inference failure, invalid model output, missing assets, or 120-second timeout).
### `GET /api/Diagnostic/history`
Requires `Authorization: Bearer <token>`. Returns predictions belonging to the authenticated user ordered by `PredictionDate` descending, then `Id` descending.

**`200 OK` Response (`PredictionHistoryItemDto[]`):**

```json
[
  {
    "id": 42,
    "predictedClass": "Glioma",
    "confidence": 98.42,
    "imagePath": "/api/Diagnostic/history/42/image",
    "predictionDate": "2027-01-01T15:56:00.1234567Z"
  }
]
```

### `GET /api/Diagnostic/history/{id}/image`

Requires `Authorization: Bearer <token>`. Verifies that record `{id}` exists and belongs to the authenticated `UserId`, resolves the file safely within `wwwroot/uploads/`, and streams it as `image/jpeg` or `image/png` with `Cache-Control: private, no-store`.

> **Note:** Static files are **not** served directly from `/uploads/` by the API pipeline (`Program.cs` does not call `UseStaticFiles()`). Clients should always retrieve saved thumbnails via the authenticated `/api/Diagnostic/history/{id}/image` route.

**Error Responses:**
- `401 Unauthorized` — Missing or invalid JWT.
- `404 Not Found` — Invalid ID (`<= 0`), record not found, record owned by another user, or file missing on disk.

### Standard Error Format (RFC 7807 `ProblemDetails`)

`Program.cs` and `GlobalExceptionHandler.cs` emit RFC 7807 `application/problem+json` responses for controller errors, JWT `401`/`403` challenges, `BadHttpRequestException`, and unhandled `500` exceptions (including a `traceId` extension):

```json
{
  "title": "An unexpected error occurred.",
  "status": 500,
  "detail": "The server encountered an unexpected error. Please try again later.",
  "instance": "/api/Diagnostic/predict",
  "traceId": "00-..."
}
```

Unhandled exceptions are logged server-side with method, path, and `TraceId` without leaking stack traces or internal details to clients.

---

## Model & Dataset Specification

| Property | Value |
|---|---|
| **Architecture** | `EfficientNetV2S` (Keras `.keras` format) |
| **Model File** | `MedicalDiagnosisApi/MedicalAI/best_model_v2.keras` |
| **Task** | 4-class brain MRI classification |
| **Class Index Order** | `0: Glioma`, `1: Meningioma`, `2: No Tumor`, `3: Pituitary` |
| **Input Tensor Shape** | `(1, 224, 224, 3)` (RGB batch of 1) |
| **Normalization** | **No `/255` division** — raw `[0, 255]` pixel values matching training preprocessing |

### Preprocessing Pipeline (`MedicalDiagnosisApi/Scripts/predict.py`)

1. Open image with Pillow (`Image.open(image_path)`).
2. Convert to 3-channel RGB (`raw_image.convert("RGB")`).
3. Resize to `224 × 224` (`image.resize((224, 224))`).
4. Convert to NumPy array **without** dividing by `255` (`np.array(image)`).
5. Expand batch dimension to shape `(1, 224, 224, 3)` (`np.expand_dims(img, axis=0)`).
6. Run `model.predict(img, verbose=0)` and verify output vector length matches `len(CLASS_NAMES)` (4).

### `predict.py` JSON Output Schema (stdout)
  "confidence": 98.42,
  "probabilities": [
    { "label": "Glioma", "probability": 98.42 },
    { "label": "Meningioma", "probability": 1.15 },
    { "label": "No Tumor", "probability": 0.11 },
    { "label": "Pituitary", "probability": 0.32 }
  ]
Confidence and class probabilities are returned as percentages rounded to 2 decimal places (`round(float(probs[i] * 100.0), 2)`). Errors are written to `stderr` with exit code `1`.

---

## Security Boundaries & Known Operational Limitations

### Security Controls in Place

- **JWT Bearer Authentication:** All diagnostic endpoints and `GET /api/Auth/me` require a valid HMAC-SHA256 JWT with issuer, audience, lifetime, and signing-key validation.
- **Per-User Data Isolation:** History queries and image streaming filter by the authenticated `ClaimTypes.NameIdentifier` (`UserId`).
- **Strict Upload Validation:** Enforces `10 MB` max size, extension allowlist (`.jpg`, `.jpeg`, `.png`), MIME allowlist (`image/jpeg`, `image/png`), magic-byte header inspection, and extension-to-content matching.
- **Safe File Handling:** Uploaded files are renamed to `<guid>.<ext>`, resolved paths are checked against the `wwwroot/uploads/` prefix to prevent path traversal, and files are served with `Cache-Control: private, no-store` instead of public static file middleware.
- **Process Reliability & Cleanup:** Python inference uses `ArgumentList` (avoiding shell injection), enforces a `120s` timeout, kills the entire process tree on timeout or client request cancellation, and deletes temporary uploaded images if validation, inference, or database persistence fails.
- **Error Hygiene:** Global exception handling returns generic RFC 7807 `ProblemDetails` payloads with `traceId`, keeping stack traces and Python stderr inside server logs.

### Known Operational Limitations

- **Per-Request Python Subprocess Latency:** Each call to `POST /api/Diagnostic/predict` spawns a new `python` process and loads TensorFlow and `best_model_v2.keras` from disk. This introduces cold-start latency and memory overhead per concurrent request. For production scale, consider a persistent inference microservice, worker pool, or job queue.
- **Local Disk Storage:** Uploaded MRI scans are stored locally in `MedicalDiagnosisApi/wwwroot/uploads/` (git-ignored). Production deployments should move uploads to encrypted object storage with retention policies, backups, and malware scanning.
- **Frontend Token Storage:** Standard JWT-in-browser storage tradeoffs apply; production environments should use HTTPS end-to-end and consider `HttpOnly; Secure; SameSite` cookies or short-lived access tokens with refresh rotation.
- **Non-Clinical Prototype:** No DICOM ingestion, multi-slice 3D volume support, Grad-CAM explainability overlays, or clinical validation/audit workflows are included.

---

## Application Screenshots

Place captured UI screenshots in `docs/screenshots/` using the filenames below:

### Login
![Login Page](docs/screenshots/01-login.png)

### Dashboard
![Dashboard](docs/screenshots/02-dashboard.png)

### Diagnosis Result
![Diagnosis Result](docs/screenshots/03-diagnosis-result.png)
### History
![Prediction History](docs/screenshots/04-history.png)
