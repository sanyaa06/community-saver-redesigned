# Community Saver — Production Architecture & Folder Structure

This document outlines the professional, production-ready, highly scalable, and modular directory structure for **Community Saver**, a full-stack, AI-powered community issue reporting platform.

---

## 🏗️ Platform Architectural Directory Tree

```
community-saver/
├── .github/
│   └── workflows/
│       ├── ci-cd.yml          # CI/CD pipeline for linting, testing, and multi-image Docker builds
│       └── stale.yml          # GitHub Actions workflow to manage stale issues/PRs
├── .env.example               # Template for environment variables (DB, Cloudinary, Gemini, JWT, Maps, etc.)
├── .gitignore                 # Excludes node_modules, build artifacts, and secret keys
├── docker-compose.yml         # Defines multi-container application services (Frontend, Backend, MongoDB, Redis)
├── Dockerfile.backend         # Production Docker file for Node.js Express server
├── Dockerfile.frontend        # Production multi-stage Docker file for React Vite client using Nginx
├── README.md                  # Main developer guide and platform documentation
├── package.json               # Root monorepo workspace configuration (npm workspaces)
├── tsconfig.json              # Base TypeScript configuration for the project
├── api-docs/
│   ├── openapi.yaml           # OpenAPI 3.0 specification file for backend API endpoints
│   └── postman_collection.json # Ready-to-import Postman collection for manual API testing
├── scripts/
│   ├── db-seed.ts             # Script to seed database with sample citizen reports and departments
│   ├── backup-db.sh           # Shell script for automated daily MongoDB backups to cloud storage
│   └── run-cron.ts            # Helper script to execute and debug scheduled cron jobs manually
├── tests/
│   ├── unit/                  # General unit tests (utils, helpers, standalone logic)
│   ├── integration/           # Integration tests for server-database flows and API endpoints
│   └── e2e/                   # Cypress or Playwright end-to-end tests for citizen/admin flows
│
├── server/                    # Node.js + Express Backend Root
│   ├── tsconfig.json          # Server-specific TypeScript configuration
│   ├── package.json           # Backend package dependencies and scripts
│   ├── src/
│   │   ├── index.ts           # Backend entry point, initializes Express and establishes DB connection
│   │   ├── config/            # Server configuration (DB connection, cloudinary, keys)
│   │   │   ├── db.ts          # MongoDB/Mongoose connection pooling logic
│   │   │   ├── cloudinary.ts  # Cloudinary SDK configuration for media uploads
│   │   │   └── redis.ts       # Redis client configuration for caching and queue management
│   │   ├── controllers/       # Handles incoming HTTP requests and structures HTTP responses
│   │   │   ├── auth.controller.ts        # Handles registration, login, JWT issuance, and MFA
│   │   │   ├── report.controller.ts      # Multi-media issue report submission, updates, and details
│   │   │   ├── admin.controller.ts       # Admin actions, category management, dashboard metrics
│   │   │   └── chat.controller.ts        # Interactive AI chatbot sessions for citizen queries
│   │   ├── routes/            # Maps HTTP endpoints to specific controller methods
│   │   │   ├── index.ts       # Main router aggregator registering sub-routers
│   │   │   ├── auth.routes.ts # /api/v1/auth routes (signup, login, logout)
│   │   │   ├── report.routes.ts # /api/v1/reports routes (submit, fetch, verify)
│   │   │   └── admin.routes.ts # /api/v1/admin routes (SLA management, users)
│   │   ├── models/            # Mongoose Schemas representing MongoDB collections
│   │   │   ├── user.model.ts   # User profile (Citizen, Admin, Dept Officer, MFA settings)
│   │   │   ├── report.model.ts # Complete report record (location, media, severity, status, routing)
│   │   │   ├── comment.model.ts # Comments and updates on specific reports
│   │   │   └── log.model.ts    # Audit logs for system actions and SLA state changes
│   │   ├── services/          # Pure business logic separating controllers from raw DB access
│   │   │   ├── user.service.ts   # Core registration, password hashing, and token lookup
│   │   │   ├── report.service.ts # Core business logic for report submission and duplication checks
│   │   │   ├── storage.service.ts # Media processing, upload to Cloudinary, and deletion
│   │   │   └── notification.service.ts # Coordinates email, SMS, push, and in-app updates
│   │   ├── middleware/        # Intercepts requests for authentication, logging, and error handling
│   │   │   ├── auth.middleware.ts  # Decodes JWTs, checks roles, and populates req.user
│   │   │   ├── error.middleware.ts # Global Express error-handling middleware returning standard JSON
│   │   │   ├── upload.middleware.ts # Configures Multer to handle disk-based media staging
│   │   │   └── rate-limiter.middleware.ts # Standard rate-limiting to prevent DDoS and API key abuse
│   │   ├── validators/        # Request body schema validations (Joi or Zod definitions)
│   │   │   ├── auth.validator.ts   # Validator schemas for authentication requests
│   │   │   └── report.validator.ts # Validator schemas for submitting and editing issue reports
│   │   ├── utils/             # Helper modules and stateless helper functions
│   │   │   ├── geo.utils.ts        # Geospatial distance calculations and bounding box operations
│   │   │   └── logger.ts           # Structured logging utility utilizing Winston/Morgan
│   │   ├── socket/            # Real-time WebSocket connection handling via Socket.io
│   │   │   ├── index.ts            # Bootstraps socket server, manages socket namespaces
│   │   │   └── handlers.ts         # Handles custom socket events (real-time report updates, chat)
│   │   ├── cron/              # Automated scheduled jobs
│   │   │   ├── index.ts            # Schedules cron jobs via node-cron or Agenda
│   │   │   └── jobs/
│   │   │       ├── sla-check.ts    # Runs hourly to flag reports approaching SLA breach thresholds
│   │   │       └── db-cleanup.ts   # Runs weekly to purge temporary uploads and logs
│   │   └── ai/                # Dedicated AI Processing Core Module
│   │       ├── client.ts           # Initializes Google Gen AI / OpenAI SDK clients securely
│   │       ├── prompts/            # Central storage for structured model prompts and system guidance
│   │       │   ├── vision-prompts.json   # Prompts for visual feature extraction from pothole/rubbish images
│   │       │   └── routing-prompts.json  # Prompts for contextual department assignment suggestions
│   │       ├── vision/             # AI processing of media attachments
│   │       │   ├── image-analyzer.ts # Extracts metadata, tags, and verifies issue authenticity from photos
│   │       │   └── voice-transcribe.ts # Processes citizen audio reports into text using Gemini Audio / Whisper
│   │       ├── routing/            # Smart routing of issues
│   │       │   └── smart-router.ts # Natural Language Processing to classify issues and direct to proper departments
│   │       ├── prediction/         # Predictive modeling engines
│   │       │   ├── severity-predictor.ts # Predicts priority/urgency based on multimodal inputs
│   │       │   ├── duplicate-detector.ts # Semantic/vector search across existing reports for duplicates
│   │       │   └── hotspot-analyzer.ts   # Spatial clustering analysis for forecasting future systemic issues
│   │       └── reports/            # Automated summary generator engines
│   │           └── summary-generator.ts # Aggregates regional performance logs and generates executive summaries
│
└── src/                       # React + Vite Frontend Root (located in project root for local dev preview)
    ├── main.tsx               # Frontend entry point, renders App inside root div
    ├── App.tsx                # Application shell, registers React Router and Context Providers
    ├── index.css              # Global Tailwind style definitions and custom CSS variables
    ├── assets/                # Static public assets
    │   ├── images/            # Platform logos, default avatars, empty-state illustrations
    │   └── fonts/             # Custom font assets (e.g., Space Grotesk, JetBrains Mono)
    ├── components/            # Reusable, modular presentational and interactive UI blocks
    │   ├── common/            # Agnostic utility components
    │   │   ├── Button.tsx     # Standard customized button component with variants
    │   │   ├── Input.tsx      # Standard styled input field with validation feedback
    │   │   └── Spinner.tsx    # Standard aesthetic loading indicators
    │   ├── dashboard/         # Dashboard specific widgets and layout cards
    │   │   ├── IssuesMap.tsx  # Dynamic interactive map rendering geolocation coordinates
    │   │   ├── StatsWidget.tsx # Metric cards showing issue states (Pending, Resolved, SLA Breached)
    │   │   └── AIAnalysisPanel.tsx # Side-sheet highlighting AI severity and routing logic
    │   ├── chat/              # Chatbot components
    │   │   └── AIChatbot.tsx  # Immersive drawer floating overlay containing the interactive AI bot
    │   └── forms/             # Citizen report interaction forms
    │       ├── FileUploadZone.tsx # Drag-and-drop media input stage with file-type checks
    │       └── ReportIssueForm.tsx # Multistep form containing location picker, voice logger, and text inputs
    ├── layouts/               # High-level page structures and persistent chrome
    │   ├── MainLayout.tsx     # Common layout containing standard header, nav rail, and footer
    │   └── AdminLayout.tsx    # Extended sidebar dashboard with admin controls and alerts
    ├── pages/                 # Full screen view components bound directly to application routes
    │   ├── HomePage.tsx       # Landing experience for citizens highlighting regional summaries
    │   ├── ReportIssuePage.tsx # Standard multistep issue submission wizard
    │   ├── FeedPage.tsx       # Dynamic card listing with pagination, sorting, and tag filters
    │   ├── IssueDetailPage.tsx # Comprehensive view displaying description, comments, maps, and AI insights
    │   ├── DashboardPage.tsx  # Deep metrics page with charts, status boards, and live notifications
    │   └── NotFoundPage.tsx   # 404 error visual screen with redirect triggers
    ├── hooks/                 # Custom reusable React hooks for encapsulated state/effects
    │   ├── useAuth.ts         # Accesses authentication context state and actions (login/logout)
    │   ├── useReports.ts      # Abstracts reporting API calls, caching state, and mutation triggers
    │   └── useGeolocation.ts  # Accesses browser geolocation safely with fallback configurations
    ├── context/               # React Context Providers for global state synchronization
    │   ├── AuthContext.tsx    # Manages global user authentication state, tokens, and verification
    │   └── SocketContext.tsx  # Handles persistent WebSocket connections and live event subscriptions
    ├── services/              # API communications client wrappers
    │   ├── api.client.ts      # Configures base Axios instance, interceptors, and default headers
    │   ├── auth.service.ts    # Authentication API requests (login, register, token refresh)
    │   └── report.service.ts  # Issue reports API requests (fetch, post, comment, verify)
    ├── utils/                 # General pure utility functions
    │   ├── formatters.ts      # Date, currency, string truncations, and local timezone formats
    │   └── maps.utils.ts      # Custom cluster managers, custom marker styles, and map calculations
    ├── constants/             # Immutable global reference data structures
    │   ├── roles.ts           # Defines application user role privileges (CITIZEN, STAFF, ADMIN)
    │   └── issueTypes.ts      # Predefined infrastructure issue lists, SLA windows, and colors
    └── types/                 # Shared TypeScript interfaces and type assertions
        ├── index.ts           # Main types aggregator
        ├── user.types.ts      # Models the structure of User objects
        └── report.types.ts    # Models the structure of Report, Comments, and AI Analysis schemas
```

