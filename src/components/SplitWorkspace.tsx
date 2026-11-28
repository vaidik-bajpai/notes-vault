"use client";

import React, { useState, useRef, useEffect } from "react";
import { Folder, Note } from "@/types/database";
import { SlideViewer } from "./SlideViewer";
import { NoteEditor } from "./NoteEditor";
import { QuizPanel } from "./QuizPanel";
import {
  Columns2,
  FileText,
  FileCode,
  Loader2,
  AlertTriangle,
  CheckCircle2,
  PanelLeftOpen,
  GripVertical,
  Eye,
  ClipboardCheck,
  FolderInput,
  Check,
} from "lucide-react";

interface SplitWorkspaceProps {
  note: Note | null;
  folders: Folder[];
  isAdmin: boolean;
  onUpdateNote: (updated: Partial<Note>) => Promise<void>;
  onMoveNote: (noteId: string, folderId: string | null) => Promise<void>;
  isExtracting: boolean;
  isLoadingNote?: boolean;
  isSidebarOpen?: boolean;
  onToggleSidebar?: () => void;
}

export function SplitWorkspace({
  note,
  folders,
  isAdmin,
  onUpdateNote,
  onMoveNote,
  isExtracting,
  isLoadingNote = false,
  isSidebarOpen = true,
  onToggleSidebar,
}: SplitWorkspaceProps) {
  const [splitRatio, setSplitRatio] = useState<number>(50);
  const [isSlideOpen, setIsSlideOpen] = useState<boolean>(true);
  const [isEditorOpen, setIsEditorOpen] = useState<boolean>(true);
  const [isQuizOpen, setIsQuizOpen] = useState<boolean>(false);
  const [isDragging, setIsDragging] = useState<boolean>(false);
  const [isMoveMenuOpen, setIsMoveMenuOpen] = useState<boolean>(false);

  const [isEditingTitle, setIsEditingTitle] = useState(false);
  const [titleInput, setTitleInput] = useState("");
  const containerRef = useRef<HTMLDivElement>(null);
  const moveMenuRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!isMoveMenuOpen) return;
    const handleOutsideClick = (e: MouseEvent) => {
      if (moveMenuRef.current && !moveMenuRef.current.contains(e.target as Node)) {
        setIsMoveMenuOpen(false);
      }
    };
    window.addEventListener("mousedown", handleOutsideClick);
    return () => window.removeEventListener("mousedown", handleOutsideClick);
  }, [isMoveMenuOpen]);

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
      <div className="h-full flex-1 flex flex-col items-center justify-center p-8 text-center bg-slate-50 dark:bg-slate-950 relative">
        {!isSidebarOpen && onToggleSidebar && (
          <button
            onClick={onToggleSidebar}
            className="absolute top-3 left-3 p-2 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 shadow-sm rounded-lg text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-slate-100 transition flex items-center space-x-1.5 text-xs font-medium"
          >
            <PanelLeftOpen className="w-4 h-4 text-blue-600 dark:text-blue-400" />
            <span>Open Sidebar</span>
          </button>
        )}
        <div className="w-14 h-14 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 flex items-center justify-center text-slate-400 dark:text-slate-500 mb-4 shadow-xs">
          <FileText className="w-7 h-7" />
        </div>
        <h2 className="font-serif text-lg font-semibold text-slate-700 dark:text-slate-200 mb-1">
          No Lecture Selected
        </h2>
        <p className="text-sm text-slate-400 dark:text-slate-500 max-w-sm">
          Choose a lecture note from the archive or upload a PDF slide deck.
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

  const rightPaneOpen = isEditorOpen || isQuizOpen;

  const handleToggleSlide = () => {
    if (isSlideOpen && !rightPaneOpen) {
      setIsEditorOpen(true);
    }
    setIsSlideOpen(!isSlideOpen);
  };

  const handleSelectNotes = () => {
    setIsQuizOpen(false);
    if (isEditorOpen && !isSlideOpen && !isQuizOpen) {
      setIsSlideOpen(true);
    }
    setIsEditorOpen((prev) => (isQuizOpen ? true : !prev));
  };

  const handleSelectQuiz = () => {
    setIsQuizOpen((prev) => {
      const next = !prev;
      if (next) {
        setIsEditorOpen(false);
      } else if (!isSlideOpen) {
        setIsEditorOpen(true);
      }
      return next;
    });
  };

  return (
    <div className="h-full flex-1 flex flex-col overflow-hidden bg-white dark:bg-slate-950 select-none">
      {/* Workspace Header */}
      <div className="h-14 border-b border-slate-200 dark:border-slate-800 px-4 flex items-center justify-between shrink-0 bg-white dark:bg-slate-900">
        <div className="flex items-center space-x-3 overflow-hidden">
          {!isSidebarOpen && onToggleSidebar && (
            <button
              onClick={onToggleSidebar}
              className="p-1.5 bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 rounded-lg text-slate-600 dark:text-slate-300 transition shrink-0"
              title="Open Sidebar"
            >
              <PanelLeftOpen className="w-4 h-4 text-blue-600 dark:text-blue-400" />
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
              className="font-serif text-base font-semibold text-slate-800 dark:text-slate-100 bg-transparent border-b-2 border-blue-600 focus:outline-hidden py-0.5 select-text"
            />
          ) : (
            <h1
              onClick={() => {
                if (isAdmin) {
                  setTitleInput(note.title);
                  setIsEditingTitle(true);
                }
              }}
              className={`font-serif text-base font-semibold text-slate-900 dark:text-slate-100 truncate max-w-md select-text ${
                isAdmin ? "cursor-pointer hover:text-blue-600 dark:hover:text-blue-400 transition" : ""
              }`}
              title={isAdmin ? "Click to rename" : note.title}
            >
              {note.title}
            </h1>
          )}

          {/* Status Badge */}
          {note.extraction_status === "processing" || isExtracting ? (
            <span className="flex items-center space-x-1 text-[11px] font-medium px-2 py-0.5 rounded-full bg-blue-50 dark:bg-blue-950/60 text-blue-600 dark:text-blue-300 border border-blue-200 dark:border-blue-800 shrink-0">
              <Loader2 className="w-3 h-3 animate-spin" />
              <span>Processing Notes & Quizzes…</span>
            </span>
          ) : note.extraction_status === "completed" ? (
            <span className="flex items-center space-x-1 text-[11px] font-medium px-2 py-0.5 rounded-full bg-emerald-50 dark:bg-emerald-950/60 text-emerald-600 dark:text-emerald-300 border border-emerald-200 dark:border-emerald-800 shrink-0">
              <CheckCircle2 className="w-3 h-3" />
              <span>Processed</span>
            </span>
          ) : note.extraction_status === "failed" ? (
            <span className="flex items-center space-x-1 text-[11px] font-medium px-2 py-0.5 rounded-full bg-rose-50 dark:bg-rose-950/60 text-rose-600 dark:text-rose-300 border border-rose-200 dark:border-rose-800 shrink-0">
              <AlertTriangle className="w-3 h-3" />
              <span>Failed</span>
            </span>
          ) : null}
        </div>

        {/* Right Action Controls */}
        <div className="flex items-center space-x-2 shrink-0">
          {isAdmin && (
            <div ref={moveMenuRef} className="relative">
              <button
                type="button"
                onClick={() => setIsMoveMenuOpen((v) => !v)}
                className="flex items-center space-x-1.5 px-2.5 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-xs font-medium text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-700 transition"
                title="Move slide / note to another folder"
              >
                <FolderInput className="w-3.5 h-3.5 text-blue-600 dark:text-blue-400" />
                <span className="max-w-[110px] truncate">
                  {note.folder_id
                    ? folders.find((f) => f.id === note.folder_id)?.name || "Move"
                    : "Move"}
                </span>
              </button>

              {isMoveMenuOpen && (
                <div className="absolute right-0 mt-1.5 w-52 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 shadow-lg py-1.5 z-40">
                  <div className="px-3 py-1 text-[10px] font-semibold uppercase tracking-wider text-slate-400 dark:text-slate-500">
                    Move to Folder
                  </div>
                  <button
                    type="button"
                    onClick={async () => {
                      await onMoveNote(note.id, null);
                      setIsMoveMenuOpen(false);
                    }}
                    className={`w-full flex items-center justify-between px-3 py-1.5 text-xs transition ${
                      note.folder_id === null
                        ? "bg-blue-50 dark:bg-blue-950/60 text-blue-700 dark:text-blue-300 font-medium"
                        : "text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800"
                    }`}
                  >
                    <span className="truncate">Unfiled (No Folder)</span>
                    {note.folder_id === null && <Check className="w-3.5 h-3.5 shrink-0" />}
                  </button>
                  {folders.map((folder) => (
                    <button
                      key={folder.id}
                      type="button"
                      onClick={async () => {
                        await onMoveNote(note.id, folder.id);
                        setIsMoveMenuOpen(false);
                      }}
                      className={`w-full flex items-center justify-between px-3 py-1.5 text-xs transition ${
                        note.folder_id === folder.id
                          ? "bg-blue-50 dark:bg-blue-950/60 text-blue-700 dark:text-blue-300 font-medium"
                          : "text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800"
                      }`}
                    >
                      <span className="truncate">{folder.name}</span>
                      {note.folder_id === folder.id && (
                        <Check className="w-3.5 h-3.5 shrink-0" />
                      )}
                    </button>
                  ))}
                </div>
              )}
            </div>
          )}

          <div className="flex items-center bg-slate-100 dark:bg-slate-800 p-0.5 rounded-lg text-xs font-medium text-slate-600 dark:text-slate-300">
            <button
              onClick={handleToggleSlide}
              className={`flex items-center space-x-1 px-2.5 py-1 rounded-md transition ${
                isSlideOpen
                  ? "bg-white dark:bg-slate-950 text-blue-700 dark:text-blue-400 shadow-xs font-semibold"
                  : "hover:text-slate-900 dark:hover:text-slate-100 text-slate-400 dark:text-slate-500"
              }`}
              title={isSlideOpen ? "Hide Slide" : "Show Slide"}
            >
              <FileText className="w-3.5 h-3.5" />
              <span>Slide</span>
            </button>

            {isSlideOpen && rightPaneOpen && (
              <button
                onClick={() => setSplitRatio(50)}
                className={`px-2 py-1 rounded-md transition ${
                  splitRatio === 50
                    ? "text-blue-600 dark:text-blue-400 font-bold"
                    : "hover:text-slate-900 dark:hover:text-slate-100"
                }`}
                title="Reset 50/50 split"
              >
                <Columns2 className="w-3.5 h-3.5" />
              </button>
            )}

            <button
              onClick={handleSelectNotes}
              className={`flex items-center space-x-1 px-2.5 py-1 rounded-md transition ${
                isEditorOpen && !isQuizOpen
                  ? "bg-white dark:bg-slate-950 text-blue-700 dark:text-blue-400 shadow-xs font-semibold"
                  : "hover:text-slate-900 dark:hover:text-slate-100 text-slate-400 dark:text-slate-500"
              }`}
              title="Toggle Notes"
            >
              <FileCode className="w-3.5 h-3.5" />
              <span>Notes</span>
            </button>

            <button
              onClick={handleSelectQuiz}
              className={`flex items-center space-x-1 px-2.5 py-1 rounded-md transition ${
                isQuizOpen
                  ? "bg-white dark:bg-slate-950 text-blue-700 dark:text-blue-400 shadow-xs font-semibold"
                  : "hover:text-slate-900 dark:hover:text-slate-100 text-slate-400 dark:text-slate-500"
              }`}
              title="Practice Quizzes"
            >
              <ClipboardCheck className="w-3.5 h-3.5" />
              <span>Quiz</span>
            </button>
          </div>
        </div>
      </div>

      {/* Main Resizable Workspace Area */}
      <div ref={containerRef} className="flex-1 flex overflow-hidden relative">
        {isDragging && (
          <div className="fixed inset-0 z-50 cursor-col-resize select-none pointer-events-auto bg-transparent" />
        )}

        {/* LEFT SECTION: Slide Viewer */}
        {isSlideOpen && (
          <div
            style={{
              width: rightPaneOpen ? `${splitRatio}%` : "100%",
            }}
            className={`h-full transition-none overflow-hidden relative shrink-0 ${
              isDragging ? "pointer-events-none" : ""
            }`}
          >
            <SlideViewer
              slideUrl={note.original_slide_url}
              fileName={note.original_file_name}
            />
          </div>
        )}

        {/* DRAGGABLE DIVIDER */}
        {isSlideOpen && rightPaneOpen && (
          <div
            onMouseDown={(e) => {
              e.preventDefault();
              setIsDragging(true);
            }}
            onDoubleClick={() => setSplitRatio(50)}
            className={`w-2.5 bg-slate-200/80 dark:bg-slate-800 hover:bg-blue-400 dark:hover:bg-blue-500 transition-colors cursor-col-resize flex items-center justify-center shrink-0 z-20 group relative select-none ${
              isDragging ? "bg-blue-500" : ""
            }`}
            title="Drag to resize (double-click to reset)"
          >
            <div className="w-1 h-6 rounded-full bg-slate-400 dark:bg-slate-600 group-hover:bg-white flex items-center justify-center">
              <GripVertical className="w-3 h-3 text-slate-500 dark:text-slate-400 group-hover:text-white" />
            </div>
          </div>
        )}

        {/* RIGHT SECTION: Notes OR Quiz */}
        {rightPaneOpen && (
          <div
            style={{
              width: isSlideOpen ? `${100 - splitRatio}%` : "100%",
            }}
            className={`h-full transition-none overflow-hidden relative flex-1 ${
              isDragging ? "pointer-events-none" : ""
            }`}
          >
            {isQuizOpen ? (
              <QuizPanel key={note.id} note={note} />
            ) : isLoadingNote || note.content_in_r2 ? (
              <div className="h-full flex items-center justify-center bg-white dark:bg-slate-950 text-xs text-slate-500 dark:text-slate-400 space-x-2">
                <Loader2 className="w-4 h-4 animate-spin text-blue-600 dark:text-blue-400" />
                <span>Loading note…</span>
              </div>
            ) : (
              <NoteEditor
                key={`${note.id}-${note.extraction_status}`}
                initialContent={note.content}
                isAdmin={isAdmin}
                readOnly={note.extraction_status === "processing" || isExtracting}
                title={note.title}
                onSave={async (content) => {
                  await onUpdateNote({ content });
                }}
              />
            )}
          </div>
        )}

        {!isSlideOpen && (
          <button
            onClick={() => setIsSlideOpen(true)}
            className="absolute top-4 left-4 z-30 px-3 py-1.5 bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-700 shadow-md rounded-lg text-xs font-semibold text-slate-700 dark:text-slate-200 hover:bg-blue-50 dark:hover:bg-slate-800 hover:text-blue-600 dark:hover:text-blue-400 transition flex items-center space-x-1.5"
            title="Show Slide"
          >
            <Eye className="w-3.5 h-3.5 text-blue-600 dark:text-blue-400" />
            <span>Show Slide</span>
          </button>
        )}

        {!rightPaneOpen && (
          <button
            onClick={() => setIsEditorOpen(true)}
            className="absolute top-4 right-4 z-30 px-3 py-1.5 bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-700 shadow-md rounded-lg text-xs font-semibold text-slate-700 dark:text-slate-200 hover:bg-blue-50 dark:hover:bg-slate-800 hover:text-blue-600 dark:hover:text-blue-400 transition flex items-center space-x-1.5"
            title="Show Notes"
          >
            <Eye className="w-3.5 h-3.5 text-blue-600 dark:text-blue-400" />
            <span>Show Notes</span>
          </button>
        )}
      </div>
    </div>
  );
}
