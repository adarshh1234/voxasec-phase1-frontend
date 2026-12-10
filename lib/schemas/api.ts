import { z } from "zod";
import { SeveritySchema, FindingCategorySchema } from "./finding";
import { SourceAgentSchema, ScanSchema, PackageStatusSchema } from "./scan";

export const ApiErrorSchema = z.object({
  code: z.string(),
  message: z.string(),
  status: z.number().int(),
  details: z.record(z.string(), z.unknown()).optional(),
});
export type ApiError = z.infer<typeof ApiErrorSchema>;

export const DashboardStatsSchema = z.object({
  totalScans: z.number().int(),
  openFindings: z.number().int(),
  criticalCount: z.number().int(),
  avgSecurityScore: z.number(),
  suppressedCount: z.number().int().optional(),
  deltas: z
    .object({
      scans: z.number().int(),
      openFindings: z.number().int(),
      criticalCount: z.number().int(),
      avgSecurityScore: z.number(),
    })
    .optional(),
  prMetrics: z
    .object({
      totalPrReviews: z.number().int(),
      passedPrs: z.number().int(),
      failedPrs: z.number().int(),
      fixRatePercent: z.number(),
      avgDurationMs: z.number(),
    })
    .optional(),
  findingsBySeverity: z.array(
    z.object({
      severity: SeveritySchema,
      count: z.number().int(),
    })
  ),
  findingsByCategory: z.array(
    z.object({
      category: FindingCategorySchema,
      label: z.string(),
      count: z.number().int(),
    })
  ),
  findingsByAgent: z.array(
    z.object({
      agent: SourceAgentSchema,
      label: z.string(),
      findings: z.number().int(),
      scans: z.number().int(),
    })
  ),
  trendOverTime: z.array(
    z.object({
      date: z.string(),
      scans: z.number().int(),
      findings: z.number().int(),
      avgScore: z.number(),
    })
  ),
  topRules: z
    .array(
      z.object({
        ruleId: z.string(),
        title: z.string(),
        severity: SeveritySchema,
        count: z.number().int(),
      })
    )
    .optional(),
  packageRiskSummary: z
    .array(
      z.object({
        status: PackageStatusSchema,
        count: z.number().int(),
      })
    )
    .optional(),
  recentScans: z.array(ScanSchema),
});
export type DashboardStats = z.infer<typeof DashboardStatsSchema>;
