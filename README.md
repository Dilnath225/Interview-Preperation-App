# 🎯 AI Mentor – Intelligent Interview Preparation & Assessment Ecosystem

<p align="center">
  <img src="https://img.shields.io/badge/React_Native-Expo_SDK_58-000020?style=for-the-badge&logo=expo&logoColor=white" />
  <img src="https://img.shields.io/badge/Backend-Node.js_&_Express-339933?style=for-the-badge&logo=nodedotjs&logoColor=white" />
  <img src="https://img.shields.io/badge/Language-TypeScript-3178C6?style=for-the-badge&logo=typescript&logoColor=white" />
  <img src="https://img.shields.io/badge/AI_Microservice-Python_FastAPI-009688?style=for-the-badge&logo=fastapi&logoColor=white" />
  <img src="https://img.shields.io/badge/Database-PostgreSQL_Supabase-3ECF8E?style=for-the-badge&logo=supabase&logoColor=white" />
  <img src="https://img.shields.io/badge/Vector_DB-ChromaDB-FF6600?style=for-the-badge" />
</p>

---

## 📌 Overview

**AI Mentor** is an all-in-one, intelligent career readiness and interview preparation platform built for software engineering students and tech job seekers. It simulates high-stakes technical, behavioral, and system design interviews through **real-time AI feedback**, **camera gaze tracking**, **automated code execution**, and **deep ATS resume diagnostics**.

---

## 🏗️ System Architecture

The project is structured as a scalable, production-ready **Microservices Architecture**:

```
Interview-Preperation-App/
├── frontend/          # React Native (Expo SDK 58) Mobile & Web Client
├── backend/           # Node.js + Express + TypeScript + Prisma ORM + Socket.io + Prometheus /metrics
├── ML-model/          # Python FastAPI + ChromaDB (RAG) + OpenCV + Gemini + Prometheus /metrics
├── admin-portal/      # Vite + React 19 + Tailwind + Leaflet Live Operations Portal
├── terraform/         # Google Cloud Run Infrastructure as Code (IaC)
├── monitoring/        # Prometheus, Grafana, Alertmanager, Node Exporter & cAdvisor
├── k8s/               # Kubernetes Deployment & Monitoring Manifests (k8s/monitoring/)
└── docker-compose.yml # Complete Multi-container Orchestration
```

```mermaid
graph TD
    User([User Device - iOS / Android / Web]) <-->|HTTPS / REST| Frontend[React Native / Expo Frontend]
    Frontend <-->|REST API / JWT| Backend[Node.js + Express Backend]
    Backend <-->|Prisma ORM| Database[(Supabase Cloud PostgreSQL)]
    Frontend <-->|Frame Stream / Video| ML[Python FastAPI ML Microservice]
    Backend <-->|Internal API| ML
    ML <-->|Vector Retrieval| Chroma[(ChromaDB Vector Store)]
    ML <-->|LLM Inference| Gemini[Google Gemini Gen-AI]
```

---

## ✨ Core Features

### 1. 🎙️ AI Mock Interviewer with Real-Time Gaze Tracking
* Conducts real-time **Technical**, **Behavioral (STAR method)**, and **System Design** interviews.
* **Camera Gaze Detection:** Uses OpenCV and computer vision to analyze eye contact, candidate focus, and confidence in real-time.
* Evaluates candidate answers using **Google Gemini** with structured scores for clarity, depth, and relevance.

### 2. 💻 Interactive Coding Sandbox & Automated Judge
* In-app code editor supporting multiple programming languages (TypeScript, JavaScript, Python).
* Executes code against hidden test cases with timeout protection, stdout capturing, and memory benchmarking.
* Provides automated feedback on Time and Space Complexity ($O(n)$, $O(1)$) along with optimal solutions.

### 3. 📄 ATS Resume Diagnostic & Keyword Optimizer
* In-depth parsing of resume documents (PDF / Text).
* Evaluates **ATS Compatibility Score**, **Impact Scoring**, and **Formatting Readiness**.
* **Keyword Gap Analysis:** Compares candidate resumes against target job descriptions (e.g., Full Stack Developer, DevOps Engineer) to recommend critical missing keywords.

### 4. 🧠 RAG-Augmented AI Career Coach (Retrieval-Augmented Generation)
* 24/7 interactive chat mentor backed by an indexed knowledge base of technical topics, interview guides, and coding patterns.
* Utilizes **Sentence-Transformers** embeddings and **ChromaDB** semantic vector search to provide verified, hallucination-free advice.

### 5. 🏆 Leadership & Behavioral Assessment (MCQ)
* Curated multiple-choice assessments modeled after **FAANG & Amazon Leadership Principles** to prepare candidates for culture-fit rounds.

---

## 🛠️ Tech Stack

