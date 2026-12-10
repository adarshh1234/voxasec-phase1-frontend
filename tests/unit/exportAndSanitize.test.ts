import { describe, expect, it } from "vitest";
import { exportScanAsMarkdown, exportScanAsSarif } from "@/lib/utils/export";
import { sanitizeFilename, validateUploadedFile } from "@/lib/utils/sanitize";
import { TEST_SCAN_FIXTURE } from "@/tests/fixtures";

describe("export utilities", () => {
  it("generates valid SARIF 2.1.0 JSON from a scan", () => {
    const scan = TEST_SCAN_FIXTURE;
    const sarifRaw = exportScanAsSarif(scan);
    const parsed = JSON.parse(sarifRaw) as {
      version: string;
      runs: Array<{ results: Array<{ ruleId: string }> }>;
    };

    expect(parsed.version).toBe("2.1.0");
    expect(parsed.runs[0]?.results.length).toBe(scan.findings.length);
  });

  it("generates Markdown report containing scan title and findings", () => {
    const scan = TEST_SCAN_FIXTURE;
    const md = exportScanAsMarkdown(scan);
    expect(md).toContain("# VOXASEC Security Analysis Report");
    expect(md).toContain(scan.title);
  });
});

describe("upload sanitization", () => {
  it("rejects binary extensions and oversized files", () => {
    expect(validateUploadedFile({ name: "malware.exe", size: 1024 }).valid).toBe(false);
    expect(validateUploadedFile({ name: "empty.ts", size: 0 }).valid).toBe(false);
    expect(validateUploadedFile({ name: "huge.ts", size: 1024 * 1024 }).valid).toBe(false);
    expect(validateUploadedFile({ name: "app.ts", size: 2048 }).valid).toBe(true);
  });

  it("sanitizes unsafe path characters from filenames", () => {
    expect(sanitizeFilename("../../etc/passwd")).toBe("etc/passwd");
    expect(sanitizeFilename("bad<file>name.ts")).toBe("bad_file_name.ts");
  });
});
