"use client";

import React, { useState, useEffect, useRef } from "react";
import {
  Bold,
  Italic,
  Heading1,
  Heading2,
  List,
  Table as TableIcon,
  Code,
  Sigma,
  AlertCircle,
  Eye,
  Edit3,
  Columns,
  Save,
  Check,
  Download,
} from "lucide-react";
import { MarkdownRenderer } from "./MarkdownRenderer";

interface NoteEditorProps {
  initialContent: string;
  isAdmin: boolean;
  onSave: (content: string) => Promise<void>;
  title: string;
}

export function NoteEditor({ initialContent, isAdmin, onSave, title }: NoteEditorProps) {
  const [content, setContent] = useState(initialContent);
  const [viewMode, setViewMode] = useState<"edit" | "preview" | "split">(
    isAdmin ? "split" : "preview"
  );
  const [saveStatus, setSaveStatus] = useState<"saved" | "saving" | "unsaved">("saved");
  const [innerRatio, setInnerRatio] = useState<number>(50);
  const [isInnerDragging, setIsInnerDragging] = useState<boolean>(false);
  const splitContainerRef = useRef<HTMLDivElement>(null);
  const textareaRef = useRef<HTMLTextAreaElement>(null);

  // Dragging for inner split (Raw Markdown vs Live Rendered Preview)
  useEffect(() => {
    let animationFrameId: number | null = null;

    const handleMouseMove = (e: MouseEvent) => {
      if (!isInnerDragging || !splitContainerRef.current) return;

      if (animationFrameId !== null) {
        cancelAnimationFrame(animationFrameId);
      }

      animationFrameId = requestAnimationFrame(() => {
        if (!splitContainerRef.current) return;
        const rect = splitContainerRef.current.getBoundingClientRect();
        const newRatio = ((e.clientX - rect.left) / rect.width) * 100;
        setInnerRatio(Math.min(Math.max(newRatio, 20), 80));
      });
    };

    const handleMouseUp = () => {
      if (animationFrameId !== null) {
        cancelAnimationFrame(animationFrameId);
      }
      setIsInnerDragging(false);
      document.body.style.cursor = "default";
      document.body.style.userSelect = "auto";
    };

    if (isInnerDragging) {
      window.addEventListener("mousemove", handleMouseMove, { passive: true });
      window.addEventListener("mouseup", handleMouseUp);
      document.body.style.cursor = "col-resize";
      document.body.style.userSelect = "none";
    }

    return () => {
      if (animationFrameId !== null) {
        cancelAnimationFrame(animationFrameId);
      }
      window.removeEventListener("mousemove", handleMouseMove);
      window.removeEventListener("mouseup", handleMouseUp);
    };
  }, [isInnerDragging]);

  // Sync content when initialContent changes
  useEffect(() => {
    setContent(initialContent);
    setSaveStatus("saved");
  }, [initialContent]);

  // Debounced auto-save for admin
  useEffect(() => {
    if (!isAdmin) return;
    if (content === initialContent) return;

    setSaveStatus("unsaved");
    const timeout = setTimeout(async () => {
      setSaveStatus("saving");
      try {
        await onSave(content);
        setSaveStatus("saved");
      } catch (err) {
        console.error("Auto-save failed:", err);
        setSaveStatus("unsaved");
      }
    }, 1500);

    return () => clearTimeout(timeout);
  }, [content, isAdmin, initialContent, onSave]);

  const handleManualSave = async () => {
    setSaveStatus("saving");
    try {
      await onSave(content);
      setSaveStatus("saved");
    } catch (err) {
      console.error("Save error:", err);
      setSaveStatus("unsaved");
    }
  };

  const insertText = (prefix: string, suffix: string = "", defaultText: string = "") => {
    if (!textareaRef.current) return;
    const textarea = textareaRef.current;
    const start = textarea.selectionStart;
    const end = textarea.selectionEnd;
    const selected = content.substring(start, end) || defaultText;
    const replacement = `${prefix}${selected}${suffix}`;

    const newContent = content.substring(0, start) + replacement + content.substring(end);
    setContent(newContent);

    setTimeout(() => {
      textarea.focus();
      textarea.setSelectionRange(
        start + prefix.length,
        start + prefix.length + selected.length
      );
    }, 0);
  };

  const handleDownloadMarkdown = () => {
    const blob = new Blob([content], { type: "text/markdown;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = `${title.replace(/[^a-zA-Z0-9.-]/g, "_") || "notes"}.md`;
    link.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="h-full flex flex-col bg-white overflow-hidden">
      {/* Editor Top Action Bar */}
      <div className="h-12 border-b border-slate-200 px-4 flex items-center justify-between shrink-0 bg-slate-50/50">
        <div className="flex items-center space-x-2">
          {/* View mode toggle */}
          <div className="flex items-center bg-slate-200/70 p-0.5 rounded-lg text-xs font-medium text-slate-600">
            {isAdmin && (
              <button
                onClick={() => setViewMode("edit")}
                className={`flex items-center space-x-1 px-2.5 py-1 rounded-md transition ${
                  viewMode === "edit" ? "bg-white text-slate-900 shadow-xs" : "hover:text-slate-900"
                }`}
              >
                <Edit3 className="w-3.5 h-3.5" />
                <span>Editor</span>
              </button>
            )}

            {isAdmin && (
              <button
                onClick={() => setViewMode("split")}
                className={`flex items-center space-x-1 px-2.5 py-1 rounded-md transition ${
                  viewMode === "split" ? "bg-white text-slate-900 shadow-xs" : "hover:text-slate-900"
                }`}
              >
                <Columns className="w-3.5 h-3.5" />
                <span>Split</span>
              </button>
            )}

            <button
              onClick={() => setViewMode("preview")}
              className={`flex items-center space-x-1 px-2.5 py-1 rounded-md transition ${
                viewMode === "preview" ? "bg-white text-slate-900 shadow-xs" : "hover:text-slate-900"
              }`}
            >
              <Eye className="w-3.5 h-3.5" />
              <span>Preview</span>
            </button>
          </div>

          {/* Auto-save badge for admin */}
          {isAdmin && (
            <span className="text-[11px] font-medium flex items-center space-x-1 text-slate-500 pl-2">
              {saveStatus === "saved" && (
                <>
                  <Check className="w-3.5 h-3.5 text-emerald-500" />
                  <span className="text-emerald-600">All changes saved</span>
                </>
              )}
              {saveStatus === "saving" && (
                <span className="text-amber-600 animate-pulse">Saving...</span>
              )}
              {saveStatus === "unsaved" && (
                <span className="text-slate-400">Unsaved edits</span>
              )}
            </span>
          )}
        </div>

        {/* Right side actions */}
        <div className="flex items-center space-x-2">
          {isAdmin && saveStatus === "unsaved" && (
            <button
              onClick={handleManualSave}
              className="flex items-center space-x-1 text-xs px-2.5 py-1 bg-blue-600 text-white rounded-md hover:bg-blue-700 transition"
            >
              <Save className="w-3.5 h-3.5" />
              <span>Save</span>
            </button>
          )}

          <button
            onClick={handleDownloadMarkdown}
            className="flex items-center space-x-1 text-xs px-2.5 py-1 border border-slate-200 text-slate-700 bg-white hover:bg-slate-50 rounded-md transition"
            title="Download Notes as Markdown (.md)"
          >
            <Download className="w-3.5 h-3.5 text-slate-500" />
            <span>Export .md</span>
          </button>
        </div>
      </div>

      {/* Formatting Toolbar (Only in Edit/Split mode for Admin) */}
      {isAdmin && viewMode !== "preview" && (
        <div className="h-10 border-b border-slate-200 bg-slate-50 px-3 flex items-center space-x-1 overflow-x-auto shrink-0">
          <button
            onClick={() => insertText("**", "**", "bold text")}
            className="p-1.5 text-slate-600 hover:text-slate-900 hover:bg-slate-200 rounded transition"
            title="Bold"
          >
            <Bold className="w-4 h-4" />
          </button>
          <button
            onClick={() => insertText("*", "*", "italic text")}
            className="p-1.5 text-slate-600 hover:text-slate-900 hover:bg-slate-200 rounded transition"
            title="Italic"
          >
            <Italic className="w-4 h-4" />
          </button>
          <div className="w-[1px] h-4 bg-slate-300 mx-1" />
          <button
            onClick={() => insertText("\n## ", "\n", "Heading")}
            className="p-1.5 text-slate-600 hover:text-slate-900 hover:bg-slate-200 rounded transition"
            title="Heading 2"
          >
            <Heading1 className="w-4 h-4" />
          </button>
          <button
            onClick={() => insertText("\n### ", "\n", "Subheading")}
            className="p-1.5 text-slate-600 hover:text-slate-900 hover:bg-slate-200 rounded transition"
            title="Heading 3"
          >
            <Heading2 className="w-4 h-4" />
          </button>
          <div className="w-[1px] h-4 bg-slate-300 mx-1" />
          <button
            onClick={() => insertText("- ", "", "List item")}
            className="p-1.5 text-slate-600 hover:text-slate-900 hover:bg-slate-200 rounded transition"
            title="Bullet List"
          >
            <List className="w-4 h-4" />
          </button>
          <button
            onClick={() => insertText("$", "$", "E = mc^2")}
            className="p-1.5 text-slate-600 hover:text-slate-900 hover:bg-slate-200 rounded transition"
            title="Inline Math (LaTeX)"
          >
            <Sigma className="w-4 h-4" />
          </button>
          <button
            onClick={() =>
              insertText(
                "\n| Concept | Details |\n| :--- | :--- |\n| ",
                " | Content |\n",
                "Topic"
              )
            }
            className="p-1.5 text-slate-600 hover:text-slate-900 hover:bg-slate-200 rounded transition"
            title="Insert Table"
          >
            <TableIcon className="w-4 h-4" />
          </button>
          <button
            onClick={() => insertText("```\n", "\n```", "code here")}
            className="p-1.5 text-slate-600 hover:text-slate-900 hover:bg-slate-200 rounded transition"
            title="Code Block"
          >
            <Code className="w-4 h-4" />
          </button>
          <div className="w-[1px] h-4 bg-slate-300 mx-1" />
          {/* Quick Handwritten Note Callout Button */}
          <button
            onClick={() =>
              insertText(
                "\n> 📝 **Handwritten Note from Slide:** ",
                "\n\n",
                "Type handwritten observation here..."
              )
            }
            className="flex items-center space-x-1 px-2 py-1 text-xs text-amber-800 bg-amber-100 hover:bg-amber-200 rounded font-medium transition"
            title="Insert Handwritten Note Callout"
          >
            <AlertCircle className="w-3.5 h-3.5 text-amber-600" />
            <span>+ Add Handwritten Note</span>
          </button>
        </div>
      )}

      {/* Main Workspace Body */}
      <div className="flex-1 overflow-hidden">
        {/* EDIT ONLY */}
        {viewMode === "edit" && (
          <div className="h-full p-4 overflow-y-auto">
            <textarea
              ref={textareaRef}
              value={content}
              onChange={(e) => setContent(e.target.value)}
              placeholder="Start typing or use the Gemini extractor above..."
              className="w-full h-full font-mono text-sm leading-relaxed p-4 border border-slate-200 rounded-lg focus:outline-hidden focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500 resize-none"
            />
          </div>
        )}

        {/* SPLIT (EDITOR + PREVIEW) - RESIZABLE */}
        {viewMode === "split" && (
          <div ref={splitContainerRef} className="h-full flex overflow-hidden relative">
            {/* Full-screen drag overlay shield */}
            {isInnerDragging && (
              <div className="fixed inset-0 z-50 cursor-col-resize select-none pointer-events-auto bg-transparent" />
            )}

            <div
              style={{ width: `${innerRatio}%` }}
              className={`h-full p-4 overflow-y-auto shrink-0 ${
                isInnerDragging ? "pointer-events-none" : ""
              }`}
            >
              <textarea
                ref={textareaRef}
                value={content}
                onChange={(e) => setContent(e.target.value)}
                placeholder="Markdown editor..."
                className="w-full h-full font-mono text-xs leading-relaxed p-3 border border-slate-200 rounded-lg focus:outline-hidden focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500 resize-none bg-slate-50/30"
              />
            </div>

            {/* Draggable divider between raw markdown and preview */}
            <div
              onMouseDown={(e) => {
                e.preventDefault();
                setIsInnerDragging(true);
              }}
              onDoubleClick={() => setInnerRatio(50)}
              className={`w-2 bg-slate-200 hover:bg-blue-400 transition-colors cursor-col-resize flex items-center justify-center shrink-0 z-10 group ${
                isInnerDragging ? "bg-blue-500" : ""
              }`}
              title="Drag to resize Editor vs Preview (Double click to reset 50/50)"
            >
              <div className="w-0.5 h-6 bg-slate-400 group-hover:bg-white rounded-full" />
            </div>

            <div
              style={{ width: `${100 - innerRatio}%` }}
              className="h-full p-6 overflow-y-auto bg-white flex-1"
            >
              <MarkdownRenderer content={content} />
            </div>
          </div>
        )}

        {/* PREVIEW ONLY */}
        {viewMode === "preview" && (
          <div className="h-full p-8 max-w-4xl mx-auto overflow-y-auto">
            <MarkdownRenderer content={content} />
          </div>
        )}
      </div>
    </div>
  );
}
