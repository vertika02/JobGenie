# JobGenie — Project Documentation

> **Version:** 1.0  
> **Last Updated:** April 2026  
> **Author:** Rahul Sahani  

---

## Table of Contents

1. [Project Overview](#1-project-overview)
2. [Feature List](#2-feature-list)
3. [Technology Stack](#3-technology-stack)
4. [System Architecture](#4-system-architecture)
5. [Project Structure](#5-project-structure)
6. [API Reference](#6-api-reference)
7. [Data Models](#7-data-models)
8. [Environment Variables](#8-environment-variables)
9. [Running the Project Locally](#9-running-the-project-locally)

---

## 1. Project Overview

**JobGenie** is a full-stack, AI-powered job application tracker and resume builder. It helps job seekers:

- **Discover** jobs from multiple sources in one place
- **Track** their applications through a structured pipeline
- **Build** a professional resume with multiple templates
- **Optimise** their resume using AI-powered ATS analysis
- **Tailor** their resume content to specific job descriptions using Google Gemini AI
- **Receive real-time updates** on new job listings via WebSockets

The platform is designed as a monorepo with a React (Vite) frontend and a Node.js/Express backend, communicating through a REST API and a live WebSocket connection.

---

## 2. Feature List

### 2.1 Authentication & User Management

| Feature | Details |
|---|---|
| **User Registration** | Email + password sign-up with bcrypt hashing and JWT issuance |
| **User Login** | Credential validation, JWT-based session management |
| **Protected Routes** | All sensitive endpoints require a valid Bearer token |
| **Profile Management** | View and update name, email, skills, bio, and other profile fields |
| **Persistent Sessions** | JWT stored in `localStorage`; auto-injected into every API request via Axios interceptor |

### 2.2 Job Search & Discovery

| Feature | Details |
|---|---|
| **Database Job Search** | Full-text search against seeded MongoDB job listings by title, location, and type |
| **Pagination** | Server-side pagination (10 jobs/page) with Previous/Next controls |
| **Save / Unsave Jobs** | Authenticated users can bookmark jobs; saved status persists across sessions |
| **Job Detail Page** | Full job description, requirements, salary range, source link, and application URL |
| **AI Resume Tailor on Job Detail** | Context-aware button on each job listing to tailor resume to that specific JD |

### 2.3 Multi-Site Job Aggregation

| Feature | Details |
|---|---|
| **"Search All Sources" Button** | One click searches Google Jobs + Greenhouse + Lever simultaneously |
| **Google Jobs via SerpApi** | Fetches up to 10 real Google Jobs results per query |
| **Greenhouse Scraper** | Cheerio-based HTML scraper: Stripe, Notion, Linear, Figma, Airbnb |
| **Lever Scraper** | Cheerio-based HTML scraper: Vercel, Netlify, Supabase, PlanetScale |
| **Job Normaliser & Upsert** | All external results normalised to the internal Job schema; deduplicated by `externalId` or `sourceUrl`; upserted into MongoDB |
| **In-Memory Cache** | Results cached for 5 minutes (configurable via `JOB_CACHE_TTL_SECONDS`) |
| **Source Attribution** | Each job card tagged with its source (Google Jobs / Greenhouse / Lever) |
| **Live Results Panel** | Streamed results appear above the regular job list with pulsing indicator and source counts |
| **WebSocket Indicator** | Green WiFi icon = connected; grey = disconnected |

### 2.4 Real-Time Job Streaming via WebSockets

| Feature | Details |
|---|---|
| **Socket.io Server** | Integrated into the Express HTTP server; shares port 5000 |
| **`new_jobs` Events** | Backend emits batched `{ source, jobs[] }` events as each source completes |
| **Live Feed Banner** | Floating animated toast: "🔴 Live — X new jobs found · Google Jobs · Greenhouse · Lever" |
| **Auto Scroll** | "View" button scrolls back to top of results |
| **Dismiss** | Banner dismissible; results remain in the list |

### 2.5 Job Application Tracking

| Feature | Details |
|---|---|
| **Track Applications** | Log a job application with status, applied date, original URL, and notes |
| **Status Workflow** | Four statuses: Applied → In Review → Accepted → Rejected |
| **Update Status** | Change application status at any time |
| **View All Applications** | Paginated list of all tracked applications for the current user |

### 2.6 Resume Builder

| Feature | Details |
|---|---|
| **Structured Sections** | Basics, Education, Work Experience, Skills, Certifications, Languages, Projects |
| **Live Editing** | Form-based editing with instant state updates |
| **Three Templates** | **Classic** (traditional), **Modern** (bold colour header), **Minimal** (typography-focused) |
| **Template Selector** | Visual side-by-side preview of all three templates |
| **Save Resume** | Persists all content to MongoDB |

### 2.7 PDF Generation

| Feature | Details |
|---|---|
| **"Generate PDF" Button** | Converts the resume into a print-quality PDF |
| **Puppeteer Rendering** | Headless Chromium renders the HTML resume with CSS |
| **File Serving** | PDF saved to `backend/public/resumes/` and served as a static URL |
| **Auto-Open** | PDF opens in a new tab immediately after generation |
| **Template-Aware** | PDF reflects the currently selected template |

### 2.8 LaTeX Resume Export

| Feature | Details |
|---|---|
| **LaTeX Source Generation** | Backend converts resume content into a `.tex` LaTeX string |
| **LaTeX Editor** | Frontend editor component for manual LaTeX tweaking |

### 2.9 AI Resume Tailoring

| Feature | Details |
|---|---|
| **Tailored Summary Generator** | Paste a job description → Gemini rewrites your profile summary to match |
| **Context on Job Detail Page** | Available on `JobDetailsPage` via `TailorResumePanel` |
| **Gemini 2.5 Flash** | Fast, high-quality AI model |
| **Copy to Clipboard** | One-click copy of the generated text |

### 2.10 ATS Score & Insights

| Feature | Details |
|---|---|
| **ATS Score (0–100)** | AI-generated numeric compatibility score |
| **Letter Grade** | A+ through F |
| **Overall Summary** | 1–2 sentence Gemini assessment |
| **Matched Keywords** | Green chips: skills found in both resume and JD |
| **Missing Keywords** | Red chips: important JD keywords absent from resume |
| **Actionable Suggestions** | Prioritised tips (High / Medium / Low) by category |
| **SVG Score Dial** | Animated circular gauge, colour-coded (🟢 80+, 🟡 60–79, 🟠 40–59, 🔴 <40) |
| **Optional Job Description** | Works standalone or with a pasted JD for targeted analysis |
| **Resume Auto-Serialised** | Resume content converted to plain text client-side |

---

## 3. Technology Stack

### 3.1 Frontend

| Category | Technology | Version | Purpose |
|---|---|---|---|
| **Framework** | React | 18.2 | Component-based UI |
| **Language** | TypeScript | 5.2 | Type safety |
| **Build Tool** | Vite | 5.4 | Dev server + production build |
| **Routing** | React Router DOM | 6.20 | SPA routing |
| **Styling** | Tailwind CSS | 4.1 | Utility-first CSS |
| **UI Components** | Radix UI | Various | Accessible headless primitives |
| **Component Library** | Shadcn/ui | — | Pre-built Radix wrappers |
| **Animation** | Framer Motion | 10.16 | Spring animations + transitions |
| **Icons** | Lucide React | 0.294 | Icon set |
| **HTTP Client** | Axios | 1.6 | API requests + JWT interceptor |
| **WebSocket Client** | Socket.io Client | 4.8 | Real-time job streaming |
| **LaTeX Rendering** | react-latex-next + KaTeX | — | LaTeX preview |
| **Toast Notifications** | Sonner | 1.2 | User feedback |
| **Debounce** | use-debounce | 10.0 | Search input debouncing |
| **State Management** | React Context API | — | Auth + Job state |

### 3.2 Backend

| Category | Technology | Version | Purpose |
|---|---|---|---|
| **Runtime** | Node.js | 18+ | JavaScript server runtime |
| **Language** | JavaScript (CommonJS) | — | All backend code |
| **Framework** | Express | 4.18 | HTTP server + REST routing |
| **WebSockets** | Socket.io | 4.8 | Real-time bidirectional events |
| **Database ORM** | Mongoose | 7.0 | MongoDB schema + queries |
| **Authentication** | jsonwebtoken | 9.0 | Stateless JWT auth |
| **Password Hashing** | bcryptjs | 2.4 | Secure password storage |
| **AI** | @google/generative-ai | 0.24 | Google Gemini API client |
| **Web Scraping** | Cheerio | 1.2 | HTML parsing for career pages |
| **HTTP (Scraping)** | Axios | — | External page fetching + SerpApi |
| **PDF Generation** | Puppeteer | 24.8 | Headless Chromium: HTML → PDF |
| **Validation** | express-validator | 7.0 | Request body validation |
| **Rate Limiting** | express-rate-limit | 6.7 | API abuse protection |
| **Logging** | Morgan | 1.10 | HTTP request logging |
| **Environment** | dotenv | 16.0 | `.env` file loading |
| **CSV Import** | csv-parser | 3.0 | Job seeding from CSV |
| **Dev Server** | Nodemon | 2.0 | Auto-restart on file changes |

### 3.3 Database

| Technology | Details |
|---|---|
| **MongoDB Atlas** | Cloud-hosted 3-node replica set |
| **Mongoose** | Schema validation, virtuals (`id`), middleware, population |
| **Collections** | `users`, `jobs`, `jobapplications`, `resumes` |

### 3.4 External APIs & AI

| Service | Usage | Env Key |
|---|---|---|
| **Google Gemini 2.5 Flash** | Resume tailoring + ATS Score analysis | `GEMINI_API_KEY` |
| **SerpApi** | Google Jobs aggregation | `SERPAPI_KEY` |

---

## 4. System Architecture

```
┌─────────────────────────────────────────────────────────────┐
│                  FRONTEND  (Vite + React + TS)              │
│  localhost:5174                                             │
│                                                             │
│  Pages: Home · Jobs · Job Detail · Resume Builder · Profile │
│  Contexts: AuthContext · JobContext                         │
│  Hooks: useJobSearch · useJobAggregation · usePreferences   │
│  Services: api · auth · jobs · resume · ai                  │
└────────────────────┬───────────────────┬────────────────────┘
                     │ HTTP REST          │ WebSocket (ws://)
                     ▼                   ▼
┌─────────────────────────────────────────────────────────────┐
│              BACKEND  (Node.js + Express)                   │
│  localhost:5000                                             │
│                                                             │
│  /api/auth  /api/jobs  /api/resumes                         │
│  /api/ai    /api/applications  /api/aggregate               │
│                                                             │
│  Services:                                                  │
│  ├── ai.service.js          Gemini: tailor + ATS            │
│  ├── serpapi.service.js     Google Jobs via SerpApi         │
│  ├── scraper.service.js     Greenhouse + Lever scraping     │
│  ├── jobNormalizer.service  Dedup + MongoDB upsert          │
│  └── cache.service.js       In-memory TTL cache             │
│                                                             │
│  Socket.io → emits: new_jobs                                │
└──────────────────────┬──────────────────────────────────────┘
                       │
         ┌─────────────┼────────────┐
         ▼             ▼            ▼
      MongoDB       Gemini       SerpApi
      Atlas         2.5 Flash    (Google Jobs)
```

---

## 5. Project Structure

```
JobGenie/
├── src/                          # Frontend source
│   ├── App.tsx                   # Root router
│   ├── pages/
│   │   ├── HomePage.tsx
│   │   ├── JobSearchPage.tsx     # Search + aggregation
│   │   ├── JobDetailsPage.tsx    # Job view + AI tailor
│   │   ├── LatexResumePage.tsx   # Resume builder host
│   │   ├── ProfilePage.tsx
│   │   ├── LoginPage.tsx
│   │   └── RegisterPage.tsx
│   ├── components/
│   │   ├── jobs/
│   │   │   ├── JobList.tsx
│   │   │   ├── JobCard.tsx
│   │   │   ├── TailorResumePanel.tsx
│   │   │   └── LiveJobFeed.tsx       # WebSocket banner
│   │   ├── resume/
│   │   │   ├── ResumeBuilder.tsx
│   │   │   ├── TemplateSelector.tsx
│   │   │   ├── LatexEditor.tsx
│   │   │   └── AtsScoreModal.tsx     # ATS Score & Insights
│   │   └── ui/                       # Shadcn/Radix primitives
│   ├── context/
│   │   ├── AuthContext.tsx
│   │   └── JobContext.tsx
│   ├── hooks/
│   │   ├── useJobs.ts
│   │   ├── useJobAggregation.ts
│   │   └── usePreferences.ts
│   ├── services/
│   │   ├── api.ts
│   │   ├── auth.ts
│   │   ├── jobs.ts
│   │   ├── resume.ts
│   │   └── ai.ts
│   └── types/
│       ├── job.ts
│       ├── resume.ts
│       └── ats.ts
│
├── backend/
│   ├── .env
│   └── src/
│       ├── app.js                    # Entry + Socket.io setup
│       ├── config/db.js
│       ├── models/
│       │   ├── user.model.js
│       │   ├── job.model.js
│       │   ├── jobApplication.model.js
│       │   └── resume.model.js
│       ├── controllers/
│       │   ├── auth.controller.js
│       │   ├── job.controller.js
│       │   ├── resume.controller.js
│       │   └── aggregate.controller.js
│       ├── routes/
│       │   ├── auth.routes.js
│       │   ├── job.routes.js
│       │   ├── resume.routes.js
│       │   ├── ai.routes.js
│       │   ├── jobApplication.routes.js
│       │   └── aggregate.routes.js
│       ├── services/
│       │   ├── ai.service.js
│       │   ├── serpapi.service.js
│       │   ├── scraper.service.js
│       │   ├── jobNormalizer.service.js
│       │   └── cache.service.js
│       ├── middleware/
│       │   ├── auth.middleware.js
│       │   └── validate.middleware.js
│       ├── seeds/
│       └── public/
│           ├── resumes/              # Generated PDFs
│           └── templates/
│               └── template-styles.css
│
├── DOCUMENTATION.md              # This file
├── package.json
├── tsconfig.json
└── vite.config.ts
```

---

## 6. API Reference

### Authentication — `/api/auth`

| Method | Endpoint | Auth | Description |
|---|---|---|---|
| `POST` | `/api/auth/register` | ❌ | Register a new user |
| `POST` | `/api/auth/login` | ❌ | Login + receive JWT |
| `GET` | `/api/auth/profile` | ✅ JWT | Get current user profile |
| `PUT` | `/api/auth/profile` | ✅ JWT | Update user profile |

### Jobs — `/api/jobs`

| Method | Endpoint | Auth | Description |
|---|---|---|---|
| `GET` | `/api/jobs` | ❌ | Search jobs (query, location, type, page) |
| `GET` | `/api/jobs/:id` | ❌ | Get a single job |
| `POST` | `/api/jobs` | ✅ JWT | Create a job listing |
| `PUT` | `/api/jobs/:id` | ✅ JWT | Update a job listing |
| `DELETE` | `/api/jobs/:id` | ✅ JWT | Delete a job listing |
| `POST` | `/api/jobs/:id/save` | ✅ JWT | Save a job |
| `DELETE` | `/api/jobs/:id/save` | ✅ JWT | Unsave a job |
| `GET` | `/api/jobs/saved/list` | ✅ JWT | Get all saved jobs |

### Aggregation — `/api/aggregate`

| Method | Endpoint | Auth | Description |
|---|---|---|---|
| `POST` | `/api/aggregate/search` | ❌ | Aggregate from SerpApi + scrapers |
| `GET` | `/api/aggregate/cache-stats` | ❌ | View cache state (dev) |
| `DELETE` | `/api/aggregate/cache` | ❌ | Clear cache (dev) |

### Resumes — `/api/resumes`

| Method | Endpoint | Auth | Description |
|---|---|---|---|
| `GET` | `/api/resumes/:userId` | ✅ JWT | Get resume by user ID |
| `PUT` | `/api/resumes/:resumeId` | ✅ JWT | Update resume content |
| `PUT` | `/api/resumes/:resumeId/template` | ✅ JWT | Change selected template |
| `POST` | `/api/resumes/:resumeId/latex` | ✅ JWT | Generate PDF + LaTeX source |

### AI — `/api/ai`

| Method | Endpoint | Auth | Description |
|---|---|---|---|
| `POST` | `/api/ai/tailor` | ✅ JWT | Tailor profile summary to a job description |
| `POST` | `/api/ai/ats-score` | ✅ JWT | Full ATS analysis: score, grade, keywords, suggestions |

### Applications — `/api/applications`

| Method | Endpoint | Auth | Description |
|---|---|---|---|
| `GET` | `/api/applications` | ✅ JWT | Get all applications for the current user |
| `POST` | `/api/applications` | ✅ JWT | Track a new application |
| `PUT` | `/api/applications/:id/status` | ✅ JWT | Update application status |

---

## 7. Data Models

### User
```
_id, name, email, password (bcrypt), bio, skills[],
savedJobs[] (ref: Job), createdAt
```

### Job
```
_id, title, company, location, description,
requirements[], type (Full Time / Part Time / Contract / Internship),
experience { min, max }, salary { min, max, currency },
skills[], status (active / closed / draft),
sourceUrl, source,
externalId (sparse index — for aggregated jobs),
isAggregated (Boolean),
postedBy (ref: User, optional),
createdAt, updatedAt
```

### Resume
```
_id, user (ref: User), title, isDefault, template,
content {
  basics { name, email, phone, location, summary, website, profiles[] },
  education [ { institution, degree, field, startDate, endDate, gpa } ],
  workExperience [ { company, position, location, startDate, endDate, current, summary, highlights[] } ],
  projects [ { name, description, technologies[], highlights[] } ],
  skills [ { category, items[] } ],
  certifications [ { name, issuer, date, url } ],
  languages [ { name, proficiency } ]
},
versions [], metadata { lastUpdated, targetPosition, targetCompany }
```

### JobApplication
```
_id, user (ref: User), jobId, status (Applied / In Review / Accepted / Rejected),
appliedDate, originalJobUrl, notes
```

---

## 8. Environment Variables

File: `backend/.env`

```env
# Server
PORT=5000
NODE_ENV=development

# Database
MONGODB_URI=mongodb+srv://<user>:<pass>@cluster.mongodb.net/jobgenie

# Auth
JWT_SECRET=your-secret-key

# CORS
FRONTEND_URL=http://localhost:5173

# Google Gemini AI
GEMINI_API_KEY=your-gemini-api-key

# Job Aggregation (SerpApi)
SERPAPI_KEY=your-serpapi-key
JOB_CACHE_TTL_SECONDS=300

# Misc
FILE_UPLOAD_MAX_SIZE=10485760
RATE_LIMIT_WINDOW=900000
RATE_LIMIT_MAX=100
```

---

## 9. Running the Project Locally

### Prerequisites
- Node.js 18+
- npm 9+
- A MongoDB Atlas cluster (or local MongoDB)
- A SerpApi key (free tier: 100 searches/month)
- A Google Gemini API key (free tier available at aistudio.google.com)

### 1. Start the Backend
```bash
cd backend
npm install
# Edit backend/.env with your keys
npm run dev          # http://localhost:5000
```

### 2. Start the Frontend
```bash
# From project root
npm install
npm run dev          # http://localhost:5174
```

### 3. (Optional) Seed the Database
```bash
cd backend
npm run seed         # Seeds default users and sample jobs
npm run import:jobs  # Imports jobs from CSV files in src/jobsData/
```

---

*Built with ❤️ by Rahul Sahani*
