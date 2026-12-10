import { describe, expect, it } from "vitest";
import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { ScanResultsView } from "@/components/analyzer/ScanResultsView";
import { TEST_SCAN_FIXTURE } from "@/tests/fixtures";

describe("ScanResultsView & FindingDrawer", () => {
  it("opens finding drawer on click, displays suggested diff, and requires reason for suppression", async () => {
    const user = userEvent.setup();
    const scan = TEST_SCAN_FIXTURE;

    render(<ScanResultsView initialScan={scan} />);

    // Verify score and findings render
    expect(screen.getByRole("heading", { name: scan.title })).toBeInTheDocument();
    const firstFindingBtn = screen.getByText("SQL Injection via Unsanitized Query Interpolation");
    await user.click(firstFindingBtn);

    // Drawer should open with Suggested Fix (Diff)
    expect(screen.getByRole("dialog")).toBeInTheDocument();
    expect(screen.getByText("Suggested Fix (Diff)")).toBeInTheDocument();
    expect(screen.getByText("DETERMINISTIC")).toBeInTheDocument();

    // Test suppression requires a reason
    await user.click(screen.getByRole("button", { name: /Mark false positive/i }));
    await user.click(screen.getByRole("button", { name: /Confirm & Log/i }));
    expect(
      screen.getByText(/A reason \(minimum 3 characters\) is required/i)
    ).toBeInTheDocument();
  });
});