| Domain | Technology | Purpose |
| :--- | :--- | :--- |
| **Frontend** | React Native (Expo SDK 58), Expo Router, TypeScript | Cross-platform mobile (iOS, Android) and responsive web UI |
| **Admin Portal** | Vite, React 19, Tailwind CSS, Leaflet, Zustand | Real-time Operations Command Center & live telemetry map |
| **Core Backend** | Node.js, Express, TypeScript, Socket.io | REST API, JWT auth, WebSocket telemetry, automated email notifications |
| **ORM & DB** | Prisma ORM, PostgreSQL (Supabase Cloud) | Type-safe queries, migration management, relational data |
| **AI / ML Service** | Python 3.11, FastAPI, Uvicorn | High-performance asynchronous AI microservice |
| **Vector DB** | ChromaDB, Sentence-Transformers (`all-MiniLM-L6-v2`) | Embeddings storage & semantic document retrieval (RAG) |
| **LLM Engine** | Google Gemini / OpenAI | Answer evaluation, coaching feedback, ATS parsing |
| **Computer Vision** | OpenCV / MediaPipe | Real-time candidate gaze & eye-contact tracking |
| **Cloud & IaC** | Google Cloud Run, Terraform (`hashicorp/google`), Artifact Registry | Serverless production hosting & Infrastructure as Code |
| **Observability** | Prometheus, Grafana, Alertmanager, Node Exporter, cAdvisor | `/metrics` instrumentation, Golden Signals dashboards & SRE alerts |
| **DevOps & CI/CD** | Docker, Docker Compose, Kubernetes, GitHub Actions | Multi-container orchestration, CI/CD, and automated iOS `.ipa` builds |

---

## 🚀 Getting Started (Local Setup)

### Prerequisites
* **Node.js**: `v20.x` or higher
* **Python**: `3.10` or higher
* **Git**

---

### 1. Backend Setup

```bash
cd backend

# Install dependencies
npm ci

# Configure required values in backend/.env and generate the Prisma client
npm run prisma:generate

# Start development server
npm run dev
```
*Backend runs at: `http://localhost:5000`*

Only copy `backend/.env.example` when `backend/.env` does not already exist. If it exists, preserve it and review/update it manually. For development, configure both database URLs to a local or disposable database. Do not run `npm run db:migrate` against an existing Supabase database until its schema has been compared with the baseline and a verified backup exists; follow the baseline adoption steps in the runbook. Required variables include:
```env
PORT=5000
NODE_ENV=development
JWT_SECRET=replace-this-with-a-random-secret-at-least-32-characters
JWT_EXPIRES_IN=7d
DATABASE_URL="your_postgresql_supabase_connection_string"
DIRECT_URL="your_supabase_direct_or_session_pooler_url"
ML_SERVICE_URL=http://127.0.0.1:8001
UPLOADS_DIR=./uploads
SUPER_ADMIN_EMAIL=admin@example.test
```

---

### 2. Python ML Microservice Setup

```bash
cd ML-model

# Create & activate virtual environment
python -m venv venv
.\venv\Scripts\activate       # On Windows
source venv/bin/activate     # On macOS/Linux

# Install dependencies
pip install -r requirements.txt

# Run FastAPI server
python main.py
```
*ML Service runs at: `http://localhost:8001` (API Docs: `http://localhost:8001/docs`)*

#### ML Microservice Environment Variables (`ML-model/.env`):
```env
PORT=8001
HOST=0.0.0.0
GEMINI_API_KEY=your_gemini_api_key
CHROMA_HOST=localhost
CHROMA_PORT=8100
```

---

### 3. Frontend Setup

```bash
cd frontend

# Install locked dependencies
npm ci --legacy-peer-deps

# Start Metro Bundler
npx expo start -c
```
* Scan the displayed QR code with **Expo Go** (iOS / Android) or press `w` to open in your web browser.

---

### 4. Running with Docker Compose (Single Command)

To run the entire ecosystem (Postgres, ChromaDB, ML Model, Backend, Frontend) concurrently:

```bash
Copy-Item .env.example .env
# Replace the local-only placeholders before starting.
docker compose up --build -d
```

Compose refuses to start without environment-specific database credentials and a JWT secret. For Supabase setup, database baseline adoption, deployment order, backups, and sanitized staging restores, see [the operations reliability runbook](docs/operations-reliability.md).

---

## 🌐 Live Production Deployment (Google Cloud Run)

- **Web App (`ai-mentor-frontend`):** https://ai-mentor-frontend-121422847816.asia-south1.run.app
- **Core API (`ai-mentor-backend`):** Deployed privately on Google Cloud Run (`asia-south1`) — configured via `EXPO_PUBLIC_API_URL` / `VITE_API_URL`.
- **ML Microservice (`ai-mentor-ml`):** Deployed privately on Google Cloud Run (`asia-south1`) — consumed internally via `ML_SERVICE_URL`.

---

## 🏗️ Infrastructure as Code (Terraform)

The `terraform/` directory manages the live Google Cloud Run services (`ai-mentor-backend` and `ai-mentor-ml`) in `<YOUR_GCP_PROJECT_ID>` (`asia-south1`) with `deletion_protection = true` and `prevent_destroy = true`:

```bash
cd terraform
terraform init
terraform fmt -check
terraform validate
terraform plan
```

---

## 📊 Observability & Monitoring (`monitoring/` & `k8s/monitoring/`)

Both `ai-mentor-backend` (`prom-client`) and `ai-mentor-ml` (`prometheus-fastapi-instrumentator`) expose `/metrics` endpoints scraped every 15s by Prometheus, visualized in Grafana (`http://localhost:3001`), and alerted via Alertmanager:

```bash
cd monitoring
docker compose up -d
```

Kubernetes manifests are available under `k8s/monitoring/` (`kubectl apply -f k8s/monitoring/`).

---

## 🔒 Security Best Practices Implemented
* **Password Hashing:** Salted Bcrypt encryption.
* **Authentication:** Stateless, cryptographically signed JSON Web Tokens (JWT).
* **API Protection:** Integrated `helmet` headers, CORS whitelisting, and `express-rate-limit` for DDoS/brute-force prevention.
* **Sandbox Safety:** Code execution service isolated from host file system.

---

## 📄 License
This project is developed for educational and portfolio demonstration purposes. All rights reserved.
