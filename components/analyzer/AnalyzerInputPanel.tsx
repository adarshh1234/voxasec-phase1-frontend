"use client";

import * as React from "react";
import {
  AlertTriangle,
  Bot,
  Code2,
  FileUp,
  GitBranch,
  Info,
  Loader2,
  Play,
  Sparkles,
  Trash2,
  XCircle,
} from "lucide-react";
import { CodeEditor } from "@/components/analyzer/CodeEditor";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Select } from "@/components/ui/select";
import { Switch } from "@/components/ui/switch";
import { Tabs } from "@/components/ui/tabs";
import {
  CATEGORY_LABELS,
  SOURCE_AGENT_OPTIONS,
} from "@/lib/utils/constants";
import {
  SUPPORTED_LANGUAGES,
  detectLanguageFromCode,
  detectLanguageFromFilename,
} from "@/lib/utils/languages";
import {
  MAX_TOTAL_UPLOAD_BYTES,
  MAX_UPLOAD_FILES,
  isLikelyBinaryContent,
  sanitizeFilename,
  validateUploadedFile,
} from "@/lib/utils/sanitize";
import type {
  AnalysisChecks,
  CreateScanRequest,
  ScanFileInput,
  ScanStatus,
  SourceAgent,
} from "@/types";

export interface AnalyzerInputPanelProps {
  onAnalyze: (request: CreateScanRequest) => void;
  scanStatus: ScanStatus | "idle";
  onCancel: () => void;
  errorMessage: string | null;
}

const PROGRESS_LABELS: Record<string, string> = {
  queued: "Queuing scan in sandbox...",
  deterministic_scan: "Running deterministic AST, secret & pattern checks...",
  package_check: "Verifying imported packages against registries...",
  ai_analysis: "Running AI-assisted semantic review...",
};

const SAMPLE_INPUT_SNIPPET = {
  filename: "agent-generated-auth.ts",
  language: "typescript",
  sourceAgent: "cursor" as const,
  content: `import express from "express";
import { exec } from "child_process";
import crypto from "crypto";
import { fastJwtVerify } from "express-jwt-shield-pro";
import db from "./db";

const app = express();
const JWT_SECRET = "vox_live_994812_hardcoded_secret_key_do_not_use";

app.use((req, res, next) => {
  res.setHeader("Access-Control-Allow-Origin", "*");
  next();
});

app.get("/api/user", async (req, res) => {
  const userId = String(req.query.id ?? "");
  const rows = db.query(\`SELECT * FROM users WHERE id = '\${userId}'\`);
  const tokenHash = crypto.createHash("md5").update(userId).digest("hex");

  for (let i = 0; i <= rows.length; i++) {
    if (rows[i].isAdmin) {
      return res.json({ user: rows[i], tokenHash });
    }
  }
  return res.status(404).json({ error: "Not found" });
});

app.post("/api/diagnostics", (req, res) => {
  const host = String(req.body.host ?? "");
  exec("ping -c 1 " + host, (err, stdout) => {
    if (err) return res.status(500).send(err.message);
    res.send(stdout);
  });
});

export default app;
`,
};

