import { z } from "zod";

export const SeveritySchema = z.enum(["CRITICAL", "HIGH", "MEDIUM", "LOW", "INFO"]);
export type Severity = z.infer<typeof SeveritySchema>;

export const ConfidenceSchema = z.enum(["CONFIRMED", "HIGH", "MEDIUM", "LOW"]);
export type Confidence = z.infer<typeof ConfidenceSchema>;

export const DetectorSchema = z.enum(["deterministic", "ai"]);
export type Detector = z.infer<typeof DetectorSchema>;

export const FindingStatusSchema = z.enum([
  "open",
  "false_positive",
  "accepted_risk",
  "fixed",
]);
export type FindingStatus = z.infer<typeof FindingStatusSchema>;

export const FindingCategorySchema = z.enum([
  "bugs_logic",
  "security_vulnerability",
  "secrets_credentials",
  "hallucinated_package",
  "insecure_config",
  "performance",
  "deprecated_api",
  "code_quality",
]);
export type FindingCategory = z.infer<typeof FindingCategorySchema>;

export const SuggestedFixSchema = z.object({
  before: z.string(),
  after: z.string(),
});

export const FindingSchema = z.object({
  id: z.string(),
  ruleId: z.string(),
  title: z.string(),
  description: z.string(),
  severity: SeveritySchema,
  confidence: ConfidenceSchema,
  category: FindingCategorySchema,
  file: z.string(),
  line: z.number().int().min(1),
  column: z.number().int().min(1),
  endLine: z.number().int().min(1),
  snippet: z.string(),
  detector: DetectorSchema,
  evidence: z.string(),
  whyItMatters: z.string(),
  remediation: z.string(),
  suggestedFix: SuggestedFixSchema.optional(),
  references: z.array(z.string()),
  fingerprint: z.string(),
  status: FindingStatusSchema,
  suppressionReason: z.string().optional(),
  suppressedAt: z.string().optional(),
  statusHistory: z
    .array(
      z.object({
        status: FindingStatusSchema,
        reason: z.string().optional(),
        changedBy: z.string(),
        changedAt: z.string(),
      })
    )
    .optional(),
  createdAt: z.string(),
});

export type Finding = z.infer<typeof FindingSchema>;

export const PatchFindingRequestSchema = z.object({
  status: FindingStatusSchema,
  reason: z.string().trim().min(3, "Reason must be at least 3 characters").optional(),
});

export type PatchFindingRequest = z.infer<typeof PatchFindingRequestSchema>;
