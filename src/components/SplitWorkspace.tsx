"use client";

import React, { useState, useRef, useEffect } from "react";
import { Note } from "@/types/database";
import { SlideViewer } from "./SlideViewer";
import { NoteEditor } from "./NoteEditor";
import {
  Sparkles,
  Columns2,
  FileText,
  FileCode,
  Loader2,
  AlertTriangle,
  CheckCircle2,
  PanelLeftOpen,
  GripVertical,
  Eye,
  EyeOff,
} from "lucide-react";

interface SplitWorkspaceProps {
  note: Note | null;
  isAdmin: boolean;
  onUpdateNote: (updated: Partial<Note>) => Promise<void>;
  onTriggerExtraction: (noteId: string) => Promise<void>;
  isExtracting: boolean;
  isSidebarOpen?: boolean;
  onToggleSidebar?: () => void;
}

export function SplitWorkspace({
  note,
  isAdmin,
  onUpdateNote,
  onTriggerExtraction,
  isExtracting,
  isSidebarOpen = true,
  onToggleSidebar,
}: SplitWorkspaceProps) {
  // Split ratio: percentage width of the slide panel (default 50%)
  const [splitRatio, setSplitRatio] = useState<number>(50);
  const [isSlideOpen, setIsSlideOpen] = useState<boolean>(true);
  const [isEditorOpen, setIsEditorOpen] = useState<boolean>(true);
  const [isDragging, setIsDragging] = useState<boolean>(false);

  const [isEditingTitle, setIsEditingTitle] = useState(false);
  const [titleInput, setTitleInput] = useState("");
  const containerRef = useRef<HTMLDivElement>(null);

  // Dragging logic for resizable divider between Slide & Notes
  useEffect(() => {
    let animationFrameId: number | null = null;

    const handleMouseMove = (e: MouseEvent) => {
      if (!isDragging || !containerRef.current) return;

      if (animationFrameId !== null) {
        cancelAnimationFrame(animationFrameId);
      }

      animationFrameId = requestAnimationFrame(() => {
        if (!containerRef.current) return;
        const rect = containerRef.current.getBoundingClientRect();
        const newRatio = ((e.clientX - rect.left) / rect.width) * 100;
        // Clamp ratio between 15% and 85%
        setSplitRatio(Math.min(Math.max(newRatio, 15), 85));
      });
    };

    const handleMouseUp = () => {
      if (animationFrameId !== null) {
        cancelAnimationFrame(animationFrameId);
      }
      setIsDragging(false);
      document.body.style.cursor = "default";
      document.body.style.userSelect = "auto";
    };

    if (isDragging) {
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
  }, [isDragging]);

  if (!note) {
    return (
      <div className="h-full flex-1 flex flex-col items-center justify-center p-8 text-center bg-slate-50">
        {!isSidebarOpen && onToggleSidebar && (
          <button
            onClick={onToggleSidebar}
            className="absolute top-3 left-3 p-2 bg-white border border-slate-200 shadow-sm rounded-lg text-slate-600 hover:text-slate-900 transition flex items-center space-x-1.5 text-xs font-medium"
          >
            <PanelLeftOpen className="w-4 h-4 text-blue-600" />
            <span>Open Sidebar</span>
          </button>
        )}
        <div className="w-16 h-16 rounded-2xl bg-white border border-slate-200 flex items-center justify-center text-slate-400 mb-4 shadow-xs">
          <FileText className="w-8 h-8" />
        </div>
        <h2 className="text-lg font-semibold text-slate-700 mb-1">No Note Selected</h2>
        <p className="text-sm text-slate-400 max-w-sm">
          Select a lecture note from the sidebar or upload a new slide deck to begin studying.
        </p>
      </div>
    );
  }

  const handleTitleSubmit = async () => {
    if (titleInput.trim() && titleInput !== note.title) {
      await onUpdateNote({ title: titleInput.trim() });
    }
    setIsEditingTitle(false);
  };

  // Toggle helpers
  const handleToggleSlide = () => {
    if (isSlideOpen && !isEditorOpen) {
      // Don't close both at once
      setIsEditorOpen(true);
    }
    setIsSlideOpen(!isSlideOpen);
  };

  const handleToggleEditor = () => {
    if (isEditorOpen && !isSlideOpen) {
      // Don't close both at once
      setIsSlideOpen(true);
    }
    setIsEditorOpen(!isEditorOpen);
  };

  return (
    <div className="h-full flex-1 flex flex-col overflow-hidden bg-white select-none">
      {/* Workspace Header */}
      <div className="h-14 border-b border-slate-200 px-4 flex items-center justify-between shrink-0 bg-white">
        {/* Left: Sidebar toggle button (when closed) + Title area */}
        <div className="flex items-center space-x-3 overflow-hidden">
          {!isSidebarOpen && onToggleSidebar && (
            <button
              onClick={onToggleSidebar}
              className="p-1.5 bg-slate-100 hover:bg-slate-200 rounded-lg text-slate-600 transition shrink-0"
              title="Open Sidebar"
            >
              <PanelLeftOpen className="w-4 h-4 text-blue-600" />
            </button>
          )}

          {isAdmin && isEditingTitle ? (
            <input
              type="text"
              value={titleInput}
              onChange={(e) => setTitleInput(e.target.value)}
              onBlur={handleTitleSubmit}
              onKeyDown={(e) => e.key === "Enter" && handleTitleSubmit()}
              autoFocus
              className="text-base font-semibold text-slate-800 border-b-2 border-blue-600 focus:outline-hidden py-0.5 select-text"
            />
          ) : (
            <h1
              onClick={() => {
                if (isAdmin) {
                  setTitleInput(note.title);
                  setIsEditingTitle(true);
                }
              }}
              className={`text-base font-semibold text-slate-900 truncate max-w-md select-text ${
                isAdmin ? "cursor-pointer hover:text-blue-600 transition" : ""
              }`}
              title={isAdmin ? "Click to rename" : note.title}
            >
              {note.title}
            </h1>
          )}

          {/* Status Badge */}
          {note.extraction_status === "processing" || isExtracting ? (
            <span className="flex items-center space-x-1 text-[11px] font-medium px-2 py-0.5 rounded-full bg-blue-50 text-blue-600 border border-blue-200 shrink-0">
              <Loader2 className="w-3 h-3 animate-spin" />
              <span>Gemini Extracting...</span>
            </span>
          ) : note.extraction_status === "completed" ? (
            <span className="flex items-center space-x-1 text-[11px] font-medium px-2 py-0.5 rounded-full bg-emerald-50 text-emerald-600 border border-emerald-200 shrink-0">
              <CheckCircle2 className="w-3 h-3" />
              <span>Extracted & Translated</span>
            </span>
          ) : note.extraction_status === "failed" ? (
            <span className="flex items-center space-x-1 text-[11px] font-medium px-2 py-0.5 rounded-full bg-rose-50 text-rose-600 border border-rose-200 shrink-0">
              <AlertTriangle className="w-3 h-3" />
              <span>Extraction Failed</span>
            </span>
          ) : null}
        </div>

        {/* Right Action Controls: AI trigger + Section Toggles */}
        <div className="flex items-center space-x-3 shrink-0">
          {/* AI Extraction Trigger (Admin only) */}
          {isAdmin && note.original_slide_url && (
            <button
              onClick={() => onTriggerExtraction(note.id)}
              disabled={isExtracting || note.extraction_status === "processing"}
              className="flex items-center space-x-1.5 text-xs px-3 py-1.5 bg-linear-to-r from-blue-600 to-indigo-600 text-white font-medium rounded-lg hover:from-blue-700 hover:to-indigo-700 disabled:opacity-50 transition shadow-xs"
            >
              <Sparkles className="w-3.5 h-3.5 text-blue-200" />
              <span>
                {note.extraction_status === "completed"
                  ? "Re-extract with AI"
                  : "Extract with Gemini"}
              </span>
            </button>
          )}

          {/* Section Toggles and Presets */}
          <div className="flex items-center bg-slate-100 p-0.5 rounded-lg text-xs font-medium text-slate-600">
            {/* Toggle Slide View */}
            <button
              onClick={handleToggleSlide}
              className={`flex items-center space-x-1 px-2.5 py-1 rounded-md transition ${
                isSlideOpen
                  ? "bg-white text-blue-700 shadow-xs font-semibold"
                  : "hover:text-slate-900 text-slate-400"
              }`}
              title={isSlideOpen ? "Hide Slide Section" : "Show Slide Section"}
            >
              <FileText className="w-3.5 h-3.5" />
              <span>Slide {isSlideOpen ? "" : "(Off)"}</span>
            </button>

            {/* Reset 50/50 Balance Button */}
            {isSlideOpen && isEditorOpen && (
              <button
                onClick={() => setSplitRatio(50)}
                className={`px-2 py-1 rounded-md transition ${
                  splitRatio === 50 ? "text-blue-600 font-bold" : "hover:text-slate-900"
                }`}
                title="Reset to 50/50 balance"
              >
                <Columns2 className="w-3.5 h-3.5" />
              </button>
            )}

            {/* Toggle Editor View */}
            <button
              onClick={handleToggleEditor}
              className={`flex items-center space-x-1 px-2.5 py-1 rounded-md transition ${
                isEditorOpen
                  ? "bg-white text-blue-700 shadow-xs font-semibold"
                  : "hover:text-slate-900 text-slate-400"
              }`}
              title={isEditorOpen ? "Hide Notes Section" : "Show Notes Section"}
            >
              <FileCode className="w-3.5 h-3.5" />
              <span>Notes {isEditorOpen ? "" : "(Off)"}</span>
            </button>
          </div>
        </div>
      </div>

      {/* Main Resizable Workspace Area */}
      <div ref={containerRef} className="flex-1 flex overflow-hidden relative">
        {/* Full-screen drag overlay shield: Prevents iframe from capturing mouseup/mousemove */}
        {isDragging && (
          <div className="fixed inset-0 z-50 cursor-col-resize select-none pointer-events-auto bg-transparent" />
        )}

        {/* LEFT SECTION: Slide Viewer */}
        {isSlideOpen && (
          <div
            style={{
              width: isEditorOpen ? `${splitRatio}%` : "100%",
            }}
            className={`h-full transition-none overflow-hidden relative shrink-0 ${
              isDragging ? "pointer-events-none" : ""
            }`}
          >
            <SlideViewer
              slideUrl={note.original_slide_url}
              fileName={note.original_file_name}
              fileSize={note.file_size}
            />
          </div>
        )}

        {/* DRAGGABLE DIVIDER (when both Slide & Editor are open) */}
        {isSlideOpen && isEditorOpen && (
          <div
            onMouseDown={(e) => {
              e.preventDefault();
              setIsDragging(true);
            }}
            onDoubleClick={() => setSplitRatio(50)}
            className={`w-2.5 bg-slate-200/80 hover:bg-blue-400 transition-colors cursor-col-resize flex items-center justify-center shrink-0 z-20 group relative select-none ${
              isDragging ? "bg-blue-500" : ""
            }`}
            title="Drag to resize sections (Double click to reset 50/50)"
          >
            <div className="w-1 h-6 rounded-full bg-slate-400 group-hover:bg-white flex items-center justify-center">
              <GripVertical className="w-3 h-3 text-slate-500 group-hover:text-white" />
            </div>
          </div>
        )}

        {/* RIGHT SECTION: Note Editor */}
        {isEditorOpen && (
          <div
            style={{
              width: isSlideOpen ? `${100 - splitRatio}%` : "100%",
            }}
            className={`h-full transition-none overflow-hidden relative flex-1 ${
              isDragging ? "pointer-events-none" : ""
            }`}
          >
            <NoteEditor
              initialContent={note.content}
              isAdmin={isAdmin}
              title={note.title}
              onSave={async (content) => {
                await onUpdateNote({ content });
              }}
            />
          </div>
        )}

        {/* Floating reopen tabs if one section is closed */}
        {!isSlideOpen && (
          <button
            onClick={() => setIsSlideOpen(true)}
            className="absolute top-4 left-4 z-30 px-3 py-1.5 bg-white border border-slate-300 shadow-md rounded-lg text-xs font-semibold text-slate-700 hover:bg-blue-50 hover:text-blue-600 transition flex items-center space-x-1.5"
            title="Open Slide Section"
          >
            <Eye className="w-3.5 h-3.5 text-blue-600" />
            <span>Open Slide Section</span>
          </button>
        )}

        {!isEditorOpen && (
          <button
            onClick={() => setIsEditorOpen(true)}
            className="absolute top-4 right-4 z-30 px-3 py-1.5 bg-white border border-slate-300 shadow-md rounded-lg text-xs font-semibold text-slate-700 hover:bg-blue-50 hover:text-blue-600 transition flex items-center space-x-1.5"
            title="Open Notes Section"
          >
            <Eye className="w-3.5 h-3.5 text-blue-600" />
            <span>Open Notes Section</span>
          </button>
        )}
      </div>
    </div>
  );
}
