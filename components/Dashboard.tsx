// components/Dashboard.tsx
"use client";

import { useState, useEffect, useCallback, useRef } from "react";

interface Service {
  id: string;
  name: string;
  url: string;
  status: "UP" | "SLOW" | "DOWN" | null;
  latencyMs: number | null;
  lastCheckedAt: string | null;
  healthScore: number | null;
  error: string | null;
}

function formatTimeAgo(iso: string): string {
  const seconds = Math.floor((Date.now() - new Date(iso).getTime()) / 1000);
  if (seconds < 5) return "just now";
  if (seconds < 60) return `${seconds}s ago`;
  const mins = Math.floor(seconds / 60);
  if (mins < 60) return `${mins}m ago`;
  const hrs = Math.floor(mins / 60);
  return `${hrs}h ago`;
}

function latencyColor(ms: number | null): string {
  if (ms == null) return "var(--text-muted)";
  if (ms < 500) return "var(--green)";
  if (ms < 2000) return "var(--yellow)";
  return "var(--red)";
}

function healthColor(score: number): string {
  if (score >= 80) return "var(--green)";
  if (score >= 50) return "var(--yellow)";
  return "var(--red)";
}

function Spinner({ size = 14 }: { size?: number }) {
  return (
    <span
      style={{
        display: "inline-block",
        width: size,
        height: size,
        border: "2px solid rgba(255,255,255,0.15)",
        borderTopColor: "var(--accent)",
        borderRadius: "50%",
        animation: "spin 0.7s linear infinite",
      }}
    />
  );
}

const STATUS_CONFIG: Record<string, { color: string; bg: string; icon: string }> = {
  UP: { color: "var(--green)", bg: "rgba(34,197,94,0.12)", icon: "▲" },
  SLOW: { color: "var(--yellow)", bg: "rgba(245,158,11,0.12)", icon: "◆" },
  DOWN: { color: "var(--red)", bg: "rgba(239,68,68,0.12)", icon: "▼" },
};

function StatusBadge({ status }: { status: string }) {
  const c = STATUS_CONFIG[status] || STATUS_CONFIG.DOWN;
  return (
    <span
      style={{
        display: "inline-flex",
        alignItems: "center",
        gap: 5,
        padding: "3px 10px",
        borderRadius: 6,
        background: c.bg,
        color: c.color,
        fontSize: 12,
        fontWeight: 700,
        letterSpacing: "0.06em",
        fontFamily: "var(--font-mono)",
      }}
    >
      <span style={{ fontSize: 8 }}>{c.icon}</span> {status}
    </span>
  );
}

function HealthBar({ score }: { score: number }) {
  const color = healthColor(score);
  return (
    <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
      <div
        style={{
          width: 80,
          height: 6,
          background: "rgba(255,255,255,0.06)",
          borderRadius: 3,
          overflow: "hidden",
        }}
      >
        <div
          style={{
            width: `${score}%`,
            height: "100%",
            background: color,
            borderRadius: 3,
            transition: "width 0.6s cubic-bezier(.4,0,.2,1)",
          }}
        />
      </div>
      <span
        style={{
          fontSize: 13,
          fontWeight: 600,
          color,
          fontVariantNumeric: "tabular-nums",
          minWidth: 28,
          textAlign: "right",
          fontFamily: "var(--font-mono)",
        }}
      >
        {score}
      </span>
    </div>
  );
}

function SummaryCard({
  label,
  value,
  sub,
  accent,
}: {
  label: string;
  value: string | number;
  sub?: string;
  accent?: string;
}) {
  return (
    <div
      style={{
        flex: "1 1 140px",
        padding: "16px 20px",
        background: "var(--surface)",
        border: "1px solid var(--border)",
        borderRadius: 12,
      }}
    >
      <div
        style={{
          fontSize: 11,
          fontWeight: 600,
          color: "var(--text-muted)",
          textTransform: "uppercase",
          letterSpacing: "0.08em",
          marginBottom: 6,
        }}
      >
        {label}
      </div>
      <div
        style={{
          fontSize: 28,
          fontWeight: 700,
          color: accent || "var(--text-primary)",
          fontVariantNumeric: "tabular-nums",
          fontFamily: "var(--font-mono)",
          lineHeight: 1,
        }}
      >
        {value}
      </div>
      {sub && (
        <div style={{ fontSize: 11, color: "var(--text-muted)", marginTop: 4 }}>
          {sub}
        </div>
      )}
    </div>
  );
}

