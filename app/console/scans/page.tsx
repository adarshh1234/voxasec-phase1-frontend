"use client";

import * as React from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import {
  ChevronLeft,
  ChevronRight,
  Download,
  ExternalLink,
  FileSearch,
  RefreshCw,
  RotateCw,
  Search,
  Trash2,
} from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Select } from "@/components/ui/select";
import { Skeleton } from "@/components/ui/skeleton";
import {
  bulkScansAction,
  deleteScan,
  exportScanReport,
  getScans,
  rerunScan,
} from "@/lib/api/client";
import { SEVERITY_ORDER, SOURCE_AGENT_OPTIONS } from "@/lib/utils/constants";
import { downloadTextFile } from "@/lib/utils/export";
import { SUPPORTED_LANGUAGES } from "@/lib/utils/languages";
import type { ScanStatus } from "@/types";

const RUNNING_STATUSES = new Set<ScanStatus>([
  "queued",
  "deterministic_scan",
  "package_check",
  "ai_analysis",
]);

function renderStatusBadge(status: ScanStatus) {
  if (status === "completed") return <Badge variant="deterministic">completed</Badge>;
  if (status === "failed") return <Badge variant="accent">failed</Badge>;
  if (status === "cancelled") return <Badge variant="outline">cancelled</Badge>;
  return (
    <Badge className="border-amber-500/35 bg-amber-500/15 text-amber-300">
      {status.replace("_", " ")}
    </Badge>
  );
}