---

## 🧭 In-Depth Architectural Directory Breakdown

### 🌍 1. Root & Infrastructure Module
Contains top-level system, Docker, CI/CD, and dependency coordination.

- **`.github/workflows/`**: Handles deployment pipelines.
  - `ci-cd.yml`: Triggers on pull requests and commits to main. Validates TypeScript builds, runs lint and unit test suites, builds multi-stage production Docker containers for frontend and backend, and deploys them to registry targets.
- **`api-docs/`**: Holds API specification and discovery assets.
  - `openapi.yaml`: Complete OpenAPI 3.0 descriptor detailing exact API payload contracts, parameters, authentication rules, and schema specs for both public and private routes.
- **`docker-compose.yml`**: Provisions developer-aligned local development containers. Spins up local Node/Express backend, frontend React assets served via Vite, a localized MongoDB database instance, and a Redis cluster for task caching and Socket orchestration.
- **`Dockerfile.backend`**: Employs a slim Node alpine image. Coordinates multi-stage builds (compilation via TypeScript then copy-step of bare essentials to final runtime container) to ensure lightweight, optimized production deployment.
- **`Dockerfile.frontend`**: Compiles the React + Vite bundle, then injects the compiled static directory into an optimized Alpine Nginx server configured for proper SPA routing fallbacks.
- **`scripts/`**: DevOps and database maintenance utilities.
  - `db-seed.ts`: Generates realistic mock citizens, city departments (e.g., Sanitation, Roads, Water & Power), and seeded reports to prepare local sandboxes immediately.

