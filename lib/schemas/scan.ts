import { z } from "zod";
import { FindingSchema } from "./finding";

export const SourceAgentSchema = z.enum([
  "cursor",
  "claude",
  "chatgpt",
  "antigravity",
  "copilot",
  "gemini",
  "devin",
  "other",
  "unknown",
]);
export type SourceAgent = z.infer<typeof SourceAgentSchema>;

export const PackageStatusSchema = z.enum([
  "KNOWN",
  "UNKNOWN",
  "UNAVAILABLE",
  "SUSPICIOUS",
  "MALICIOUS",
]);
export type PackageStatus = z.infer<typeof PackageStatusSchema>;

export const PackageResultSchema = z.object({
  name: z.string(),
  ecosystem: z.string(),
  version: z.string().optional(),
  status: PackageStatusSchema,
  evidence: z.string(),
  registryUrl: z.string().optional(),
});
export type PackageResult = z.infer<typeof PackageResultSchema>;

export const AnalysisChecksSchema = z.object({
  bugs_logic: z.boolean(),
  security_vulnerability: z.boolean(),
  secrets_credentials: z.boolean(),
  hallucinated_package: z.boolean(),
  insecure_config: z.boolean(),
  performance: z.boolean(),
  deprecated_api: z.boolean(),
  code_quality: z.boolean(),
});
export type AnalysisChecks = z.infer<typeof AnalysisChecksSchema>;

export const ScanOptionsSchema = z.object({
  checks: AnalysisChecksSchema,
  includeAiAnalysis: z.boolean(),
  aiConsentConfirmed: z.boolean(),
});
export type ScanOptions = z.infer<typeof ScanOptionsSchema>;

export const ScanFileInputSchema = z.object({
  name: z.string().min(1),
  language: z.string().min(1),
  content: z.string().min(1),
});
export type ScanFileInput = z.infer<typeof ScanFileInputSchema>;

export const ScanStatusSchema = z.enum([
  "queued",
  "deterministic_scan",
  "package_check",
  "ai_analysis",
  "completed",
  "failed",
  "cancelled",
]);
export type ScanStatus = z.infer<typeof ScanStatusSchema>;

export const CreateScanRequestSchema = z.object({
  inputMode: z.enum(["paste", "upload", "github"]),
  files: z.array(ScanFileInputSchema).optional(),
  repoUrl: z.string().optional(),
  githubToken: z.string().optional(),
  githubRef: z.string().optional(),
  sourceAgent: SourceAgentSchema,
  options: ScanOptionsSchema,
});
export type CreateScanRequest = z.infer<typeof CreateScanRequestSchema>;

export const ScanSchema = z.object({
  id: z.string(),
  title: z.string(),
  status: ScanStatusSchema,
  languages: z.array(z.string()),
  sourceAgent: SourceAgentSchema,
  options: ScanOptionsSchema,
  score: z.number().min(0).max(100),
  grade: z.enum(["A", "B", "C", "D", "F"]),
  scoreBreakdown: z
    .object({
      criticalPenalty: z.number(),
      highPenalty: z.number(),
      mediumPenalty: z.number(),
      lowPenalty: z.number(),
      infoPenalty: z.number(),
    })
    .optional(),
  engines: z
    .object({
      deterministic: z.boolean(),
      semgrep: z.enum(["disabled", "available", "skipped_missing"]),
      ai: z.object({
        enabled: z.boolean(),
        provider: z.string(),
        model: z.string().optional(),
      }),
    })
    .optional(),
  findings: z.array(FindingSchema),
  packages: z.array(PackageResultSchema),
  files: z.array(ScanFileInputSchema),
  durationMs: z.number().nonnegative(),
  createdAt: z.string(),
});
export type Scan = z.infer<typeof ScanSchema>;
