"use client";

import * as React from "react";
import Link from "next/link";
import { useQuery } from "@tanstack/react-query";
import {
  Activity,
  AlertOctagon,
  ArrowRight,
  FileSearch,
  Package,
  RefreshCw,
  ShieldAlert,
  ShieldCheck,
} from "lucide-react";
import { DashboardCharts } from "@/components/dashboard/DashboardCharts";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Select } from "@/components/ui/select";
import { Skeleton } from "@/components/ui/skeleton";
import { getDashboardStats } from "@/lib/api/client";
import {
  PACKAGE_STATUS_META,
  SEVERITY_META,
  SOURCE_AGENT_OPTIONS,
} from "@/lib/utils/constants";
import { SUPPORTED_LANGUAGES } from "@/lib/utils/languages";

function formatDelta(val?: number, inverse = false) {
  if (val === undefined || val === 0) return { text: "0 vs prev", className: "text-[#71717A]" };
  const sign = val > 0 ? "+" : "";
  const good = inverse ? val < 0 : val > 0;
  return {
    text: `${sign}${val} vs prev`,
    className: good ? "text-emerald-400" : "text-[#F43F3A]",
  };
}

export default function DashboardPage() {
  const [range, setRange] = React.useState<"7d" | "30d" | "90d" | "all">("30d");
  const [agent, setAgent] = React.useState("all");
  const [language, setLanguage] = React.useState("all");

  const { data, isLoading, isError, error, refetch } = useQuery({
    queryKey: ["dashboard-stats", range, agent, language],
    queryFn: () => getDashboardStats({ range, agent, language }),
  });

  if (isLoading) {
    return (
      <div className="mx-auto max-w-7xl space-y-6">
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {Array.from({ length: 4 }).map((_, i) => (
            <Skeleton key={i} className="h-28 rounded-2xl" />
          ))}
        </div>
        <div className="grid gap-5 lg:grid-cols-2">
          <Skeleton className="h-72 rounded-2xl" />
          <Skeleton className="h-72 rounded-2xl" />
        </div>
      </div>
    );
  }

  if (isError || !data) {
    return (
      <Card className="mx-auto max-w-xl p-6 text-center">
        <p className="text-sm font-medium text-[#FF8A80]">
          {error instanceof Error ? error.message : "Failed to load dashboard telemetry."}
        </p>
        <Button variant="secondary" size="sm" className="mt-4" onClick={() => void refetch()}>
          <RefreshCw className="h-3.5 w-3.5" />
          Retry
        </Button>
      </Card>
    );
  }

  const kpis = [
    {
      label: "Total Scans",
      value: data.totalScans,
      delta: formatDelta(data.deltas?.scans, false),
      icon: Activity,
      accent: "text-[#60A5FA]",
    },
    {
      label: "Open Findings",
      value: data.openFindings,
      delta: formatDelta(data.deltas?.openFindings, true),
      icon: ShieldAlert,
      accent: "text-[#FB923C]",
    },
    {
      label: "Critical Findings",
      value: data.criticalCount,
      delta: formatDelta(data.deltas?.criticalCount, true),
      icon: AlertOctagon,
      accent: "text-[#F43F3A]",
    },
    {
      label: "Avg Security Score",
      value: `${data.avgSecurityScore}/100`,
      delta: formatDelta(data.deltas?.avgSecurityScore, false),
      icon: ShieldCheck,
      accent: "text-emerald-400",
    },
  ];

  return (
    <div className="mx-auto max-w-7xl space-y-6">
      <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
        <div>
          <div className="flex items-center gap-2.5">
            <Badge variant="accent">Firewall Telemetry</Badge>
            {data.suppressedCount !== undefined && (
              <Badge variant="outline">{data.suppressedCount} Suppressed</Badge>
            )}
          </div>
          <h1 className="mt-2 text-2xl font-bold tracking-tight">Security Overview</h1>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <Select
            aria-label="Date range"
            value={range}
            onChange={(e) => setRange(e.target.value as "7d" | "30d" | "90d" | "all")}
            className="w-32"
          >
            <option value="7d">Last 7 days</option>
            <option value="30d">Last 30 days</option>
            <option value="90d">Last 90 days</option>
            <option value="all">All time</option>
          </Select>

          <Select
            aria-label="Filter dashboard by agent"
            value={agent}
            onChange={(e) => setAgent(e.target.value)}
            className="w-40"
          >
            <option value="all">All Agents</option>
            {SOURCE_AGENT_OPTIONS.map((opt) => (
              <option key={opt.value} value={opt.value}>
                {opt.label}
              </option>
            ))}
          </Select>

          <Select
            aria-label="Filter dashboard by language"
            value={language}
            onChange={(e) => setLanguage(e.target.value)}
            className="w-36"
          >
            <option value="all">All Languages</option>
            {SUPPORTED_LANGUAGES.map((l) => (
              <option key={l.id} value={l.id}>
                {l.label}
              </option>
            ))}
          </Select>

          <Link href="/console/analyzer">
            <Button size="sm">
              <FileSearch className="h-4 w-4" />
              New Code Scan
            </Button>
          </Link>
        </div>
      </div>

      {data.totalScans === 0 ? (
        <Card className="p-12 text-center">
          <ShieldCheck className="mx-auto h-10 w-10 text-[#F43F3A]" />
          <h2 className="mt-4 text-lg font-semibold text-white">No scans in this period</h2>
          <p className="mx-auto mt-1 max-w-md text-xs text-[#A1A1AA]">
            Submit AI-generated code in the Analyzer to populate real security telemetry, risk
            scores, and package supply-chain checks.
          </p>
          <Link href="/console/analyzer" className="mt-5 inline-block">
            <Button>Run your first scan</Button>
          </Link>
        </Card>
      ) : (
        <>
          {/* KPIs */}
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {kpis.map((kpi) => {
              const Icon = kpi.icon;
              return (
                <Card key={kpi.label}>
                  <CardContent className="flex items-center justify-between p-5">
                    <div>
                      <p className="font-mono text-[11px] uppercase tracking-wider text-[#71717A]">
                        {kpi.label}
                      </p>
                      <p className="mt-2 font-mono text-2xl font-bold text-white">{kpi.value}</p>
                      <p className={`mt-1 font-mono text-[11px] ${kpi.delta.className}`}>
                        {kpi.delta.text}
                      </p>
                    </div>
                    <span className="flex h-10 w-10 items-center justify-center rounded-xl border border-white/[0.08] bg-[#1A1A1A]">
                      <Icon className={`h-5 w-5 ${kpi.accent}`} />
                    </span>
                  </CardContent>
                </Card>
              );
            })}
          </div>

          {/* Charts */}
          <DashboardCharts stats={data} />

          {data.prMetrics && (
            <Card>
              <CardHeader className="flex flex-row items-center justify-between">
                <CardTitle className="text-sm">Automated PR Review Telemetry</CardTitle>
                <Link
                  href="/console/reviews"
                  className="inline-flex items-center gap-1 text-xs text-[#FF8A80] hover:underline"
                >
                  View PR Reviews <ArrowRight className="h-3.5 w-3.5" />
                </Link>
              </CardHeader>
              <CardContent className="grid grid-cols-2 gap-4 sm:grid-cols-5">
                <div>
                  <p className="font-mono text-[10px] uppercase text-[#71717A]">PRs Reviewed</p>
                  <p className="mt-1 font-mono text-xl font-bold text-white">
                    {data.prMetrics.totalPrReviews}
                  </p>
                </div>
                <div>
                  <p className="font-mono text-[10px] uppercase text-[#71717A]">Passed</p>
                  <p className="mt-1 font-mono text-xl font-bold text-emerald-400">
                    {data.prMetrics.passedPrs}
                  </p>
                </div>
                <div>
                  <p className="font-mono text-[10px] uppercase text-[#71717A]">Failed</p>
                  <p className="mt-1 font-mono text-xl font-bold text-[#F43F3A]">
                    {data.prMetrics.failedPrs}
                  </p>
                </div>
                <div>
                  <p className="font-mono text-[10px] uppercase text-[#71717A]">Fix Rate</p>
                  <p className="mt-1 font-mono text-xl font-bold text-white">
                    {data.prMetrics.fixRatePercent}%
                  </p>
                </div>
                <div>
                  <p className="font-mono text-[10px] uppercase text-[#71717A]">Avg Duration</p>
                  <p className="mt-1 font-mono text-xl font-bold text-white">
                    {data.prMetrics.avgDurationMs}ms
                  </p>
                </div>
              </CardContent>
            </Card>
          )}

          {/* Top Rules & Package Risk Summary */}
          <div className="grid gap-5 lg:grid-cols-2">
            <Card>
              <CardHeader>
                <CardTitle className="text-sm">Top Rules Triggered</CardTitle>
              </CardHeader>
              <CardContent>
                {!data.topRules || data.topRules.length === 0 ? (
                  <p className="text-xs text-[#71717A]">No open findings triggered.</p>
                ) : (
                  <ul className="divide-y divide-white/[0.06]">
                    {data.topRules.map((r) => {
                      const meta = SEVERITY_META[r.severity];
                      return (
                        <li
                          key={r.ruleId}
                          className="flex items-center justify-between py-2.5 text-xs"
                        >
                          <div className="min-w-0 pr-3">
                            <p className="truncate font-medium text-white">{r.title}</p>
                            <p className="font-mono text-[11px] text-[#71717A]">{r.ruleId}</p>
                          </div>
                          <div className="flex items-center gap-2">
                            <span
                              className={`rounded-full border px-2 py-0.5 font-mono text-[10px] ${meta.bgClass} ${meta.textClass} ${meta.borderClass}`}
                            >
                              {r.severity}
                            </span>
                            <span className="font-mono font-bold text-white">{r.count}</span>
                          </div>
                        </li>
                      );
                    })}
                  </ul>
                )}
              </CardContent>
            </Card>

            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2 text-sm">
                  <Package className="h-4 w-4 text-[#F43F3A]" />
                  Package Supply Chain Summary
                </CardTitle>
              </CardHeader>
              <CardContent className="grid grid-cols-2 gap-3 sm:grid-cols-3">
                {(data.packageRiskSummary ?? []).map((p) => {
                  const meta = PACKAGE_STATUS_META[p.status];
                  return (
                    <div
                      key={p.status}
                      className="rounded-xl border border-white/[0.08] bg-[#0A0A0A] p-3"
                    >
                      <span
                        className={`inline-flex rounded-full border px-2 py-0.5 font-mono text-[10px] font-semibold ${meta.className}`}
                      >
                        {meta.label}
                      </span>
                      <p className="mt-2 font-mono text-xl font-bold text-white">{p.count}</p>
                    </div>
                  );
                })}
              </CardContent>
            </Card>
          </div>

          {/* Recent Scans Table */}
          <Card>
            <CardHeader className="flex flex-row items-center justify-between">
              <CardTitle className="text-sm">Recent Scans</CardTitle>
              <Link
                href="/console/scans"
                className="inline-flex items-center gap-1 text-xs text-[#FF8A80] hover:underline"
              >
                View all
                <ArrowRight className="h-3.5 w-3.5" />
              </Link>
            </CardHeader>
            <CardContent>
              <div className="overflow-x-auto rounded-xl border border-white/[0.08]">
                <table className="w-full text-left text-xs">
                  <thead className="border-b border-white/[0.08] bg-[#0E0E0E] font-mono text-[11px] uppercase tracking-wider text-[#71717A]">
                    <tr>
                      <th className="px-4 py-3">Target</th>
                      <th className="px-4 py-3">Languages</th>
                      <th className="px-4 py-3">Agent</th>
                      <th className="px-4 py-3">Score</th>
                      <th className="px-4 py-3">Findings</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-white/[0.06] bg-[#0A0A0A]">
                    {data.recentScans.map((scan) => (
                      <tr key={scan.id} className="hover:bg-white/[0.02]">
                        <td className="px-4 py-3 font-medium">
                          <Link
                            href={`/console/scans/${scan.id}`}
                            className="text-white hover:text-[#FF8A80] hover:underline"
                          >
                            {scan.title}
                          </Link>
                        </td>
                        <td className="px-4 py-3 font-mono text-[#A1A1AA]">
                          {scan.languages.join(", ")}
                        </td>
                        <td className="px-4 py-3">
                          <Badge>{scan.sourceAgent}</Badge>
                        </td>
                        <td className="px-4 py-3 font-mono font-semibold text-white">
                          {scan.score} ({scan.grade})
                        </td>
                        <td className="px-4 py-3 font-mono text-[#A1A1AA]">
                          {scan.findings.length}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </CardContent>
          </Card>
        </>
      )}
    </div>
  );
}
