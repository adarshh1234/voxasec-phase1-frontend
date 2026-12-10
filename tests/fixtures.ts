import type { Scan } from "@/types";
import { DEFAULT_ANALYSIS_CHECKS } from "@/lib/utils/constants";

export const TEST_SCAN_FIXTURE: Scan = {
  id: "scan_test_01",
  title: "agent-generated-auth.ts",
  status: "completed",
  languages: ["typescript"],
  sourceAgent: "cursor",
  options: {
    checks: DEFAULT_ANALYSIS_CHECKS,
    includeAiAnalysis: true,
    aiConsentConfirmed: true,
  },
  score: 34,
  grade: "F",
  durationMs: 1420,
  createdAt: "2026-12-06T18:22:00.000Z",
  files: [
    {
      name: "agent-generated-auth.ts",
      language: "typescript",
      content: `const rows = await db.query(\`SELECT * FROM users WHERE id = '\${userId}'\`);`,
    },
  ],
  packages: [
    {
      name: "express",
      ecosystem: "npm",
      status: "KNOWN",
      evidence: "Verified in npm registry.",
    },
  ],
  findings: [
    {
      id: "fnd_01_01",
      ruleId: "VX-SEC-SQLI-001",
      title: "SQL Injection via Unsanitized Query Interpolation",
      description: "User-controlled `req.query.id` is interpolated directly into SQL.",
      severity: "CRITICAL",
      confidence: "CONFIRMED",
      category: "security_vulnerability",
      file: "agent-generated-auth.ts",
      line: 1,
      column: 1,
      endLine: 1,
      snippet: "const rows = await db.query(`SELECT * FROM users WHERE id = '${userId}'`);",
      detector: "deterministic",
      evidence: "Tainted source flows into `db.query()`.",
      whyItMatters: "Attackers can exfiltrate database tables.",
      remediation: "Use parameterized queries.",
      suggestedFix: {
        before: "const rows = await db.query(`SELECT * FROM users WHERE id = '${userId}'`);",
        after: 'const rows = await db.query("SELECT * FROM users WHERE id = $1", [userId]);',
      },
      references: ["CWE-89"],
      fingerprint: "fp_sqli_auth_18",
      status: "open",
      createdAt: "2026-12-06T18:22:00.000Z",
    },
  ],
};
