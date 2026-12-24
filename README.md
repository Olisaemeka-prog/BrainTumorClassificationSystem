# Brain Tumor Classification System

A brain MRI classification system built with **EfficientNetV2S** and an **ASP.NET Core Web API** (`MedicalDiagnosisApi`). It combines ASP.NET Core Identity, JWT Bearer authentication, Entity Framework Core with SQL Server, Swagger UI and a Python/Keras inference bridge.

> **Disclaimer:** This project is for educational and research purposes only. It is **not** a certified medical device and should not be used for clinical diagnosis without review by a qualified medical professional.

## Overview

Users register and sign in through `AuthController` to receive a JWT, then upload MRI images to `POST /api/Diagnostic/predict`. `PredictionService` saves the image, runs `Scripts/predict.py` against `MedicalAI/best_model_v2.keras`, logs the result in SQL Server and returns the prediction.

## Tech Stack

| Area | Technology |
|---|---|
| Runtime / framework | .NET 8 (`net8.0`), ASP.NET Core Web API |
| Authentication | ASP.NET Core Identity (`IdentityRole<int>`), JWT Bearer (`Microsoft.AspNetCore.Authentication.JwtBearer` 8.0.0) |
| Database / ORM | SQL Server, Entity Framework Core (`SqlServer` 8.0.0, `Tools` 8.0.0) |
| Inference | Python child process using TensorFlow/Keras, NumPy and Pillow |
| API documentation | Swagger / OpenAPI (`Swashbuckle.AspNetCore` 6.6.2) with Bearer JWT support |

## Project Structure

```text
BrainTumorClassificationSystem/
├── MedicalDiagnosisApi/
│   ├── Controllers/
│   │   ├── AuthController.cs
│   │   └── DiagnosticController.cs
│   ├── Services/
│   │   ├── JwtService.cs
│   │   └── PredictionService.cs
│   ├── MedicalAI/
│   │   └── best_model_v2.keras
│   ├── Scripts/
│   │   └── predict.py
│   ├── MedicalDiagnosisApi.csproj
│   └── Program.cs
├── MedicalDiagnosisApi.sln
├── .gitattributes
└── .gitignore
```

## Prerequisites

- [.NET 8 SDK](https://dotnet.microsoft.com/download)
- SQL Server (local or remote instance)
- Python 3 available on `PATH` as `python`, with the required packages:
  ```bash
  pip install tensorflow numpy pillow
  ```
- The trained model at `MedicalDiagnosisApi/MedicalAI/best_model_v2.keras`

## Getting Started

**1. Clone the repository**

```bash
git clone https://github.com/Olisaemeka-prog/BrainTumorClassificationSystem.git
cd BrainTumorClassificationSystem
```

**2. Restore dependencies**

```bash
dotnet restore MedicalDiagnosisApi.sln
```

**3. Configure the application** (see [Configuration](#configuration))

**4. Apply database migrations** (if migrations are present). This requires the `dotnet-ef` tool.

```bash
cd MedicalDiagnosisApi
dotnet ef database update
```

**5. Run the API** (from `MedicalDiagnosisApi`)

```bash
dotnet run
```

**6. Open Swagger UI** at `https://localhost:<port>/swagger` (or the URL printed in the console). Click **Authorize** and enter `Bearer <your-jwt-token>` before calling protected endpoints.

## Configuration

`appsettings.json` is intentionally left out of the repository for security reasons. Supply your connection string and JWT settings through .NET User Secrets, environment variables or a local `appsettings.json` that Git ignores.

```json
{
  "ConnectionStrings": {
    "DefaultConnection": "Server=<host>;Database=<db_name>;Trusted_Connection=True;TrustServerCertificate=True;"
  },
  "Jwt": {
    "Issuer": "<your-issuer>",
    "Audience": "<your-audience>",
    "Key": "<your-secret-signing-key>",
    "ExpiryInMinutes": "60"
  }
}
```

To use User Secrets, run these inside `MedicalDiagnosisApi`:

```bash
dotnet user-secrets init
dotnet user-secrets set "ConnectionStrings:DefaultConnection" "Server=<host>;Database=<db_name>;Trusted_Connection=True;TrustServerCertificate=True;"
dotnet user-secrets set "Jwt:Issuer" "<your-issuer>"
dotnet user-secrets set "Jwt:Audience" "<your-audience>"
dotnet user-secrets set "Jwt:Key" "<your-secret-signing-key>"
dotnet user-secrets set "Jwt:ExpiryInMinutes" "60"
```

**JWT behavior (`JwtService`)**

- **Signing algorithm:** HMAC-SHA256 using `Jwt:Key`
- **Claims:** `ClaimTypes.NameIdentifier` (`user.Id`) and `ClaimTypes.Email` (`user.Email`)
- **Expiration:** `DateTime.Now.AddMinutes(Convert.ToDouble(_config["Jwt:ExpiryInMinutes"]))`

## API Endpoints

| Method | Endpoint | Auth required | Purpose |
|---|---|---|---|
| POST | `/api/Auth/register` | No | Create an account |
| POST | `/api/Auth/login` | No | Obtain a JWT |
| POST | `/api/Diagnostic/predict` | Yes | Classify an MRI image |

**Register** (`application/json`)

```json
{ "fullName": "...", "email": "...", "password": "..." }
```

Returns `200 OK` (`"User registered successfully."`) or `400 Bad Request` with Identity validation errors.

**Login** (`application/json`)

```json
{ "email": "...", "password": "..." }
```

Returns `200 OK` with `{ "token": "<jwt>" }` or `401 Unauthorized` (`"Invalid credentials."`).

**Predict** (`multipart/form-data`, form field `Image`)

Send the header `Authorization: Bearer <token>`.

```bash
curl -X POST "https://localhost:<port>/api/Diagnostic/predict" \
  -H "Authorization: Bearer <your-jwt-token>" \
  -F "Image=@/path/to/mri_image.jpg"
```

The API then:

1. Saves the image as `<guid>_<filename>` in `wwwroot/uploads/` (or `uploads/` if `WebRootPath` is null).
2. Runs `python Scripts/predict.py <imagePath> <modelPath>`.
3. Deserializes the JSON output into `PredictionResponseDto`.
4. Saves a `PredictionLog` (`UserId`, `ImagePath`, `PredictedClass`, `ConfidenceScore`, `PredictionDate`) through `ApplicationDbContext`.
5. Returns `200 OK` with `ImagePath` and `PredictionDate` populated.

## Model and Inference

- **Architecture:** EfficientNetV2S
- **Classes:** Glioma, Meningioma, No Tumor, Pituitary
- **Preprocessing:** images are converted to RGB, resized to 224×224 and expanded to shape `(1, 224, 224, 3)`. Pixel values are **not** divided by 255.

`predict.py` writes its result to stdout in this format:

```json
{
  "prediction": "Glioma",
  "confidence": 98.42
}
```

## Operational Notes

- **Performance:** starting a Python process per request adds cold-start and memory overhead. For higher concurrency, consider worker pooling, a queue or a dedicated inference service.
- **File storage:** uploaded MRI files are stored on local disk, so plan backups, cleanup and authorization checks for production deployments.
