# API Reliability Dashboard

A Next.js (App Router) dashboard that monitors the health and reliability of public APIs in real time.

![Status](https://img.shields.io/badge/Next.js-14-black) ![TypeScript](https://img.shields.io/badge/TypeScript-5-blue)

## Features

- **Dashboard** — View all monitored services with status (UP / SLOW / DOWN), latency, health score, and last-checked timestamp
- **Service Management** — Add new services (name + URL), delete existing ones
- **Health Checks** — Server-side HTTP requests with latency measurement; no CORS issues
- **Refresh Controls** — Manually refresh a single service or all at once
- **In-Memory Store** — Zero-dependency persistence while the server runs
- **Auto-seed** — Pre-loaded with 4 public APIs (Hacker News, Open-Meteo, GitHub, REST Countries)

## Status Classification Rules

| Status | Condition                                        |
| ------ | ------------------------------------------------ |
| UP     | HTTP 2xx **and** response time < 500ms           |
| SLOW   | HTTP 2xx **and** response time ≥ 500ms < 2000ms  |
| DOWN   | Non-2xx, network failure, timeout, or ≥ 2000ms   |

## Quick Start

```bash
# 1. Install dependencies
npm install

# 2. Run the dev server
npm run dev

# 3. Open in your browser
open http://localhost:3000
```

## Project Structure

```
├── app/
│   ├── layout.tsx              # Root layout + global CSS
│   ├── page.tsx                # Server component → renders Dashboard
│   ├── globals.css             # Global styles & CSS variables
│   └── api/
│       ├── services/
│       │   ├── route.ts        # GET all / POST new service
│       │   └── [id]/
│       │       └── route.ts    # DELETE service
│       └── check/
│           ├── route.ts        # POST check all services
│           └── [id]/
│               └── route.ts    # POST check single service
├── components/
│   └── Dashboard.tsx           # Client component — full interactive UI
├── lib/
│   ├── store.ts                # In-memory service store
│   └── healthcheck.ts          # Health check logic
├── package.json
├── tsconfig.json
└── next.config.js
```

## API Endpoints

| Method | Endpoint             | Description                  |
| ------ | -------------------- | ---------------------------- |
| GET    | `/api/services`      | List all monitored services  |
| POST   | `/api/services`      | Add a new service            |
| DELETE | `/api/services/:id`  | Delete a service             |
| POST   | `/api/check`         | Health-check all services    |
| POST   | `/api/check/:id`     | Health-check a single service|

### Add Service — Request Body

```json
{
  "name": "My API",
  "url": "https://api.example.com/health"
}
```

### Health Check — Response Format

```json
{
  "id": "string",
  "name": "string",
  "status": "UP | SLOW | DOWN",
  "latencyMs": 123,
  "lastCheckedAt": "2025-01-01T00:00:00.000Z",
  "healthScore": 85
}
```

Live Demo (Netlify): https://api-reliability-dashboard.netlify.app/