---

### 🖥️ 2. Frontend Module (`/src/`)
Contains the user interface structure following a clean Separation of Concerns (SoC) methodology.

- **`assets/`**: Un-compiled static images, SVGs, and web fonts. Separates visual resources from operational logic.
- **`components/`**: Modular presentation elements structured by system context.
  - `common/`: Completely stateless, generic design system items (e.g., Buttons, Inputs, Spinners) allowing styling changes to cascade application-wide easily.
  - `dashboard/`: Layout widgets specific to the reporter dashboard, including custom Recharts metrics, dynamic map canvases, and interactive AI panels.
  - `chat/`: Coordinates the floating conversational AI Assistant workspace UI.
- **`layouts/`**: Outlines visual persistent wireframes (Main application framework vs Admin/Department officer interfaces with persistent control bars and side navigation boards).
- **`pages/`**: Cohesive full-view structures linked to specific client route parameters. They fetch and stream data downstream through custom services and layout slots.
- **`hooks/`**: Clean React abstract hooks (e.g., `useAuth`, `useReports`, `useGeolocation`) which wrap raw states and asynchronous logic into simple functional declarations.
- **`context/`**: Standard React Context triggers representing persistent global singletons (e.g., `AuthContext` to hold sessions and JWT, `SocketContext` to coordinate persistent web sockets).
- **`services/`**: Structured client-side abstraction layer. Isolates fetch/Axios requests away from components. Establishes global error handling interceptors and manages header injects.
- **`types/`**: Centrally governed TypeScript contracts ensuring type-safety across layouts, interfaces, APIs, and data models.

