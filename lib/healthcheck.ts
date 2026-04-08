// lib/healthcheck.ts

export interface HealthResult {
  status: "UP" | "SLOW" | "DOWN";
  latencyMs: number;
  lastCheckedAt: string;
  healthScore: number;
  error: string | null;
}

function classifyStatus(latencyMs: number, httpOk: boolean): "UP" | "SLOW" | "DOWN" {
  if (!httpOk || latencyMs >= 2000) return "DOWN";
  if (latencyMs >= 500) return "SLOW";
  return "UP";
}

function computeHealthScore(latencyMs: number, httpOk: boolean): number {
  if (!httpOk) return 0;
  if (latencyMs >= 2000) return 5;
  if (latencyMs >= 1500) return 20;
  if (latencyMs >= 1000) return 40;
  if (latencyMs >= 500) return 60;
  if (latencyMs >= 300) return 80;
  if (latencyMs >= 100) return 90;
  return 100;
}

export async function performHealthCheck(url: string): Promise<HealthResult> {
  const start = performance.now();

  try {
    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), 5000);

    const res = await fetch(url, {
      signal: controller.signal,
      headers: { "User-Agent": "API-Reliability-Dashboard/1.0" },
      cache: "no-store",
    });

    clearTimeout(timeout);
    const latencyMs = Math.round(performance.now() - start);
    const httpOk = res.ok;
    const status = classifyStatus(latencyMs, httpOk);

    return {
      status,
      latencyMs,
      lastCheckedAt: new Date().toISOString(),
      healthScore: computeHealthScore(latencyMs, httpOk),
      error: httpOk ? null : `HTTP ${res.status}`,
    };
  } catch (e: any) {
    const latencyMs = Math.round(performance.now() - start);
    return {
      status: "DOWN",
      latencyMs,
      lastCheckedAt: new Date().toISOString(),
      healthScore: 0,
      error: e.name === "AbortError" ? "Timeout (5s)" : e.message || "Network error",
    };
  }
}
