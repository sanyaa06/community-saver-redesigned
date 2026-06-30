# 🚀 Google Cloud Run Production Deployment Guide

This document describes how to deploy the **Community Saver** full-stack web application to **Google Cloud Run** using our single container setup. 

---

## 🏗️ Deployment Architecture

In production, the application runs as a single self-contained Docker container:
1. **Frontend**: React (Vite) gets built into static assets inside `/dist`.
2. **Backend**: Express (`server.ts`) gets bundled by `esbuild` into a single Node.js script (`/dist/server.cjs`).
3. **Serving**: At runtime, Node.js serves the Express server which proxies API routes (`/api/*`), handles static asset requests (`/assets/*`), and falls back to `/dist/index.html` for client-side React SPA routing.
4. **Ingress**: Google Cloud Run handles HTTPS traffic, routes incoming requests to port `3000` (which matches our Express listener configuration), and provides auto-scaling from 0 to many instances.

---

## 📦 Container Configuration Files

We have prepared the following files at the root of the workspace to configure the deployment:

### 1. `Dockerfile`
A multi-stage, high-performance production build:
- **Build Stage**: Uses Node 20-alpine to install both development and runtime dependencies, runs `npm run build` to build client assets and bundle server code, and then runs `npm prune --production` to slim down `node_modules`.
- **Runtime Stage**: Copies over only compiled files (`dist/`), production dependencies (`node_modules`), package manifests, and initial database directories (`data/`). Binds to `0.0.0.0:3000` for high performance.

### 2. `.dockerignore`
Excludes large files, local node folders, local lock files, cache, and secrets:
```ignore
node_modules
dist
build
coverage
.git
.github
.DS_Store
*.log
.env
.env.local
.env.*.local
db.json
uploads
```

---

## 🔒 Production Environment Variables

Ensure the following environment variables are supplied to your Cloud Run Service:

| Variable Name | Description | Recommended / Default Value |
| :--- | :--- | :--- |
| `NODE_ENV` | Sets execution mode to production | `production` |
| `PORT` | Container target listening port | `3000` |
| `GEMINI_API_KEY` | **Secret** - Google Gemini API Key | *Provide your secret key* |
| `JWT_SECRET` | **Secret** - Secure key for signing citizen authentication tokens | *A cryptographically secure random string* |

---

## 🛠️ Step-by-Step Deployment Instructions

Follow these instructions to deploy to Google Cloud.

### Prerequisites
1. Install the [Google Cloud SDK (gcloud CLI)](https://cloud.google.com/sdk/docs/install) on your local machine.
2. Ensure you have a Google Cloud Project with billing enabled.
3. Enable the required Google Cloud APIs:
   ```bash
   gcloud services enable run.googleapis.com containerregistry.googleapis.com artifactregistry.googleapis.com
   ```

---

### Option A: Deploy Directly via `gcloud` CLI (Recommended)

Run this command from the root directory of your workspace. It will build your container image using **Google Cloud Build** (meaning you don't even need Docker installed locally) and deploy it straight to Cloud Run:

```bash
gcloud run deploy community-saver \
  --source . \
  --platform managed \
  --region us-central1 \
  --allow-unauthenticated \
  --port 3000 \
  --set-env-vars NODE_ENV=production \
  --set-env-vars JWT_SECRET=YOUR_SECURE_JWT_RANDOM_KEY \
  --set-env-vars GEMINI_API_KEY=YOUR_GEMINI_API_KEY_HERE
```

*Note: Replace `us-central1` with your desired deployment region, and provide actual values for `JWT_SECRET` and `GEMINI_API_KEY`.*

---

### Option B: Build and Push Docker Image Manually

If you prefer to build the Docker image locally and push it to Google Artifact Registry:

#### 1. Create an Artifact Registry Repository
```bash
gcloud artifacts repositories create community-saver-repo \
    --repository-format=docker \
    --location=us-central1 \
    --description="Docker repository for Community Saver Hub"
```

#### 2. Configure Docker Authentication
```bash
gcloud auth configure-docker us-central1-docker.pkg.dev
```

#### 3. Build the Image locally
```bash
docker build -t us-central1-docker.pkg.dev/[PROJECT_ID]/community-saver-repo/app:latest .
```

#### 4. Push the Image to Artifact Registry
```bash
docker push us-central1-docker.pkg.dev/[PROJECT_ID]/community-saver-repo/app:latest
```

#### 5. Deploy Image to Cloud Run
```bash
gcloud run deploy community-saver \
    --image us-central1-docker.pkg.dev/[PROJECT_ID]/community-saver-repo/app:latest \
    --region us-central1 \
    --platform managed \
    --allow-unauthenticated \
    --port 3000 \
    --set-env-vars NODE_ENV=production,JWT_SECRET=YOUR_SECURE_JWT_RANDOM_KEY,GEMINI_API_KEY=YOUR_GEMINI_API_KEY_HERE
```

---

## 🔍 Verification & Health Checks

Once the deployment completes, Cloud Run will print a **Service URL** (e.g., `https://community-saver-xxxxx-uc.a.run.app`).

You can verify that the service is running and healthy:
- **Global Health Check**: Request the `/health` endpoint to verify express is up:
  ```bash
  curl https://[YOUR_SERVICE_URL]/health
  ```
  Expected Response:
  ```json
  {"status":"healthy","timestamp":"2026-06-30T...Z"}
  ```
- **API Health Check**: Request the `/api/health` endpoint:
  ```bash
  curl https://[YOUR_SERVICE_URL]/api/health
  ```
  Expected Response:
  ```json
  {"status":"healthy","timestamp":"2026-06-30T...Z"}
  ```

---

## 🔒 Security Best Practices
For production, it is highly recommended to retrieve your secret keys (like `GEMINI_API_KEY` and `JWT_SECRET`) from **Google Secret Manager** instead of writing them raw in clear text inside your deployment scripts:
1. Store keys in **Google Secret Manager**.
2. Grant the Cloud Run service account access to those secrets.
3. Bind secrets directly to environment variables when deploying the Cloud Run service.