---

### ⚙️ 3. Backend Module (`/server/`)
Implements a layered Controller-Service-Model architecture to cleanly divide network transport, business logic, and database schemas.

- **`config/`**: Connects to and abstracts cloud infrastructure clients (Cloudinary, MongoDB Mongoose, and Redis memory stores).
- **`controllers/`**: Coordinates Express transportation boundaries. Validates body inputs, maps requests to the business logic service layer, and shapes the returned JSON responses.
- **`routes/`**: Registers endpoints cleanly, mounting them alongside specific authentication, role-based access, and rate-limiting middleware.
- **`models/`**: Declares rigorous Mongoose database schemas matching the underlying MongoDB storage collections, establishing critical indexes for geo-queries and quick-search queries.
- **`services/`**: Pure business services containing the system's operational core (e.g., computing duplicate probabilities, managing media streams, generating department reports, orchestrating verification steps).
- **`middleware/`**: Cross-cutting concern handlers that execute during the Express request-response cycle. Isolates authentication decoders, global JSON error engines, Multer media parsing, and security headers.
- **`validators/`**: Rigorous schema payload validation classes (using Zod/Joi) that validate incoming REST request bodies before executing database or memory-heavy service flows.
- **`socket/`**: Real-time integration server. Keeps administrators and staff in constant synchronicity with citizen reports via active bi-directional WebSocket connections.
- **`cron/`**: Cron-based daemon jobs handling system maintenance (checking SLAs approaching expiration limits, performing automatic reports, and general table maintenance).

---

### 🧠 4. Dedicated AI Module (`/server/src/ai/`)
Encapsulates all intelligent pipelines into specialized, deterministic services. This design decouples third-party API SDK updates (Gemini/OpenAI) from normal backend business workflows.

- **`client.ts`**: Safely sets up AI engine client instances, injecting secret API keys lazily and establishing strict rate limits and retry configurations.
- **`prompts/`**: Houses structured JSON system prompts and templates. Separating prompts from operational code ensures prompt iterations don't trigger server redeployments or regressions.
- **`vision/`**: Multi-media AI pipelines. Handles OCR extraction, visual verification (flagging spam/memes), image categorization, and voice transcription for hands-free report submissions.
- **`routing/`**: Intelligent dispatching logic. Leverages semantic embedding and classification models to match issue descriptions against department charters.
- **`prediction/`**: Houses predictive engines:
  - `severity-predictor.ts`: Weighs reports (injury risk, school proximity, affected residents count) to establish a deterministic priority matrix.
  - `duplicate-detector.ts`: Conducts vector similarity search against active issues within a spatial radius to flag duplicate report submissions immediately.
  - `hotspot-analyzer.ts`: Performs spatial cluster indexing (e.g., DBSCAN or density grid mapping) to predict future high-probability issue epicenters.
- **`reports/`**: Formulates executive performance reporting, synthesizing structured databases into easily digestible action summaries for regional officers.
