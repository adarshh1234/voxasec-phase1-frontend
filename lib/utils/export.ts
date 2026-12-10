import type { Scan, Severity } from "@/types";

export function exportScanAsJson(scan: Scan): string {
  return JSON.stringify(scan, null, 2);
}

export function exportScanAsMarkdown(scan: Scan): string {
  const lines: string[] = [
    `# VOXASEC Security Analysis Report`,
    ``,
    `- **Scan ID**: \`${scan.id}\``,
    `- **Title**: ${scan.title}`,
    `- **Security Score**: ${scan.score}/100 (Grade ${scan.grade})`,
    `- **Languages**: ${scan.languages.join(", ")}`,
    `- **Declared Source Agent**: ${scan.sourceAgent}`,
    `- **Created At**: ${scan.createdAt}`,
    ``,
    `## Findings (${scan.findings.length})`,
    ``,
  ];

  if (scan.findings.length === 0) {
    lines.push("No findings detected.");
  } else {
    for (const f of scan.findings) {
      lines.push(
        `### [${f.severity}] ${f.title} (\`${f.ruleId}\`)`,
        `- **File**: \`${f.file}:${f.line}:${f.column}\``,
        `- **Detector**: ${f.detector.toUpperCase()} | **Confidence**: ${f.confidence} | **Status**: ${f.status}`,
        `- **Description**: ${f.description}`,
        `- **Evidence**: ${f.evidence}`,
        `- **Remediation**: ${f.remediation}`,
        ``
      );
    }
  }

  if (scan.packages.length > 0) {
    lines.push(`## Package Supply Chain Checks`, ``);
    for (const pkg of scan.packages) {
      lines.push(`- \`${pkg.name}\` (${pkg.ecosystem}) — **${pkg.status}**: ${pkg.evidence}`);
    }
  }

  return lines.join("\n");
}

function mapSeverityToSarifLevel(severity: Severity): "error" | "warning" | "note" {
  if (severity === "CRITICAL" || severity === "HIGH") return "error";
  if (severity === "MEDIUM") return "warning";
  return "note";
}

export function exportScanAsSarif(scan: Scan): string {
  const sarif = {
    $schema: "https://raw.githubusercontent.com/oasis-tcs/sarif-spec/master/Schemata/sarif-schema-2.1.0.json",
    version: "2.1.0",
    runs: [
      {
        tool: {
          driver: {
            name: "VOXASEC AI Code Analyzer",
            version: "0.1.0",
            informationUri: "https://voxasec.dev",
          },
        },
        results: scan.findings.map((f) => ({
          ruleId: f.ruleId,
          level: mapSeverityToSarifLevel(f.severity),
          message: {
            text: `${f.title}: ${f.description}`,
          },
          locations: [
            {
              physicalLocation: {
                artifactLocation: { uri: f.file },
                region: {
                  startLine: f.line,
                  startColumn: f.column,
                  endLine: f.endLine,
                },
              },
            },
          ],
          properties: {
            detector: f.detector,
            confidence: f.confidence,
            category: f.category,
            fingerprint: f.fingerprint,
            status: f.status,
          },
        })),
      },
    ],
  };
  return JSON.stringify(sarif, null, 2);
}

export function downloadTextFile(filename: string, content: string, mimeType: string): void {
  const blob = new Blob([content], { type: mimeType });
  const url = URL.createObjectURL(blob);
  const anchor = document.createElement("a");
  anchor.href = url;
  anchor.download = filename;
  document.body.appendChild(anchor);
  anchor.click();
  document.body.removeChild(anchor);
  URL.revokeObjectURL(url);
}