export default function Dashboard({
  initialServices,
}: {
  initialServices: Service[];
}) {
  const [services, setServices] = useState<Service[]>(initialServices);
  const [refreshingId, setRefreshingId] = useState<string | null>(null);
  const [refreshingAll, setRefreshingAll] = useState(false);
  const [showAdd, setShowAdd] = useState(false);
  const [newName, setNewName] = useState("");
  const [newUrl, setNewUrl] = useState("");
  const [, setTick] = useState(0);
  const didInitRef = useRef(false);

  // Re-render every 5s to update "time ago" display
  useEffect(() => {
    const iv = setInterval(() => setTick((t) => t + 1), 5000);
    return () => clearInterval(iv);
  }, []);

  // Run an initial health check on mount
  useEffect(() => {
    if (!didInitRef.current) {
      didInitRef.current = true;
      refreshAll();
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const refreshAll = useCallback(async () => {
    setRefreshingAll(true);
    try {
      const res = await fetch("/api/check", { method: "POST" });
      if (res.ok) {
        const data: Service[] = await res.json();
        setServices(data);
      } else {
        setServices((prev) =>
          prev.map((s) => ({
            ...s,
            status: "DOWN",
            error: `Dashboard API error: HTTP ${res.status}`,
          }))
        );
      }
    } catch (e: any) {
      console.error("Failed to refresh all:", e);
      setServices((prev) =>
        prev.map((s) => ({
          ...s,
          status: "DOWN",
          error: "Dashboard API blocked or unreachable",
        }))
      );
    }
    setRefreshingAll(false);
  }, []);

  const refreshOne = useCallback(async (id: string) => {
    setRefreshingId(id);
    try {
      const res = await fetch(`/api/check/${id}`, { method: "POST" });
      if (res.ok) {
        const updated: Service = await res.json();
        setServices((prev) => prev.map((s) => (s.id === id ? updated : s)));
      } else {
        setServices((prev) =>
          prev.map((s) =>
            s.id === id
              ? { ...s, status: "DOWN", error: `Dashboard API error: HTTP ${res.status}` }
              : s
          )
        );
      }
    } catch (e: any) {
      console.error("Failed to refresh service:", e);
      setServices((prev) =>
        prev.map((s) =>
          s.id === id
            ? { ...s, status: "DOWN", error: "Dashboard API blocked or unreachable" }
            : s
        )
      );
    }
    setRefreshingId(null);
  }, []);

  const addService = useCallback(async () => {
    if (!newName.trim() || !newUrl.trim()) return;
    let url = newUrl.trim();
    if (!/^https?:\/\//i.test(url)) url = "https://" + url;

    try {
      const res = await fetch("/api/services", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ name: newName.trim(), url }),
      });
      if (res.ok) {
        const svc: Service = await res.json();
        setServices((prev) => [...prev, svc]);
        setNewName("");
        setNewUrl("");
        setShowAdd(false);
      }
    } catch (e) {
      console.error("Failed to add service:", e);
    }
  }, [newName, newUrl]);

  const deleteService = useCallback(async (id: string) => {
    try {
      const res = await fetch(`/api/services/${id}`, { method: "DELETE" });
      if (res.ok) {
        setServices((prev) => prev.filter((s) => s.id !== id));
      }
    } catch (e) {
      console.error("Failed to delete service:", e);
    }
  }, []);

  const checked = services.filter((s) => s.latencyMs != null);
  const upCount = services.filter((s) => s.status === "UP").length;
  const slowCount = services.filter((s) => s.status === "SLOW").length;
  const downCount = services.filter((s) => s.status === "DOWN").length;
  const avgLatency =
    checked.length > 0
      ? Math.round(checked.reduce((a, s) => a + s.latencyMs!, 0) / checked.length)
      : "—";
  const withHealth = services.filter((s) => s.healthScore != null);
  const avgHealth =
    withHealth.length > 0
      ? Math.round(
        withHealth.reduce((a, s) => a + s.healthScore!, 0) / withHealth.length
      )
      : "—";

  return (
    <div style={{ minHeight: "100vh" }}>
      {/* Header */}
      <div style={{ padding: "28px 32px 0", maxWidth: 1100, margin: "0 auto" }}>
        <div
          style={{
            display: "flex",
            alignItems: "center",
            justifyContent: "space-between",
            flexWrap: "wrap",
            gap: 16,
            marginBottom: 28,
          }}
        >
          <div style={{ display: "flex", alignItems: "center", gap: 12 }}>
            <div
              style={{
                width: 10,
                height: 10,
                borderRadius: "50%",
                background: downCount > 0 ? "var(--red)" : "var(--green)",
                animation:
                  downCount === 0
                    ? "pulseGlow 2s ease-in-out infinite"
                    : "none",
              }}
            />
            <h1
              style={{
                margin: 0,
                fontSize: 22,
                fontWeight: 700,
                letterSpacing: "-0.02em",
              }}
            >
              API Reliability Dashboard
            </h1>
            <span
              style={{
                fontSize: 11,
                padding: "2px 8px",
                borderRadius: 5,
                background: "var(--accent-bg)",
                color: "var(--accent)",
                fontWeight: 600,
              }}
            >
              {services.length} services
            </span>
          </div>
          <div style={{ display: "flex", gap: 8 }}>
            <button
              onClick={() => setShowAdd(!showAdd)}
              style={{
                padding: "8px 16px",
                borderRadius: 8,
                border: `1px solid ${showAdd ? "var(--accent-border)" : "var(--accent-border)"}`,
                background: showAdd
                  ? "rgba(129,140,248,0.15)"
                  : "var(--accent-bg)",
                color: "var(--accent)",
                fontWeight: 600,
                fontSize: 13,
                cursor: "pointer",
                transition: "all 0.15s",
                fontFamily: "var(--font-body)",
              }}
            >
              + Add Service
            </button>
            <button
              onClick={refreshAll}
              disabled={refreshingAll}
              style={{
                padding: "8px 16px",
                borderRadius: 8,
                border: "1px solid var(--border-light)",
                background: "rgba(255,255,255,0.03)",
                color: "var(--text-primary)",
                fontWeight: 600,
                fontSize: 13,
                cursor: refreshingAll ? "wait" : "pointer",
                transition: "all 0.15s",
                display: "flex",
                alignItems: "center",
                gap: 6,
                fontFamily: "var(--font-body)",
              }}
            >
              {refreshingAll ? <Spinner /> : "↻"} Refresh All
            </button>
          </div>
        </div>

        {/* Add Service Form */}
        {showAdd && (
          <div
            style={{
              animation: "fadeIn 0.2s ease-out",
              marginBottom: 20,
              padding: 20,
              borderRadius: 12,
              border: "1px solid rgba(129,140,248,0.15)",
              background: "rgba(129,140,248,0.04)",
            }}
          >
            <div
              style={{
                display: "flex",
                gap: 10,
                flexWrap: "wrap",
                alignItems: "flex-end",
              }}
            >
              <div style={{ flex: "1 1 180px" }}>
                <label
                  style={{
                    display: "block",
                    fontSize: 11,
                    fontWeight: 600,
                    color: "var(--text-secondary)",
                    marginBottom: 4,
                    textTransform: "uppercase",
                    letterSpacing: "0.06em",
                  }}
                >
                  Service Name
                </label>
                <input
                  value={newName}
                  onChange={(e) => setNewName(e.target.value)}
                  placeholder="e.g. My API"
                  style={{
                    width: "100%",
                    padding: "9px 12px",
                    borderRadius: 8,
                    border: "1px solid rgba(255,255,255,0.1)",
                    background: "rgba(0,0,0,0.3)",
                    color: "var(--text-primary)",
                    fontSize: 13,
                    fontFamily: "var(--font-body)",
                    outline: "none",
                    transition: "all 0.15s",
                  }}
                />
              </div>
              <div style={{ flex: "2 1 280px" }}>
                <label
                  style={{
                    display: "block",
                    fontSize: 11,
                    fontWeight: 600,
                    color: "var(--text-secondary)",
                    marginBottom: 4,
                    textTransform: "uppercase",
                    letterSpacing: "0.06em",
                  }}
                >
                  URL
                </label>
                <input
                  value={newUrl}
                  onChange={(e) => setNewUrl(e.target.value)}
                  placeholder="https://api.example.com/health"
                  onKeyDown={(e) => e.key === "Enter" && addService()}
                  style={{
                    width: "100%",
                    padding: "9px 12px",
                    borderRadius: 8,
                    border: "1px solid rgba(255,255,255,0.1)",
                    background: "rgba(0,0,0,0.3)",
                    color: "var(--text-primary)",
                    fontSize: 13,
                    fontFamily: "var(--font-mono)",
                    outline: "none",
                    transition: "all 0.15s",
                  }}
                />
              </div>
              <button
                onClick={addService}
                disabled={!newName.trim() || !newUrl.trim()}
                style={{
                  padding: "9px 20px",
                  borderRadius: 8,
                  border: "none",
                  background:
                    newName.trim() && newUrl.trim()
                      ? "var(--accent)"
                      : "rgba(129,140,248,0.2)",
                  color: "#fff",
                  fontWeight: 600,
                  fontSize: 13,
                  cursor:
                    newName.trim() && newUrl.trim()
                      ? "pointer"
                      : "not-allowed",
                  transition: "all 0.15s",
                  fontFamily: "var(--font-body)",
                  whiteSpace: "nowrap",
                }}
              >
                Add & Check
              </button>
            </div>
          </div>
        )}

        {/* Summary Cards */}
        <div
          style={{
            display: "flex",
            gap: 12,
            marginBottom: 24,
            flexWrap: "wrap",
          }}
        >
          <SummaryCard
            label="Operational"
            value={upCount}
            sub={`of ${services.length} services`}
            accent="var(--green)"
          />
          <SummaryCard label="Degraded" value={slowCount} accent="var(--yellow)" />
          <SummaryCard label="Down" value={downCount} accent="var(--red)" />
          <SummaryCard
            label="Avg Latency"
            value={avgLatency}
            sub={typeof avgLatency === "number" ? "ms" : ""}
            accent="var(--accent)"
          />
          <SummaryCard
            label="Avg Health"
            value={avgHealth}
            sub={typeof avgHealth === "number" ? "/ 100" : ""}
            accent={
              typeof avgHealth === "number" ? healthColor(avgHealth) : "var(--text-muted)"
            }
          />
        </div>
      </div>

      {/* Table */}
      <div style={{ maxWidth: 1100, margin: "0 auto", padding: "0 32px 40px" }}>
        <div
          style={{
            borderRadius: 12,
            border: "1px solid var(--border)",
            overflow: "hidden",
            background: "var(--surface)",
          }}
        >
          <div style={{ overflowX: "auto" }}>
            <table
              style={{ width: "100%", borderCollapse: "collapse", minWidth: 720 }}
            >
              <thead>
                <tr style={{ borderBottom: "1px solid var(--border)" }}>
                  {[
                    "Service",
                    "Status",
                    "Latency",
                    "Last Checked",
                    "Health Score",
                    "Actions",
                  ].map((h) => (
                    <th
                      key={h}
                      style={{
                        padding: "12px 16px",
                        textAlign: "left",
                        fontSize: 11,
                        fontWeight: 600,
                        color: "var(--text-muted)",
                        textTransform: "uppercase",
                        letterSpacing: "0.08em",
                        whiteSpace: "nowrap",
                      }}
                    >
                      {h}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {services.map((svc) => {
                  const isRefreshing = refreshingId === svc.id;
                  return (
                    <tr
                      key={svc.id}
                      style={{
                        borderBottom: "1px solid rgba(255,255,255,0.04)",
                        transition: "background 0.15s",
                      }}
                      onMouseEnter={(e) =>
                      (e.currentTarget.style.background =
                        "rgba(255,255,255,0.02)")
                      }
                      onMouseLeave={(e) =>
                        (e.currentTarget.style.background = "transparent")
                      }
                    >
                      {/* Service */}
                      <td style={{ padding: "14px 16px" }}>
                        <div
                          style={{
                            fontWeight: 600,
                            fontSize: 14,
                            color: "var(--text-primary)",
                            marginBottom: 2,
                          }}
                        >
                          {svc.name}
                        </div>
                        <div
                          style={{
                            fontSize: 11,
                            color: "rgba(148,163,184,0.7)",
                            fontFamily: "var(--font-mono)",
                            wordBreak: "break-all",
                            maxWidth: 280,
                          }}
                        >
                          {svc.url}
                        </div>
                      </td>

                      {/* Status */}
                      <td style={{ padding: "14px 12px" }}>
                        {svc.status ? (
                          <div style={{ display: "flex", flexDirection: "column", gap: 4 }}>
                            <StatusBadge status={svc.status} />
                            {svc.status === "DOWN" && svc.error && (
                              <span
                                style={{
                                  fontSize: 10,
                                  color: "var(--red)",
                                  maxWidth: 160,
                                  whiteSpace: "nowrap",
                                  overflow: "hidden",
                                  textOverflow: "ellipsis",
                                  display: "inline-block"
                                }}
                                title={svc.error}
                              >
                                {svc.error}
                              </span>
                            )}
                          </div>
                        ) : (
                          <span style={{ color: "var(--text-muted)", fontSize: 12 }}>
                            —
                          </span>
                        )}
                      </td>

                      {/* Latency */}
                      <td
                        style={{
                          padding: "14px 12px",
                          fontFamily: "var(--font-mono)",
                          fontSize: 13,
                          color: latencyColor(svc.latencyMs),
                          fontVariantNumeric: "tabular-nums",
                        }}
                      >
                        {svc.latencyMs != null ? `${svc.latencyMs} ms` : "—"}
                      </td>

                      {/* Last Checked */}
                      <td
                        style={{
                          padding: "14px 12px",
                          fontSize: 12,
                          color: "var(--text-secondary)",
                        }}
                      >
                        {svc.lastCheckedAt
                          ? formatTimeAgo(svc.lastCheckedAt)
                          : "—"}
                      </td>

                      {/* Health Score */}
                      <td style={{ padding: "14px 12px" }}>
                        {svc.healthScore != null ? (
                          <HealthBar score={svc.healthScore} />
                        ) : (
                          <span style={{ color: "var(--text-muted)", fontSize: 12 }}>
                            —
                          </span>
                        )}
                      </td>

                      {/* Actions */}
                      <td style={{ padding: "14px 12px" }}>
                        <div style={{ display: "flex", gap: 6 }}>
                          <button
                            onClick={() => refreshOne(svc.id)}
                            disabled={isRefreshing}
                            title="Refresh"
                            style={{
                              width: 32,
                              height: 32,
                              borderRadius: 8,
                              border: "1px solid var(--border-light)",
                              background: "rgba(255,255,255,0.03)",
                              color: "var(--accent)",
                              cursor: isRefreshing ? "wait" : "pointer",
                              display: "flex",
                              alignItems: "center",
                              justifyContent: "center",
                              fontSize: 14,
                              transition: "all 0.15s",
                            }}
                          >
                            {isRefreshing ? <Spinner /> : "↻"}
                          </button>
                          <button
                            onClick={() => deleteService(svc.id)}
                            title="Delete"
                            style={{
                              width: 32,
                              height: 32,
                              borderRadius: 8,
                              border: "1px solid var(--border-light)",
                              background: "rgba(255,255,255,0.03)",
                              color: "var(--red)",
                              cursor: "pointer",
                              display: "flex",
                              alignItems: "center",
                              justifyContent: "center",
                              fontSize: 14,
                              transition: "all 0.15s",
                            }}
                          >
                            ×
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })}

                {services.length === 0 && (
                  <tr>
                    <td
                      colSpan={6}
                      style={{
                        padding: 40,
                        textAlign: "center",
                        color: "var(--text-muted)",
                        fontSize: 14,
                      }}
                    >
                      No services monitored. Click &quot;Add Service&quot; to get
                      started.
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </div>

        {/* JSON Preview */}
        {services.some((s) => s.status) && (
          <details style={{ marginTop: 20 }}>
            <summary
              style={{
                cursor: "pointer",
                fontSize: 12,
                color: "var(--text-muted)",
                fontWeight: 600,
                padding: "8px 0",
                userSelect: "none",
              }}
            >
              ▸ API Response Format (JSON)
            </summary>
            <pre
              style={{
                marginTop: 8,
                padding: 16,
                borderRadius: 10,
                background: "rgba(0,0,0,0.3)",
                border: "1px solid var(--border)",
                fontSize: 12,
                color: "var(--text-secondary)",
                fontFamily: "var(--font-mono)",
                overflow: "auto",
                lineHeight: 1.6,
              }}
            >
              {JSON.stringify(
                services
                  .filter((s) => s.status)
                  .map((s) => ({
                    id: s.id,
                    name: s.name,
                    status: s.status,
                    latencyMs: s.latencyMs,
                    lastCheckedAt: s.lastCheckedAt,
                    healthScore: s.healthScore,
                  })),
                null,
                2
              )}
            </pre>
          </details>
        )}

        <div
          style={{
            marginTop: 20,
            fontSize: 11,
            color: "#475569",
            textAlign: "center",
          }}
        >
          Status rules —{" "}
          <span style={{ color: "var(--green)" }}>UP</span>: 2xx &lt; 500ms ·{" "}
          <span style={{ color: "var(--yellow)" }}>SLOW</span>: 2xx ≥ 500ms &lt;
          2000ms · <span style={{ color: "var(--red)" }}>DOWN</span>: non-2xx /
          timeout / ≥ 2000ms
          <br />
          Built with ❤️ by <a href="https://www.linkedin.com/in/aiarghya1/" target="_blank">Arghya Polley</a>
        </div>
      </div>
    </div>
  );
}
