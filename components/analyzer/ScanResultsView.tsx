"use client";

import * as React from "react";
import {
  Check,
  Download,
  FileCode2,
  Filter,
  Search,
  Share2,
  ShieldCheck,
} from "lucide-react";
import { CodeEditor } from "@/components/analyzer/CodeEditor";
import { FindingDrawer } from "@/components/analyzer/FindingDrawer";
import { PackageResultsTable } from "@/components/analyzer/PackageResultsTable";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Select } from "@/components/ui/select";
import {
  IS_MOCK_API,
  exportScanReport,
  patchFinding,
  verifyFindingFix,
} from "@/lib/api/client";
import {
  CATEGORY_LABELS,
  SEVERITY_META,
  SEVERITY_ORDER,
} from "@/lib/utils/constants";
import {
  downloadTextFile,
  exportScanAsJson,
  exportScanAsMarkdown,
  exportScanAsSarif,
} from "@/lib/utils/export";
import type { Finding, FindingStatus, Scan, Severity } from "@/types";

export interface ScanResultsViewProps {
  initialScan: Scan;
  onBackToInput?: () => void;
}

export function ScanResultsView({ initialScan, onBackToInput }: ScanResultsViewProps) {
  const [scan, setScan] = React.useState<Scan>(initialScan);
  const [activeFileIdx, setActiveFileIdx] = React.useState(0);
  const [selectedFinding, setSelectedFinding] = React.useState<Finding | null>(null);
  const [activeLine, setActiveLine] = React.useState<number | null>(null);
  const [copiedLink, setCopiedLink] = React.useState(false);

  // Filters
  const [search, setSearch] = React.useState("");
  const [severityFilter, setSeverityFilter] = React.useState<string>("all");
  const [categoryFilter, setCategoryFilter] = React.useState<string>("all");
  const [detectorFilter, setDetectorFilter] = React.useState<string>("all");
  const [confidenceFilter, setConfidenceFilter] = React.useState<string>("all");
  const [fileFilter, setFileFilter] = React.useState<string>("all");
  const [statusFilter, setStatusFilter] = React.useState<"open" | "suppressed" | "all">("open");
  const [sortBy, setSortBy] = React.useState<"severity" | "line">("severity");
  const [groupByFile, setGroupByFile] = React.useState(false);

  React.useEffect(() => {
    setScan(initialScan);
    setActiveFileIdx(0);
    setSelectedFinding(null);
    setActiveLine(null);
  }, [initialScan]);

  const activeFile = scan.files[activeFileIdx] ?? scan.files[0];

  const severityCounts = React.useMemo(() => {
    const counts: Record<Severity, number> = {
      CRITICAL: 0,
      HIGH: 0,
      MEDIUM: 0,
      LOW: 0,
      INFO: 0,
    };
    scan.findings
      .filter((f) => f.status === "open")
      .forEach((f) => {
        counts[f.severity] += 1;
      });
    return counts;
  }, [scan.findings]);

  const suppressedCount = React.useMemo(
    () =>
      scan.findings.filter(
        (f) => f.status === "false_positive" || f.status === "accepted_risk"
      ).length,
    [scan.findings]
  );

  const filteredFindings = React.useMemo(() => {
    const q = search.trim().toLowerCase();
    const list = scan.findings.filter((f) => {
      if (statusFilter === "open" && f.status !== "open" && f.status !== "fixed") return false;
      if (
        statusFilter === "suppressed" &&
        f.status !== "false_positive" &&
        f.status !== "accepted_risk"
      ) {
        return false;
      }
      if (severityFilter !== "all" && f.severity !== severityFilter) return false;
      if (categoryFilter !== "all" && f.category !== categoryFilter) return false;
      if (detectorFilter !== "all" && f.detector !== detectorFilter) return false;
      if (confidenceFilter !== "all" && f.confidence !== confidenceFilter) return false;
      if (fileFilter !== "all" && f.file !== fileFilter) return false;
      if (q) {
        const hay = `${f.title} ${f.ruleId} ${f.file} ${f.description}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });

    return list.sort((a, b) => {
      if (sortBy === "line") return a.line - b.line;
      return SEVERITY_ORDER.indexOf(a.severity) - SEVERITY_ORDER.indexOf(b.severity);
    });
  }, [scan.findings, statusFilter, severityFilter, categoryFilter, detectorFilter, confidenceFilter, fileFilter, search, sortBy]);

  const handleSelectFinding = (finding: Finding) => {
    const fileIndex = scan.files.findIndex((f) => f.name === finding.file);
    if (fileIndex !== -1) setActiveFileIdx(fileIndex);
    setActiveLine(finding.line);
    setSelectedFinding(finding);
  };

  const handleUpdateFindingStatus = async (
    findingId: string,
    status: FindingStatus,
    reason?: string
  ) => {
    const updated = await patchFinding(findingId, { scanId: scan.id, status, reason });
    setScan((prev) => ({
      ...prev,
      findings: prev.findings.map((f) => (f.id === findingId ? updated : f)),
    }));
    setSelectedFinding((prev) => (prev?.id === findingId ? updated : prev));
  };

  const handleApplyFix = async (finding: Finding): Promise<{ verified: boolean }> => {
    if (!finding.suggestedFix) return { verified: false };
    const targetFile = scan.files.find((f) => f.name === finding.file);
    const patchedCode = targetFile
      ? targetFile.content.replace(finding.suggestedFix.before, finding.suggestedFix.after)
      : finding.suggestedFix.after;

    const res = await verifyFindingFix(
      finding.id,
      patchedCode,
      targetFile?.language ?? "typescript"
    );

    if (res.verified) {
      setScan((prev) => ({
        ...prev,
        files: prev.files.map((file) =>
          file.name !== finding.file ? file : { ...file, content: patchedCode }
        ),
        findings: prev.findings.map((f) => (f.id === finding.id ? res.finding : f)),
      }));
      setSelectedFinding((prev) => (prev?.id === finding.id ? res.finding : prev));
    }
    return { verified: res.verified };
  };

  const handleExport = async (format: "json" | "markdown" | "sarif") => {
    const ext = format === "json" ? "json" : format === "markdown" ? "md" : "sarif.json";
    const mime = format === "markdown" ? "text/markdown" : "application/json";

    if (!IS_MOCK_API) {
      const content = await exportScanReport(scan.id, format);
      downloadTextFile(`${scan.id}.${ext}`, content, mime);
      return;
    }

    const content =
      format === "json"
        ? exportScanAsJson(scan)
        : format === "markdown"
          ? exportScanAsMarkdown(scan)
          : exportScanAsSarif(scan);
    downloadTextFile(`${scan.id}.${ext}`, content, mime);
  };

  const handleShareLink = async () => {
    const base = process.env.NEXT_PUBLIC_APP_URL ?? window.location.origin;
    await navigator.clipboard.writeText(`${base}/console/scans/${scan.id}`);
    setCopiedLink(true);
    setTimeout(() => setCopiedLink(false), 1800);
  };

  const fileFindings = React.useMemo(
    () =>
      activeFile
        ? filteredFindings.filter((f) => f.file === activeFile.name)
        : filteredFindings,
    [filteredFindings, activeFile]
  );

  const groupedByFile = React.useMemo(() => {
    const map = new Map<string, Finding[]>();
    filteredFindings.forEach((f) => {
      const arr = map.get(f.file) ?? [];
      arr.push(f);
      map.set(f.file, arr);
    });
    return Array.from(map.entries());
  }, [filteredFindings]);

  return (
    <div className="space-y-6">
      {/* Top Score & Export Bar */}
      <Card>
        <CardContent className="flex flex-col gap-5 p-5 lg:flex-row lg:items-center lg:justify-between">
          <div className="flex flex-wrap items-center gap-5">
            <div className="flex items-center gap-3.5">
              <div className="flex h-14 w-14 flex-col items-center justify-center rounded-2xl border border-[#F43F3A]/40 bg-[#F43F3A]/10">
                <span className="font-mono text-xl font-bold text-white">{scan.score}</span>
                <span className="font-mono text-[10px] text-[#FF8A80]">
                  GRADE {scan.grade}
                </span>
              </div>
              <div>
                <div className="flex flex-wrap items-center gap-2">
                  <h2 className="text-lg font-semibold text-white">{scan.title}</h2>
                  <Badge>{scan.languages.join(", ")}</Badge>
                  <Badge variant="outline">Agent: {scan.sourceAgent}</Badge>
                </div>
                <p className="mt-1 text-xs text-[#A1A1AA]">
                  Completed in {scan.durationMs}ms &bull; {scan.findings.length} total findings
                  {scan.engines && (
                    <>
                      {" "}
                      &bull; Engines: deterministic, semgrep ({scan.engines.semgrep})
                      {scan.engines.ai.enabled ? `, AI (${scan.engines.ai.provider})` : ""}
                    </>
                  )}
                </p>
                {scan.scoreBreakdown && (
                  <p className="mt-0.5 font-mono text-[10px] text-[#71717A]">
                    Penalties: CRIT -{scan.scoreBreakdown.criticalPenalty} | HIGH -
                    {scan.scoreBreakdown.highPenalty} | MED -{scan.scoreBreakdown.mediumPenalty} | LOW -
                    {scan.scoreBreakdown.lowPenalty}
                  </p>
                )}
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              {SEVERITY_ORDER.map((sev) => {
                const meta = SEVERITY_META[sev];
                return (
                  <span
                    key={sev}
                    className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1 font-mono text-[11px] ${meta.bgClass} ${meta.textClass} ${meta.borderClass}`}
                  >
                    <span>{sev}</span>
                    <span className="font-bold">{severityCounts[sev]}</span>
                  </span>
                );
              })}
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {onBackToInput && (
              <Button type="button" variant="secondary" size="sm" onClick={onBackToInput}>
                New Scan
              </Button>
            )}
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={() => void handleExport("json")}
            >
              <Download className="h-3.5 w-3.5" />
              JSON
            </Button>
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={() => void handleExport("markdown")}
            >
              <Download className="h-3.5 w-3.5" />
              MD
            </Button>
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={() => void handleExport("sarif")}
            >
              <Download className="h-3.5 w-3.5" />
              SARIF
            </Button>
            <Button type="button" variant="secondary" size="sm" onClick={() => void handleShareLink()}>
              {copiedLink ? <Check className="h-3.5 w-3.5 text-emerald-400" /> : <Share2 className="h-3.5 w-3.5" />}
              {copiedLink ? "Link Copied" : "Share"}
            </Button>
          </div>
        </CardContent>
      </Card>

      {/* Split Layout: Findings List (left) + Monaco Viewer (right) */}
      <div className="grid gap-6 xl:grid-cols-[440px_1fr]">
        {/* Left: Findings List */}
        <Card className="flex flex-col">
          <div className="space-y-3 border-b border-white/[0.08] p-4">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2 text-sm font-semibold text-white">
                <Filter className="h-4 w-4 text-[#F43F3A]" />
                Findings ({filteredFindings.length})
              </div>
              <button
                type="button"
                onClick={() => setGroupByFile((v) => !v)}
                className="font-mono text-[11px] text-[#A1A1AA] hover:text-white cursor-pointer"
              >
                {groupByFile ? "Flat list" : "Group by file"}
              </button>
            </div>

            <div className="relative">
              <Search className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-[#71717A]" />
              <Input
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Filter by rule, file, or title..."
                className="h-8 pl-8 text-xs"
              />
            </div>

            <div className="grid grid-cols-2 gap-2">
              <Select
                aria-label="Filter by severity"
                value={severityFilter}
                onChange={(e) => setSeverityFilter(e.target.value)}
                className="h-8 text-xs"
              >
                <option value="all">All Severities</option>
                {SEVERITY_ORDER.map((s) => (
                  <option key={s} value={s}>
                    {s}
                  </option>
                ))}
              </Select>

              <Select
                aria-label="Filter by detector"
                value={detectorFilter}
                onChange={(e) => setDetectorFilter(e.target.value)}
                className="h-8 text-xs"
              >
                <option value="all">All Detectors</option>
                <option value="deterministic">Deterministic Only</option>
                <option value="ai">AI-Assisted Only</option>
              </Select>

              <Select
                aria-label="Filter by confidence"
                value={confidenceFilter}
                onChange={(e) => setConfidenceFilter(e.target.value)}
                className="h-8 text-xs"
              >
                <option value="all">All Confidences</option>
                <option value="CONFIRMED">Confirmed</option>
                <option value="HIGH">High</option>
                <option value="MEDIUM">Medium</option>
                <option value="LOW">Low</option>
              </Select>

              <Select
                aria-label="Filter by file"
                value={fileFilter}
                onChange={(e) => setFileFilter(e.target.value)}
                className="h-8 text-xs"
              >
                <option value="all">All Files</option>
                {scan.files.map((f) => (
                  <option key={f.name} value={f.name}>
                    {f.name}
                  </option>
                ))}
              </Select>

              <Select
                aria-label="Filter by category"
                value={categoryFilter}
                onChange={(e) => setCategoryFilter(e.target.value)}
                className="h-8 text-xs col-span-2"
              >
                <option value="all">All Categories</option>
                {(Object.keys(CATEGORY_LABELS) as (keyof typeof CATEGORY_LABELS)[]).map((cat) => (
                  <option key={cat} value={cat}>
                    {CATEGORY_LABELS[cat]}
                  </option>
                ))}
              </Select>

              <Select
                aria-label="Filter by status"
                value={statusFilter}
                onChange={(e) => setStatusFilter(e.target.value as "open" | "suppressed" | "all")}
                className="h-8 text-xs"
              >
                <option value="open">Open &amp; Fixed</option>
                <option value="suppressed">Suppressed ({suppressedCount})</option>
                <option value="all">All Statuses</option>
              </Select>

              <Select
                aria-label="Sort findings"
                value={sortBy}
                onChange={(e) => setSortBy(e.target.value as "severity" | "line")}
                className="h-8 text-xs"
              >
                <option value="severity">Sort: Severity</option>
                <option value="line">Sort: Line #</option>
              </Select>
            </div>
          </div>

          <div className="max-h-[520px] flex-1 space-y-2 overflow-y-auto p-3">
            {filteredFindings.length === 0 ? (
              <div className="flex flex-col items-center justify-center py-12 text-center">
                <ShieldCheck className="h-8 w-8 text-emerald-400" />
                <p className="mt-2 text-sm font-medium text-white">No findings match filters</p>
                <p className="mt-1 text-xs text-[#71717A]">
                  Adjust filters or check Suppressed items.
                </p>
              </div>
            ) : groupByFile ? (
              groupedByFile.map(([fileName, items]) => (
                <div key={fileName} className="space-y-1.5">
                  <p className="px-1 pt-2 font-mono text-[11px] uppercase tracking-wider text-[#A1A1AA]">
                    {fileName} ({items.length})
                  </p>
                  {items.map((f) => (
                    <FindingRow
                      key={f.id}
                      finding={f}
                      selected={selectedFinding?.id === f.id}
                      onSelect={handleSelectFinding}
                    />
                  ))}
                </div>
              ))
            ) : (
              filteredFindings.map((f) => (
                <FindingRow
                  key={f.id}
                  finding={f}
                  selected={selectedFinding?.id === f.id}
                  onSelect={handleSelectFinding}
                />
              ))
            )}
          </div>
        </Card>

        {/* Right: Annotated Monaco Viewer */}
        <Card className="flex flex-col">
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-white/[0.08] px-4 py-3">
            <div className="flex flex-wrap items-center gap-1.5">
              {scan.files.map((file, idx) => (
                <button
                  key={file.name}
                  type="button"
                  onClick={() => {
                    setActiveFileIdx(idx);
                    setActiveLine(null);
                  }}
                  className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 font-mono text-xs transition-colors cursor-pointer ${
                    idx === activeFileIdx
                      ? "border border-[#F43F3A]/40 bg-[#F43F3A]/10 text-white"
                      : "border border-transparent text-[#A1A1AA] hover:bg-white/[0.05] hover:text-white"
                  }`}
                >
                  <FileCode2 className="h-3.5 w-3.5 text-[#F43F3A]" />
                  {file.name}
                </button>
              ))}
            </div>
            <span className="font-mono text-[11px] text-[#71717A]">
              Click a finding to jump to line &amp; inspect diff
            </span>
          </div>

          <div className="p-4">
            {activeFile && (
              <CodeEditor
                value={activeFile.content}
                language={activeFile.language}
                readOnly
                height="500px"
                findings={fileFindings}
                activeLine={activeLine}
              />
            )}
          </div>
        </Card>
      </div>

      {/* Package Verification Table */}
      <PackageResultsTable packages={scan.packages} />

      {/* Finding Detail Drawer */}
      <FindingDrawer
        finding={selectedFinding}
        language={activeFile?.language ?? "typescript"}
        onClose={() => setSelectedFinding(null)}
        onApplyFix={handleApplyFix}
        onUpdateStatus={handleUpdateFindingStatus}
      />
    </div>
  );
}

function FindingRow({
  finding,
  selected,
  onSelect,
}: {
  finding: Finding;
  selected: boolean;
  onSelect: (f: Finding) => void;
}) {
  const sev = SEVERITY_META[finding.severity];
  return (
    <button
      type="button"
      onClick={() => onSelect(finding)}
      className={`w-full rounded-xl border p-3 text-left transition-colors cursor-pointer ${
        selected
          ? "border-[#F43F3A]/60 bg-[#F43F3A]/10"
          : "border-white/[0.08] bg-[#0A0A0A] hover:border-white/[0.16] hover:bg-[#141414]"
      }`}
    >
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-1.5">
          <span
            className={`rounded-full border px-2 py-0.5 font-mono text-[10px] font-semibold ${sev.bgClass} ${sev.textClass} ${sev.borderClass}`}
          >
            {finding.severity}
          </span>
          <Badge variant={finding.detector === "deterministic" ? "deterministic" : "ai"}>
            {finding.detector === "deterministic" ? "DET" : "AI"}
          </Badge>
          {finding.status === "fixed" && (
            <Badge className="border-emerald-500/40 bg-emerald-500/15 text-emerald-300">
              Fixed
            </Badge>
          )}
        </div>
        <span className="font-mono text-[11px] text-[#71717A]">
          {finding.file}:{finding.line}
        </span>
      </div>
      <p className="mt-2 text-xs font-semibold text-white">{finding.title}</p>
      <p className="mt-1 line-clamp-2 text-[11px] text-[#A1A1AA]">{finding.description}</p>
    </button>
  );
}
