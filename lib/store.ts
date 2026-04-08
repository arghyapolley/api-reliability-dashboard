// lib/store.ts
// In-memory store — persists across requests while the server is running.
// Swap for a JSON file or SQLite if you want persistence across restarts.

export interface Service {
  id: string;
  name: string;
  url: string;
  status: "UP" | "SLOW" | "DOWN" | null;
  latencyMs: number | null;
  lastCheckedAt: string | null;
  healthScore: number | null;
  error: string | null;
}

const services: Map<string, Service> = new Map();

// Seed with the four required public APIs
const SEED: Pick<Service, "name" | "url">[] = [
  {
    name: "Hacker News Search API",
    url: "https://hn.algolia.com/api/v1/search?query=ai",
  },
  {
    name: "Open-Meteo Weather API",
    url: "https://api.open-meteo.com/v1/forecast?latitude=1.29&longitude=103.85&current_weather=true",
  },
  {
    name: "GitHub Public API",
    url: "https://api.github.com/repos/vercel/next.js",
  },
  {
    name: "REST Countries API",
    url: "https://restcountries.com/v3.1/name/singapore",
  },
];

function generateId(): string {
  return Math.random().toString(36).substring(2, 10) + Date.now().toString(36);
}

// Initialise once
if (services.size === 0) {
  for (const s of SEED) {
    const id = generateId();
    services.set(id, {
      id,
      name: s.name,
      url: s.url,
      status: null,
      latencyMs: null,
      lastCheckedAt: null,
      healthScore: null,
      error: null,
    });
  }
}

export function getAllServices(): Service[] {
  return Array.from(services.values());
}

export function getService(id: string): Service | undefined {
  return services.get(id);
}

export function addService(name: string, url: string): Service {
  const id = generateId();
  const svc: Service = {
    id,
    name,
    url,
    status: null,
    latencyMs: null,
    lastCheckedAt: null,
    healthScore: null,
    error: null,
  };
  services.set(id, svc);
  return svc;
}

export function deleteService(id: string): boolean {
  return services.delete(id);
}

export function updateService(id: string, data: Partial<Service>): Service | null {
  const svc = services.get(id);
  if (!svc) return null;
  const updated = { ...svc, ...data };
  services.set(id, updated);
  return updated;
}