export default function ScansHistoryPage() {
  const router = useRouter();
  const queryClient = useQueryClient();

  const [searchInput, setSearchInput] = React.useState("");
  const [debouncedSearch, setDebouncedSearch] = React.useState("");
  const [agent, setAgent] = React.useState("all");
  const [language, setLanguage] = React.useState("all");
  const [status, setStatus] = React.useState("all");
  const [severity, setSeverity] = React.useState("all");
  const [from, setFrom] = React.useState("");
  const [to, setTo] = React.useState("");
  const [sort, setSort] = React.useState<"date" | "score" | "findings">("date");
  const [page, setPage] = React.useState(1);
  const [selectedIds, setSelectedIds] = React.useState<string[]>([]);
  const [actionError, setActionError] = React.useState<string | null>(null);
  const pageSize = 10;

  React.useEffect(() => {
    const timer = setTimeout(() => {
      setDebouncedSearch(searchInput);
      setPage(1);
    }, 300);
    return () => clearTimeout(timer);
  }, [searchInput]);

  const { data, isLoading, isError, error, refetch } = useQuery({
    queryKey: ["scans", debouncedSearch, agent, language, status, severity, from, to, sort, page],
    queryFn: () =>
      getScans({
        q: debouncedSearch,
        agent,
        language,
        status,
        severity,
        from: from || undefined,
        to: to || undefined,
        sort,
        page,
        pageSize,
      }),
    refetchInterval: (query) => {
      const items = query.state.data?.items ?? [];
      return items.some((s) => RUNNING_STATUSES.has(s.status)) ? 3000 : false;
    },
  });

  const totalPages = data ? Math.max(1, Math.ceil(data.total / pageSize)) : 1;

  const toggleSelect = (id: string) => {
    setSelectedIds((prev) =>
      prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]
    );
  };

  const handleDeleteOne = async (id: string, title: string) => {
    if (!window.confirm(`Delete scan "${title}"?`)) return;
    setActionError(null);
    try {
      await deleteScan(id);
      setSelectedIds((prev) => prev.filter((x) => x !== id));
      await queryClient.invalidateQueries({ queryKey: ["scans"] });
    } catch (err) {
      setActionError(err instanceof Error ? err.message : "Failed to delete scan");
    }
  };

  const handleRerun = async (id: string) => {
    setActionError(null);
    try {
      const created = await rerunScan(id);
      await queryClient.invalidateQueries({ queryKey: ["scans"] });
      router.push(`/console/scans/${created.id}`);
    } catch (err) {
      setActionError(err instanceof Error ? err.message : "Failed to re-run scan");
    }
  };

  const handleBulk = async (action: "delete" | "export") => {
    if (selectedIds.length === 0) return;
    if (action === "delete" && !window.confirm(`Delete ${selectedIds.length} selected scans?`)) {
      return;
    }
    setActionError(null);
    try {
      const res = await bulkScansAction(selectedIds, action);
      if (action === "export" && res.items) {
        downloadTextFile(
          `voxasec-bulk-scans.json`,
          JSON.stringify(res.items, null, 2),
          "application/json"
        );
      } else {
        setSelectedIds([]);
        await queryClient.invalidateQueries({ queryKey: ["scans"] });
      }
    } catch (err) {
      setActionError(err instanceof Error ? err.message : "Bulk action failed");
    }
  };

  return (
    <div className="mx-auto max-w-7xl space-y-6">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <Badge>Audit History</Badge>
          <h1 className="mt-2 text-2xl font-bold tracking-tight">Scan History</h1>
        </div>
        <Link href="/console/analyzer">
          <Button size="sm">
            <FileSearch className="h-4 w-4" />
            New Scan
          </Button>
        </Link>
      </div>

      {/* Filters */}
      <Card>
        <CardContent className="grid gap-3 p-4 md:grid-cols-3 lg:grid-cols-4">
          <div className="relative md:col-span-2">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[#71717A]" />
            <Input
              value={searchInput}
              onChange={(e) => setSearchInput(e.target.value)}
              placeholder="Search title, rule ID, or finding text..."
              aria-label="Search scans"
              className="pl-9"
            />
          </div>

          <Select
            aria-label="Filter by agent"
            value={agent}
            onChange={(e) => {
              setAgent(e.target.value);
              setPage(1);
            }}
          >
            <option value="all">All AI Agents</option>
            {SOURCE_AGENT_OPTIONS.map((opt) => (
              <option key={opt.value} value={opt.value}>
                {opt.label}
              </option>
            ))}
          </Select>

          <Select
            aria-label="Filter by language"
            value={language}
            onChange={(e) => {
              setLanguage(e.target.value);
              setPage(1);
            }}
          >
            <option value="all">All Languages</option>
            {SUPPORTED_LANGUAGES.map((lang) => (
              <option key={lang.id} value={lang.id}>
                {lang.label}
              </option>
            ))}
          </Select>

          <Select
            aria-label="Filter by status"
            value={status}
            onChange={(e) => {
              setStatus(e.target.value);
              setPage(1);
            }}
          >
            <option value="all">All Statuses</option>
            <option value="completed">Completed</option>
            <option value="queued">Queued</option>
            <option value="deterministic_scan">Deterministic Scan</option>
            <option value="package_check">Package Check</option>
            <option value="ai_analysis">AI Analysis</option>
            <option value="failed">Failed</option>
            <option value="cancelled">Cancelled</option>
          </Select>

          <Select
            aria-label="Filter by severity"
            value={severity}
            onChange={(e) => {
              setSeverity(e.target.value);
              setPage(1);
            }}
          >
            <option value="all">Any Severity</option>
            {SEVERITY_ORDER.map((sev) => (
              <option key={sev} value={sev}>
                Contains {sev}
              </option>
            ))}
          </Select>

          <Input
            type="date"
            aria-label="From date"
            value={from}
            onChange={(e) => {
              setFrom(e.target.value);
              setPage(1);
            }}
          />

          <Input
            type="date"
            aria-label="To date"
            value={to}
            onChange={(e) => {
              setTo(e.target.value);
              setPage(1);
            }}
          />

          <Select
            aria-label="Sort scans"
            value={sort}
            onChange={(e) => setSort(e.target.value as "date" | "score" | "findings")}
          >
            <option value="date">Sort: Newest</option>
            <option value="score">Sort: Highest Score</option>
            <option value="findings">Sort: Most Findings</option>
          </Select>
        </CardContent>
      </Card>

      {actionError && (
        <div className="rounded-xl border border-[#F43F3A]/40 bg-[#F43F3A]/10 px-4 py-2.5 text-xs text-[#FF8A80]">
          {actionError}
        </div>
      )}

      {selectedIds.length > 0 && (
        <div className="flex items-center justify-between rounded-xl border border-[#F43F3A]/35 bg-[#141414] px-4 py-2.5 text-xs">
          <span className="font-medium text-white">{selectedIds.length} scans selected</span>
          <div className="flex items-center gap-2">
            <Button size="sm" variant="secondary" onClick={() => void handleBulk("export")}>
              <Download className="h-3.5 w-3.5" />
              Export Selected
            </Button>
            <Button size="sm" variant="destructive" onClick={() => void handleBulk("delete")}>
              <Trash2 className="h-3.5 w-3.5" />
              Delete Selected
            </Button>
          </div>
        </div>
      )}

      {/* Table */}
      {isLoading ? (
        <Skeleton className="h-80 rounded-2xl" />
      ) : isError ? (
        <Card className="p-6 text-center">
          <p className="text-sm text-[#FF8A80]">
            {error instanceof Error ? error.message : "Unable to load scans."}
          </p>
          <Button variant="secondary" size="sm" className="mt-4" onClick={() => void refetch()}>
            <RefreshCw className="h-3.5 w-3.5" />
            Retry
          </Button>
        </Card>
      ) : !data || data.items.length === 0 ? (
        <Card className="p-10 text-center">
          <p className="text-sm font-medium text-white">No scans found</p>
          <p className="mt-1 text-xs text-[#71717A]">
            Run your first AI code scan or adjust your search filters.
          </p>
          <Link href="/console/analyzer" className="mt-4 inline-block">
            <Button size="sm">Run your first scan</Button>
          </Link>
        </Card>
      ) : (
        <Card>
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="border-b border-white/[0.08] bg-[#0E0E0E] font-mono text-[11px] uppercase tracking-wider text-[#71717A]">
                <tr>
                  <th className="w-10 px-4 py-3">
                    <input
                      type="checkbox"
                      aria-label="Select all scans"
                      checked={selectedIds.length === data.items.length && data.items.length > 0}
                      onChange={(e) =>
                        setSelectedIds(e.target.checked ? data.items.map((s) => s.id) : [])
                      }
                      className="accent-[#F43F3A]"
                    />
                  </th>
                  <th className="px-4 py-3">Target</th>
                  <th className="px-4 py-3">Status</th>
                  <th className="px-4 py-3">Language(s)</th>
                  <th className="px-4 py-3">Agent</th>
                  <th className="px-4 py-3">Score</th>
                  <th className="px-4 py-3">Findings</th>
                  <th className="px-4 py-3">Date</th>
                  <th className="px-4 py-3 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-white/[0.06]">
                {data.items.map((scan) => (
                  <tr
                    key={scan.id}
                    className="hover:bg-white/[0.02] cursor-pointer"
                    onClick={() => router.push(`/console/scans/${scan.id}`)}
                  >
                    <td className="px-4 py-3" onClick={(e) => e.stopPropagation()}>
                      <input
                        type="checkbox"
                        aria-label={`Select ${scan.title}`}
                        checked={selectedIds.includes(scan.id)}
                        onChange={() => toggleSelect(scan.id)}
                        className="accent-[#F43F3A]"
                      />
                    </td>
                    <td className="px-4 py-3 font-medium text-white">{scan.title}</td>
                    <td className="px-4 py-3">{renderStatusBadge(scan.status)}</td>
                    <td className="px-4 py-3 font-mono text-[#A1A1AA]">
                      {scan.languages.join(", ")}
                    </td>
                    <td className="px-4 py-3">
                      <Badge>{scan.sourceAgent}</Badge>
                    </td>
                    <td className="px-4 py-3 font-mono font-semibold text-white">
                      {scan.score} ({scan.grade})
                    </td>
                    <td className="px-4 py-3 font-mono text-[#A1A1AA]">{scan.findings.length}</td>
                    <td className="px-4 py-3 font-mono text-[#71717A]">
                      {new Date(scan.createdAt).toLocaleDateString()}
                    </td>
                    <td
                      className="px-4 py-3 text-right"
                      onClick={(e) => e.stopPropagation()}
                    >
                      <div className="inline-flex items-center gap-1">
                        <Button
                          size="icon"
                          variant="ghost"
                          aria-label={`Open ${scan.title}`}
                          onClick={() => router.push(`/console/scans/${scan.id}`)}
                        >
                          <ExternalLink className="h-3.5 w-3.5" />
                        </Button>
                        <Button
                          size="icon"
                          variant="ghost"
                          aria-label={`Export ${scan.title}`}
                          onClick={() =>
                            void exportScanReport(scan.id, "json").then((json) =>
                              downloadTextFile(`${scan.id}.json`, json, "application/json")
                            )
                          }
                        >
                          <Download className="h-3.5 w-3.5" />
                        </Button>
                        <Button
                          size="icon"
                          variant="ghost"
                          aria-label={`Re-run ${scan.title}`}
                          onClick={() => void handleRerun(scan.id)}
                        >
                          <RotateCw className="h-3.5 w-3.5" />
                        </Button>
                        <Button
                          size="icon"
                          variant="ghost"
                          aria-label={`Delete ${scan.title}`}
                          onClick={() => void handleDeleteOne(scan.id, scan.title)}
                        >
                          <Trash2 className="h-3.5 w-3.5 text-[#F43F3A]" />
                        </Button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          <div className="flex items-center justify-between border-t border-white/[0.08] px-4 py-3 text-xs text-[#A1A1AA]">
            <span>
              Page {page} of {totalPages} ({data.total} scans)
            </span>
            <div className="flex items-center gap-2">
              <Button
                variant="secondary"
                size="sm"
                disabled={page <= 1}
                onClick={() => setPage((p) => p - 1)}
              >
                <ChevronLeft className="h-3.5 w-3.5" />
                Prev
              </Button>
              <Button
                variant="secondary"
                size="sm"
                disabled={page >= totalPages}
                onClick={() => setPage((p) => p + 1)}
              >
                Next
                <ChevronRight className="h-3.5 w-3.5" />
              </Button>
            </div>
          </div>
        </Card>
      )}
    </div>
  );
}