export function AnalyzerInputPanel({
  onAnalyze,
  scanStatus,
  onCancel,
  errorMessage,
}: AnalyzerInputPanelProps) {
  const [inputMode, setInputMode] = React.useState<"paste" | "upload" | "github">("paste");
  const [filename, setFilename] = React.useState("snippet.ts");
  const [language, setLanguage] = React.useState("typescript");
  const [autoDetect, setAutoDetect] = React.useState(true);
  const [code, setCode] = React.useState("");

  const [uploadedFiles, setUploadedFiles] = React.useState<ScanFileInput[]>([]);
  const [uploadError, setUploadError] = React.useState<string | null>(null);
  const [isDragging, setIsDragging] = React.useState(false);

  const [repoUrl, setRepoUrl] = React.useState("");
  const [githubRef, setGithubRef] = React.useState("");
  const [githubToken, setGithubToken] = React.useState("");
  const [sourceAgent, setSourceAgent] = React.useState<SourceAgent>("unknown");

  const [checks, setChecks] = React.useState<AnalysisChecks>({
    bugs_logic: true,
    security_vulnerability: true,
    secrets_credentials: true,
    hallucinated_package: true,
    insecure_config: true,
    performance: true,
    deprecated_api: true,
    code_quality: true,
  });

  const [includeAiAnalysis, setIncludeAiAnalysis] = React.useState(true);
  const [aiConsentConfirmed, setAiConsentConfirmed] = React.useState(true);
  const [validationError, setValidationError] = React.useState<string | null>(null);

  const isRunning =
    scanStatus === "queued" ||
    scanStatus === "deterministic_scan" ||
    scanStatus === "package_check" ||
    scanStatus === "ai_analysis";

  const handleCodeChange = (next: string) => {
    setCode(next);
    setValidationError(null);
    if (autoDetect && next.trim().length > 15) {
      setLanguage(detectLanguageFromCode(next));
    }
  };

  const handleLoadSample = () => {
    setInputMode("paste");
    setFilename(SAMPLE_INPUT_SNIPPET.filename);
    setLanguage(SAMPLE_INPUT_SNIPPET.language);
    setSourceAgent(SAMPLE_INPUT_SNIPPET.sourceAgent);
    setCode(SAMPLE_INPUT_SNIPPET.content);
    setValidationError(null);
  };

  const processFileList = async (fileList: FileList | null) => {
    if (!fileList || fileList.length === 0) return;
    setUploadError(null);

    const incoming = Array.from(fileList);
    if (uploadedFiles.length + incoming.length > MAX_UPLOAD_FILES) {
      setUploadError(`Maximum ${MAX_UPLOAD_FILES} files allowed per scan.`);
      return;
    }

    const totalSize = incoming.reduce((sum, f) => sum + f.size, 0);
    if (totalSize > MAX_TOTAL_UPLOAD_BYTES) {
      setUploadError("Total upload size exceeds 2 MB limit.");
      return;
    }

    const nextFiles: ScanFileInput[] = [];
    for (const file of incoming) {
      const check = validateUploadedFile({ name: file.name, size: file.size });
      if (!check.valid) {
        setUploadError(check.error ?? "Invalid file.");
        return;
      }
      const text = await file.text();
      if (isLikelyBinaryContent(text)) {
        setUploadError(`File "${file.name}" appears to contain binary data.`);
        return;
      }
      const safeName = sanitizeFilename(file.name);
      const detectedLang =
        detectLanguageFromFilename(safeName) ?? detectLanguageFromCode(text);
      nextFiles.push({
        name: safeName,
        language: detectedLang,
        content: text,
      });
    }

    setUploadedFiles((prev) => [...prev, ...nextFiles]);
  };

  const handleSubmit = () => {
    setValidationError(null);

    if (includeAiAnalysis && !aiConsentConfirmed) {
      setValidationError(
        "Confirm consent to send code for AI-assisted analysis, or disable the AI-assisted toggle."
      );
      return;
    }

    let files: ScanFileInput[] = [];
    if (inputMode === "paste") {
      if (!code.trim()) {
        setValidationError("Paste code or load the sample AI-generated code before analyzing.");
        return;
      }
      files = [
        {
          name: sanitizeFilename(filename.trim() || "snippet.txt"),
          language,
          content: code,
        },
      ];
    } else if (inputMode === "upload") {
      if (uploadedFiles.length === 0) {
        setValidationError("Upload at least one source file to analyze.");
        return;
      }
      files = uploadedFiles;
    } else {
      if (!/^https:\/\/github\.com\/[a-zA-Z0-9_.-]+\/[a-zA-Z0-9_.-]+(?:\/(?:pull\/\d+|tree\/[a-zA-Z0-9_./-]+))?\/?$/.test(repoUrl.trim())) {
        setValidationError("Enter a valid GitHub URL (https://github.com/owner/repo or .../pull/123).");
        return;
      }
      onAnalyze({
        inputMode: "github",
        repoUrl: repoUrl.trim(),
        githubRef: githubRef.trim() || undefined,
        githubToken: githubToken.trim() || undefined,
        sourceAgent,
        options: {
          checks,
          includeAiAnalysis,
          aiConsentConfirmed: includeAiAnalysis ? aiConsentConfirmed : false,
        },
      });
      return;
    }

    onAnalyze({
      inputMode,
      files,
      sourceAgent,
      options: {
        checks,
        includeAiAnalysis,
        aiConsentConfirmed: includeAiAnalysis ? aiConsentConfirmed : false,
      },
    });
  };

  return (
    <div className="grid gap-6 xl:grid-cols-[1fr_360px]">
      {/* Left: Code Input */}
      <Card>
        <CardHeader className="flex flex-col gap-4 border-b border-white/[0.08] pb-4 sm:flex-row sm:items-center sm:justify-between">
          <Tabs
            value={inputMode}
            onChange={setInputMode}
            items={[
              { value: "paste", label: "Paste Code", icon: <Code2 className="h-3.5 w-3.5" /> },
              {
                value: "upload",
                label: "Upload Files",
                icon: <FileUp className="h-3.5 w-3.5" />,
                badge: uploadedFiles.length > 0 ? uploadedFiles.length : undefined,
              },
              { value: "github", label: "GitHub Repo / PR", icon: <GitBranch className="h-3.5 w-3.5" /> },
            ]}
          />

          <Button type="button" variant="secondary" size="sm" onClick={handleLoadSample}>
            <Sparkles className="h-3.5 w-3.5 text-[#F43F3A]" />
            Load sample AI-generated code
          </Button>
        </CardHeader>

        <CardContent className="pt-5">
          {inputMode === "paste" && (
            <div className="space-y-4">
              <div className="flex flex-wrap items-center gap-3">
                <div className="min-w-[180px] flex-1">
                  <label htmlFor="analyzer-filename" className="sr-only">
                    Filename
                  </label>
                  <Input
                    id="analyzer-filename"
                    value={filename}
                    onChange={(e) => {
                      setFilename(e.target.value);
                      const byExt = detectLanguageFromFilename(e.target.value);
                      if (byExt && autoDetect) setLanguage(byExt);
                    }}
                    placeholder="Filename (e.g. auth.ts)"
                    className="font-mono text-xs"
                  />
                </div>

                <div className="w-48">
                  <label htmlFor="analyzer-language" className="sr-only">
                    Language
                  </label>
                  <Select
                    id="analyzer-language"
                    value={language}
                    onChange={(e) => {
                      setAutoDetect(false);
                      setLanguage(e.target.value);
                    }}
                  >
                    {SUPPORTED_LANGUAGES.map((lang) => (
                      <option key={lang.id} value={lang.id}>
                        {lang.label}
                      </option>
                    ))}
                  </Select>
                </div>

                <label className="flex items-center gap-2 text-xs text-[#A1A1AA]">
                  <Switch
                    checked={autoDetect}
                    onCheckedChange={setAutoDetect}
                    aria-label="Auto-detect language"
                  />
                  Auto-detect
                </label>
              </div>

              <CodeEditor
                value={code}
                language={language}
                onChange={handleCodeChange}
                height="430px"
              />
            </div>
          )}

          {inputMode === "upload" && (
            <div className="space-y-4">
              <div
                onDragOver={(e) => {
                  e.preventDefault();
                  setIsDragging(true);
                }}
                onDragLeave={() => setIsDragging(false)}
                onDrop={(e) => {
                  e.preventDefault();
                  setIsDragging(false);
                  void processFileList(e.dataTransfer.files);
                }}
                className={`flex flex-col items-center justify-center rounded-2xl border-2 border-dashed p-10 text-center transition-colors ${
                  isDragging
                    ? "border-[#F43F3A] bg-[#F43F3A]/10"
                    : "border-white/[0.12] bg-[#0A0A0A]"
                }`}
              >
                <FileUp className="h-8 w-8 text-[#F43F3A]" />
                <p className="mt-3 text-sm font-medium text-white">
                  Drag &amp; drop source files here
                </p>
                <p className="mt-1 text-xs text-[#71717A]">
                  Up to {MAX_UPLOAD_FILES} files, 512 KB per file (2 MB total). Binary files are
                  rejected client-side.
                </p>
                <label className="mt-4 inline-flex cursor-pointer items-center gap-2 rounded-lg border border-white/[0.12] bg-[#1A1A1A] px-4 py-2 text-xs font-medium text-white hover:bg-white/[0.08]">
                  Browse Files
                  <input
                    type="file"
                    multiple
                    className="hidden"
                    onChange={(e) => void processFileList(e.target.files)}
                  />
                </label>
              </div>

              {uploadError && (
                <div className="rounded-xl border border-[#F43F3A]/40 bg-[#F43F3A]/10 px-4 py-2.5 text-xs text-[#FF8A80]">
                  {uploadError}
                </div>
              )}

              {uploadedFiles.length > 0 && (
                <div className="space-y-2">
                  <p className="font-mono text-[11px] uppercase tracking-wider text-[#A1A1AA]">
                    Queued Files ({uploadedFiles.length})
                  </p>
                  <ul className="divide-y divide-white/[0.08] rounded-xl border border-white/[0.08] bg-[#0A0A0A]">
                    {uploadedFiles.map((file, idx) => (
                      <li
                        key={`${file.name}-${idx}`}
                        className="flex items-center justify-between px-4 py-2.5 text-xs"
                      >
                        <div className="flex items-center gap-3">
                          <span className="font-mono text-white">{file.name}</span>
                          <Badge>{file.language}</Badge>
                        </div>
                        <button
                          type="button"
                          onClick={() =>
                            setUploadedFiles((prev) => prev.filter((_, i) => i !== idx))
                          }
                          aria-label={`Remove ${file.name}`}
                          className="text-[#71717A] hover:text-[#F43F3A] cursor-pointer"
                        >
                          <Trash2 className="h-4 w-4" />
                        </button>
                      </li>
                    ))}
                  </ul>
                </div>
              )}
            </div>
          )}

          {inputMode === "github" && (
            <div className="space-y-4 rounded-xl border border-white/[0.08] bg-[#0A0A0A] p-6">
              <div className="flex items-center gap-2">
                <Badge>GitHub API</Badge>
                <span className="text-xs text-[#A1A1AA]">
                  Fetches repository or Pull Request files via api.github.com.
                </span>
              </div>
              <div>
                <label
                  htmlFor="github-url"
                  className="mb-1.5 block text-xs font-medium text-[#A1A1AA]"
                >
                  GitHub Repository or Pull Request URL
                </label>
                <Input
                  id="github-url"
                  value={repoUrl}
                  onChange={(e) => setRepoUrl(e.target.value)}
                  placeholder="https://github.com/owner/repo or .../pull/123"
                  className="font-mono text-xs"
                />
              </div>
              <div>
                <label
                  htmlFor="github-ref"
                  className="mb-1.5 block text-xs font-medium text-[#A1A1AA]"
                >
                  Branch / Tag / Ref (optional)
                </label>
                <Input
                  id="github-ref"
                  value={githubRef}
                  onChange={(e) => setGithubRef(e.target.value)}
                  placeholder="main"
                  className="font-mono text-xs"
                />
              </div>
              <div>
                <label
                  htmlFor="github-token"
                  className="mb-1.5 block text-xs font-medium text-[#A1A1AA]"
                >
                  GitHub Personal Access Token (in-memory only, never persisted)
                </label>
                <Input
                  id="github-token"
                  type="password"
                  autoComplete="off"
                  value={githubToken}
                  onChange={(e) => setGithubToken(e.target.value)}
                  placeholder="ghp_... (required for private repos or higher rate limits)"
                  className="font-mono text-xs"
                />
              </div>
            </div>
          )}
        </CardContent>
      </Card>

      {/* Right: Options & Run Controls */}
      <div className="space-y-4">
        <Card>
          <CardHeader className="pb-3">
            <CardTitle className="flex items-center gap-2 text-sm">
              <Bot className="h-4 w-4 text-[#F43F3A]" />
              Source AI Agent
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-2.5">
            <Select
              aria-label="Source AI agent"
              value={sourceAgent}
              onChange={(e) => setSourceAgent(e.target.value as SourceAgent)}
            >
              {SOURCE_AGENT_OPTIONS.map((opt) => (
                <option key={opt.value} value={opt.value}>
                  {opt.label}
                </option>
              ))}
            </Select>
            <p className="flex items-start gap-1.5 text-[11px] text-[#71717A]">
              <Info className="mt-0.5 h-3.5 w-3.5 shrink-0" />
              <span>
                Authorship is self-reported for telemetry. &ldquo;Unknown&rdquo; is valid; VOXASEC
                never claims AI-authorship certainty.
              </span>
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="pb-3">
            <CardTitle className="text-sm">Detection Checks</CardTitle>
          </CardHeader>
          <CardContent className="space-y-2.5">
            {(Object.keys(CATEGORY_LABELS) as (keyof AnalysisChecks)[]).map((key) => (
              <label
                key={key}
                className="flex items-center justify-between gap-3 rounded-lg px-1 py-1 text-xs text-[#A1A1AA] hover:text-white cursor-pointer"
              >
                <span>{CATEGORY_LABELS[key]}</span>
                <Switch
                  checked={checks[key]}
                  onCheckedChange={(val) =>
                    setChecks((prev) => ({ ...prev, [key]: val }))
                  }
                />
              </label>
            ))}

            <div className="mt-3 border-t border-white/[0.08] pt-3">
              <label className="flex items-center justify-between gap-3 text-xs font-medium text-white cursor-pointer">
                <span>Include AI-assisted analysis</span>
                <Switch
                  checked={includeAiAnalysis}
                  onCheckedChange={setIncludeAiAnalysis}
                />
              </label>
              <p className="mt-1.5 text-[11px] text-[#71717A]">
                Code is not sent to external LLMs without explicit consent. AI findings are always
                labeled separately from deterministic rules.
              </p>

              {includeAiAnalysis && (
                <label className="mt-2.5 flex items-start gap-2 rounded-lg border border-white/[0.08] bg-[#0A0A0A] p-2.5 text-[11px] text-[#A1A1AA] cursor-pointer">
                  <input
                    type="checkbox"
                    checked={aiConsentConfirmed}
                    onChange={(e) => setAiConsentConfirmed(e.target.checked)}
                    className="mt-0.5 accent-[#F43F3A]"
                  />
                  <span>I consent to run AI-assisted advisory inspection on this submission.</span>
                </label>
              )}
            </div>
          </CardContent>
        </Card>

        {(validationError || errorMessage) && (
          <div className="flex items-start gap-2 rounded-xl border border-[#F43F3A]/40 bg-[#F43F3A]/10 p-3 text-xs text-[#FF8A80]">
            <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-[#F43F3A]" />
            <span>{validationError ?? errorMessage}</span>
          </div>
        )}

        {isRunning ? (
          <div className="space-y-3 rounded-2xl border border-[#F43F3A]/35 bg-[#141414] p-4">
            <div className="flex items-center gap-2.5 text-xs font-medium text-white">
              <Loader2 className="h-4 w-4 animate-spin text-[#F43F3A]" />
              <span>{PROGRESS_LABELS[scanStatus] ?? "Analyzing..."}</span>
            </div>
            <div className="h-1.5 w-full overflow-hidden rounded-full bg-white/[0.08]">
              <div
                className={`h-full bg-[#F43F3A] transition-all duration-300 ${
                  scanStatus === "queued"
                    ? "w-1/4"
                    : scanStatus === "deterministic_scan"
                      ? "w-1/2"
                      : scanStatus === "package_check"
                        ? "w-3/4"
                        : "w-11/12"
                }`}
              />
            </div>
            <Button type="button" variant="secondary" size="sm" onClick={onCancel} className="w-full">
              <XCircle className="h-3.5 w-3.5" />
              Cancel Scan
            </Button>
          </div>
        ) : (
          <Button type="button" size="lg" onClick={handleSubmit} className="w-full">
            <Play className="h-4 w-4" />
            Analyze Code
          </Button>
        )}
      </div>
    </div>
  );
}
