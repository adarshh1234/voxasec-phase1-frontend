"use client";

import * as React from "react";
import dynamic from "next/dynamic";
import type { editor as MonacoEditorNS } from "monaco-editor";
import type { Finding } from "@/types";

const MonacoEditor = dynamic(() => import("@monaco-editor/react"), {
  ssr: false,
  loading: () => (
    <div className="flex h-full min-h-[340px] items-center justify-center rounded-xl border border-white/[0.08] bg-[#0A0A0A] font-mono text-xs text-[#71717A]">
      Loading code editor...
    </div>
  ),
});

export interface CodeEditorProps {
  value: string;
  language: string;
  onChange?: (value: string) => void;
  readOnly?: boolean;
  height?: string;
  findings?: Finding[];
  activeLine?: number | null;
  onLineClick?: (line: number) => void;
}

export function CodeEditor({
  value,
  language,
  onChange,
  readOnly = false,
  height = "420px",
  findings = [],
  activeLine,
  onLineClick,
}: CodeEditorProps) {
  const editorRef = React.useRef<MonacoEditorNS.IStandaloneCodeEditor | null>(null);
  const decorationsRef = React.useRef<string[]>([]);

  const applyDecorations = React.useCallback(
    (editor: MonacoEditorNS.IStandaloneCodeEditor) => {
      const model = editor.getModel();
      if (!model) return;

      const lineCount = model.getLineCount();
      const newDecorations: MonacoEditorNS.IModelDeltaDecoration[] = findings
        .filter((f) => f.line >= 1 && f.line <= lineCount)
        .map((f) => {
          const sev = f.severity.toLowerCase();
          return {
            range: {
              startLineNumber: f.line,
              startColumn: 1,
              endLineNumber: Math.min(f.endLine || f.line, lineCount),
              endColumn: model.getLineMaxColumn(Math.min(f.endLine || f.line, lineCount)),
            },
            options: {
              isWholeLine: true,
              className: `voxasec-line-${sev}`,
              glyphMarginClassName: `voxasec-gutter-${sev}`,
              hoverMessage: [
                {
                  value: `**[${f.severity}] ${f.title}** (${f.detector.toUpperCase()})\n\n${f.description}`,
                },
              ],
            },
          };
        });

      decorationsRef.current = editor.deltaDecorations(decorationsRef.current, newDecorations);
    },
    [findings]
  );

  React.useEffect(() => {
    if (editorRef.current) {
      applyDecorations(editorRef.current);
    }
  }, [applyDecorations, value]);

  React.useEffect(() => {
    if (editorRef.current && activeLine && activeLine > 0) {
      editorRef.current.revealLineInCenter(activeLine);
      editorRef.current.setPosition({ lineNumber: activeLine, column: 1 });
    }
  }, [activeLine]);

  return (
    <div className="overflow-hidden rounded-xl border border-white/[0.08] bg-[#0A0A0A]">
      <MonacoEditor
        height={height}
        language={language}
        value={value}
        theme="vs-dark"
        onChange={(val) => onChange?.(val ?? "")}
        onMount={(editor) => {
          editorRef.current = editor;
          applyDecorations(editor);
          editor.onMouseDown((e) => {
            const line = e.target.position?.lineNumber;
            if (line && onLineClick) {
              onLineClick(line);
            }
          });
        }}
        options={{
          readOnly,
          minimap: { enabled: false },
          fontSize: 13,
          fontFamily: "var(--font-jetbrains-mono), JetBrains Mono, monospace",
          lineNumbers: "on",
          glyphMargin: findings.length > 0,
          scrollBeyondLastLine: false,
          wordWrap: "on",
          padding: { top: 12, bottom: 12 },
          automaticLayout: true,
        }}
      />
    </div>
  );
}
