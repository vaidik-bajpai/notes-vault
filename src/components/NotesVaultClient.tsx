"use client";

import React, { useState, useEffect, useRef, useCallback } from "react";
import { useRouter } from "next/navigation";
import { Folder, Note } from "@/types/database";
import { QuizSize, SavedQuiz } from "@/types/quiz";
import { Sidebar } from "@/components/Sidebar";
import { SplitWorkspace } from "@/components/SplitWorkspace";
import { ToastContainer, ToastItem, ToastVariant } from "@/components/Toast";
import { isStaleProcessing, isUsableExtractedText } from "@/lib/note-validation";
import type { SessionUser } from "@/lib/session";

interface NotesVaultClientProps {
  initialUser: SessionUser;
}

const MAX_UPLOAD_BYTES = 50 * 1024 * 1024;
const REQUIRED_QUIZ_SIZES: QuizSize[] = ["small", "big", "detailed"];

function hasMissingQuizTiers(quizzes: SavedQuiz[]): boolean {
  const present = new Set(quizzes.map((q) => q.size));
  return REQUIRED_QUIZ_SIZES.some((size) => !present.has(size));
}

function extractSlideFileKey(note: Note): string {
  if (note.original_slide_url?.includes("/slides/")) {
    const parts = note.original_slide_url.split("/slides/");
    return `slides/${parts[1].split("?")[0]}`;
  }
  if (note.original_file_name) {
    return `slides/${note.original_file_name}`;
  }
  return "slides/slide.pdf";
}

function shouldAutoExtractOnOpen(note: Note, inFlightIds: Set<string>): boolean {
  if (!note.original_slide_url) return false;
  if (note.content_in_r2) return false;
  if (inFlightIds.has(note.id)) return false;

  const hasValidText = isUsableExtractedText(note.content);

  if (note.extraction_status === "completed" && hasValidText) {
    return false;
  }

  if (note.extraction_status === "processing" && !isStaleProcessing(note.updated_at)) {
    return false;
  }

  return !hasValidText || note.extraction_status === "failed";
}

export function NotesVaultClient({ initialUser }: NotesVaultClientProps) {
  const router = useRouter();
  const [folders, setFolders] = useState<Folder[]>([]);
  const [notes, setNotes] = useState<Note[]>([]);
  const [selectedFolderId, setSelectedFolderId] = useState<string | null>(null);
  const [selectedNoteId, setSelectedNoteId] = useState<string | null>(null);
  const [dbNotice, setDbNotice] = useState<string | null>(null);
  const [toasts, setToasts] = useState<ToastItem[]>([]);

  const [quizzesByNoteId, setQuizzesByNoteId] = useState<Record<string, SavedQuiz[]>>({});
  const [loadingQuizNoteIds, setLoadingQuizNoteIds] = useState<string[]>([]);
  const [recoveringQuizNoteIds, setRecoveringQuizNoteIds] = useState<string[]>([]);

  const userRole = initialUser.role;
  const userEmail = initialUser.email;
  const isAdmin = userRole === "admin";

  const [isSidebarOpen, setIsSidebarOpen] = useState(true);
  const [sidebarWidth, setSidebarWidth] = useState(300);
  const [isSidebarDragging, setIsSidebarDragging] = useState(false);

  const [isUploading, setIsUploading] = useState(false);
  const [uploadProgress, setUploadProgress] = useState(0);
  const [extractingNoteIds, setExtractingNoteIds] = useState<string[]>([]);
  const [isLoadingNote, setIsLoadingNote] = useState(false);

  const inFlightExtractionsRef = useRef<Set<string>>(new Set());
  const checkedOnOpenNoteIdRef = useRef<string | null>(null);
  const fetchedQuizIdsRef = useRef<Set<string>>(new Set());
  const inFlightQuizRecoveriesRef = useRef<Set<string>>(new Set());
  const recoveredQuizNoteIdRef = useRef<string | null>(null);

  const dismissToast = useCallback((id: string) => {
    setToasts((prev) => prev.filter((t) => t.id !== id));
  }, []);

  const showToast = useCallback(
    (message: string, variant: ToastVariant = "info") => {
      const id = `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
      setToasts((prev) => [...prev.slice(-3), { id, message, variant }]);
      const duration = variant === "error" ? 6000 : 4000;
      setTimeout(() => {
        dismissToast(id);
      }, duration);
    },
    [dismissToast]
  );

  useEffect(() => {
    let animationFrameId: number | null = null;

    const handleMouseMove = (e: MouseEvent) => {
      if (!isSidebarDragging) return;

      if (animationFrameId !== null) {
        cancelAnimationFrame(animationFrameId);
      }

      animationFrameId = requestAnimationFrame(() => {
        const newWidth = Math.min(Math.max(e.clientX, 200), 520);
        setSidebarWidth(newWidth);
      });
    };

    const handleMouseUp = () => {
      if (animationFrameId !== null) {
        cancelAnimationFrame(animationFrameId);
      }
      setIsSidebarDragging(false);
      document.body.style.cursor = "default";
      document.body.style.userSelect = "auto";
    };

    if (isSidebarDragging) {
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
  }, [isSidebarDragging]);

  useEffect(() => {
    async function loadInitialData() {
      try {
        const [foldersRes, notesRes] = await Promise.all([
          fetch("/api/folders"),
          fetch("/api/notes"),
        ]);

        if (foldersRes.status === 503 || notesRes.status === 503) {
          setDbNotice("Your workspace storage is still being set up. Please try again shortly.");
          return;
        }

        if (foldersRes.ok) {
          const foldersData = await foldersRes.json();
          if (Array.isArray(foldersData.folders)) {
            setFolders(foldersData.folders);
          }
        }

        if (notesRes.ok) {
          const notesData = await notesRes.json();
          if (Array.isArray(notesData.notes)) {
            setNotes(notesData.notes);
            if (notesData.notes.length > 0) {
              setSelectedNoteId(notesData.notes[0].id);
            }
          }
        }
      } catch (err) {
        console.error("Failed to load initial data:", err);
        showToast("Unable to load your library right now. Please refresh the page.", "error");
      }
    }
    loadInitialData();
  }, [showToast]);

  const activeNote = notes.find((n) => n.id === selectedNoteId) || null;
  const activeNoteNeedsFetch = Boolean(activeNote?.content_in_r2);

  useEffect(() => {
    if (!selectedNoteId || !activeNoteNeedsFetch) return;

    let cancelled = false;

    async function loadContent(id: string) {
      setIsLoadingNote(true);
      try {
        const res = await fetch(`/api/notes/${encodeURIComponent(id)}`);
        if (!res.ok) return;
        const data = await res.json();
        if (!cancelled && data?.note) {
          setNotes((prev) =>
            prev.map((n) =>
              n.id === id
                ? { ...n, content: data.note.content ?? "", content_in_r2: false }
                : n
            )
          );
        }
      } catch (err) {
        console.error("Failed to load note content:", err);
      } finally {
        if (!cancelled) {
          setIsLoadingNote(false);
        }
      }
    }

    loadContent(selectedNoteId);
    return () => {
      cancelled = true;
    };
  }, [selectedNoteId, activeNoteNeedsFetch]);

  const runExtraction = useCallback(
    async (noteId: string, fileKey: string, fileName?: string | null) => {
      if (!isAdmin || inFlightExtractionsRef.current.has(noteId)) return;

      inFlightExtractionsRef.current.add(noteId);
      setExtractingNoteIds((prev) => (prev.includes(noteId) ? prev : [...prev, noteId]));
      setNotes((prev) =>
        prev.map((n) =>
          n.id === noteId
            ? {
                ...n,
                content: `> **Processing slide deck…**\n> Extracting structured notes and generating Small, Big, and Detailed quizzes.`,
                content_in_r2: false,
                extraction_status: "processing",
              }
            : n
        )
      );

      try {
        const res = await fetch("/api/extract", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            noteId,
            fileKey,
            fileName: fileName || undefined,
          }),
        });

        const data = await res.json().catch(() => ({}));
        if (!res.ok || data.error) {
          throw new Error(
            data.error ||
              "We couldn't extract notes from this slide right now. Reopen it shortly to try again."
          );
        }

        if (Array.isArray(data?.quizzes)) {
          fetchedQuizIdsRef.current.add(noteId);
          setQuizzesByNoteId((prev) => ({
            ...prev,
            [noteId]: data.quizzes as SavedQuiz[],
          }));
        }

        if (data?.note?.content) {
          setNotes((prev) =>
            prev.map((n) =>
              n.id === noteId
                ? {
                    ...n,
                    content: data.note.content,
                    content_in_r2: false,
                    extraction_status: "completed",
                    updated_at: new Date().toISOString(),
                  }
                : n
            )
          );
        }

        showToast("Notes and quizzes are ready.", "success");
      } catch (err: unknown) {
        const message =
          err instanceof Error
            ? err.message
            : "We couldn't extract notes right now. Reopen this slide shortly to try again.";
        console.error("Extraction error:", err);
        setNotes((prev) =>
          prev.map((n) =>
            n.id === noteId
              ? {
                  ...n,
                  content: `> **Note Extraction Paused:** ${message}\n\nYou can still edit notes manually or reopen this slide later to retry.`,
                  content_in_r2: false,
                  extraction_status: "failed",
                  updated_at: new Date().toISOString(),
                }
              : n
          )
        );
        showToast(message, "error");
      } finally {
        inFlightExtractionsRef.current.delete(noteId);
        setExtractingNoteIds((prev) => prev.filter((id) => id !== noteId));
      }
    },
    [isAdmin, showToast]
  );

  useEffect(() => {
    if (!isAdmin || !activeNote) return;
    if (activeNote.content_in_r2) return;
    if (checkedOnOpenNoteIdRef.current === activeNote.id) return;

    checkedOnOpenNoteIdRef.current = activeNote.id;

    if (shouldAutoExtractOnOpen(activeNote, inFlightExtractionsRef.current)) {
      const fileKey = extractSlideFileKey(activeNote);
      const timer = setTimeout(() => {
        void runExtraction(activeNote.id, fileKey, activeNote.original_file_name);
      }, 0);
      return () => clearTimeout(timer);
    }
  }, [isAdmin, activeNote, runExtraction]);

  const activeNoteId = activeNote?.id ?? null;
  const activeNoteReadyForQuizzes = Boolean(
    activeNote &&
      activeNote.original_slide_url &&
      !activeNote.content_in_r2 &&
      activeNote.extraction_status === "completed" &&
      isUsableExtractedText(activeNote.content)
  );

  useEffect(() => {
    if (!activeNoteId || !activeNoteReadyForQuizzes) return;

    let cancelled = false;
    const noteId = activeNoteId;

    async function loadAndRecoverQuizzes() {
      let currentQuizzes = quizzesByNoteId[noteId];

      if (!fetchedQuizIdsRef.current.has(noteId)) {
        fetchedQuizIdsRef.current.add(noteId);
        setLoadingQuizNoteIds((prev) => (prev.includes(noteId) ? prev : [...prev, noteId]));

        try {
          const res = await fetch(`/api/quizzes?noteId=${encodeURIComponent(noteId)}`, {
            cache: "no-store",
          });
          if (res.ok) {
            const data = await res.json();
            const list = Array.isArray(data.quizzes) ? (data.quizzes as SavedQuiz[]) : [];
            currentQuizzes = list;
            if (!cancelled) {
              setQuizzesByNoteId((prev) => ({ ...prev, [noteId]: list }));
            }
          } else {
            fetchedQuizIdsRef.current.delete(noteId);
          }
        } catch (err) {
          fetchedQuizIdsRef.current.delete(noteId);
          console.error("Failed to fetch quizzes:", err);
        } finally {
          if (!cancelled) {
            setLoadingQuizNoteIds((prev) => prev.filter((id) => id !== noteId));
          }
        }
      }

      if (
        isAdmin &&
        currentQuizzes &&
        hasMissingQuizTiers(currentQuizzes) &&
        !inFlightQuizRecoveriesRef.current.has(noteId) &&
        recoveredQuizNoteIdRef.current !== noteId
      ) {
        recoveredQuizNoteIdRef.current = noteId;
        inFlightQuizRecoveriesRef.current.add(noteId);
        setRecoveringQuizNoteIds((prev) => (prev.includes(noteId) ? prev : [...prev, noteId]));

        try {
          const res = await fetch("/api/quizzes/recover", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ noteId }),
          });
          const data = await res.json().catch(() => ({}));
          if (res.ok && Array.isArray(data?.quizzes)) {
            setQuizzesByNoteId((prev) => ({
              ...prev,
              [noteId]: data.quizzes as SavedQuiz[],
            }));
            if (data.recoveredCount > 0) {
              showToast("Missing quizzes have been prepared.", "success");
            }
          } else if (!res.ok && data?.error) {
            showToast(data.error, "error");
          }
        } catch (err) {
          console.error("Quiz recovery error:", err);
        } finally {
          inFlightQuizRecoveriesRef.current.delete(noteId);
          setRecoveringQuizNoteIds((prev) => prev.filter((id) => id !== noteId));
        }
      }
    }

    const timer = setTimeout(() => {
      void loadAndRecoverQuizzes();
    }, 0);

    return () => {
      cancelled = true;
      clearTimeout(timer);
    };
  }, [activeNoteId, activeNoteReadyForQuizzes, isAdmin, quizzesByNoteId, showToast]);

  const handleCreateFolder = async (name: string) => {
    if (!isAdmin) return;

    const res = await fetch("/api/folders", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ name }),
    });

    if (!res.ok) {
      const err = await res.json().catch(() => ({}));
      showToast(err.error || "Unable to create the folder right now.", "error");
      return;
    }

    const { folder } = (await res.json()) as { folder: Folder };
    setFolders((prev) => [...prev, folder]);
    setSelectedFolderId(folder.id);
    setDbNotice(null);
    showToast(`Folder "${folder.name}" created.`, "success");
  };

  const handleDeleteFolder = async (id: string) => {
    if (!isAdmin) return;

    const res = await fetch(`/api/folders/${encodeURIComponent(id)}`, {
      method: "DELETE",
    });

    if (!res.ok) {
      const err = await res.json().catch(() => ({}));
      showToast(err.error || "Unable to delete this folder right now.", "error");
      return;
    }

    setFolders((prev) => prev.filter((f) => f.id !== id));
    const remainingNotes = notes.filter((n) => n.folder_id !== id);
    setNotes(remainingNotes);
    if (selectedFolderId === id) setSelectedFolderId(null);
    if (selectedNoteId && !remainingNotes.some((n) => n.id === selectedNoteId)) {
      setSelectedNoteId(remainingNotes[0]?.id ?? null);
    }
    showToast("Folder deleted.", "info");
  };

  const handleCreateBlankNote = async (folderId: string | null) => {
    if (!isAdmin) return;

    const res = await fetch("/api/notes", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        title: "Untitled Lecture Note",
        folder_id: folderId,
        content: "# Untitled Note\n\nType your notes here...",
        extraction_status: "none",
      }),
    });

    if (!res.ok) {
      const err = await res.json().catch(() => ({}));
      showToast(err.error || "Unable to create a new note right now.", "error");
      return;
    }

    const { note } = (await res.json()) as { note: Note };
    setNotes((prev) => [note, ...prev]);
    setSelectedNoteId(note.id);
    setDbNotice(null);
  };

  const handleUploadSlide = async (file: File, folderId: string | null) => {
    if (!isAdmin) return;

    const isPdf =
      file.type === "application/pdf" || file.name.toLowerCase().endsWith(".pdf");
    if (!isPdf) {
      showToast("Please choose a valid PDF file.", "error");
      return;
    }

    if (file.size > MAX_UPLOAD_BYTES) {
      showToast("This PDF is larger than 50 MB. Please upload a smaller file.", "error");
      return;
    }

    setIsUploading(true);
    setUploadProgress(15);

    let uploadedKey = "";
    let uploadedViewUrl = "";

    try {
      try {
        const res = await fetch("/api/upload-url", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ fileName: file.name, fileType: file.type }),
        });

        if (!res.ok) throw new Error("Presigned upload unavailable");

        const { uploadUrl, fileKey, viewUrl } = await res.json();
        setUploadProgress(40);

        await new Promise<void>((resolve, reject) => {
          const xhr = new XMLHttpRequest();
          xhr.open("PUT", uploadUrl);
          xhr.setRequestHeader("Content-Type", file.type || "application/pdf");

          xhr.upload.onprogress = (e) => {
            if (e.lengthComputable) {
              const percent = Math.round((e.loaded / e.total) * 45) + 40;
              setUploadProgress(percent);
            }
          };

          xhr.onload = () => {
            if (xhr.status >= 200 && xhr.status < 300) {
              resolve();
            } else {
              reject(new Error(`Upload returned status ${xhr.status}`));
            }
          };

          xhr.onerror = () => reject(new Error("Direct upload unavailable"));
          xhr.send(file);
        });

        uploadedKey = fileKey;
        uploadedViewUrl = viewUrl;
      } catch {
        setUploadProgress(50);

        const formData = new FormData();
        formData.append("file", file);

        const fallbackRes = await fetch("/api/upload", {
          method: "POST",
          body: formData,
        });

        if (!fallbackRes.ok) {
          const errData = await fallbackRes.json().catch(() => ({}));
          throw new Error(
            errData.error ||
              "We couldn't upload your file right now. Please try again."
          );
        }

        const data = await fallbackRes.json();
        uploadedKey = data.fileKey;
        uploadedViewUrl = data.viewUrl;
      }

      setUploadProgress(90);

      const cleanTitle = file.name.replace(/\.pdf$/i, "").replace(/[-_]/g, " ");
      const initialContent = `> **Processing slide deck…**\n> Extracting structured notes and generating Small, Big, and Detailed quizzes.`;

      const createRes = await fetch("/api/notes", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          folder_id: folderId,
          title: cleanTitle,
          content: initialContent,
          original_slide_url: uploadedViewUrl,
          original_file_name: file.name,
          file_size: file.size,
          extraction_status: "pending",
        }),
      });

      if (!createRes.ok) {
        const errData = await createRes.json().catch(() => ({}));
        throw new Error(
          errData.error || "Unable to save this slide right now. Please try again."
        );
      }

      const { note: savedNote } = (await createRes.json()) as { note: Note };

      checkedOnOpenNoteIdRef.current = savedNote.id;
      setNotes((prev) => [savedNote, ...prev]);
      setSelectedNoteId(savedNote.id);
      setIsUploading(false);
      setUploadProgress(100);
      setDbNotice(null);
      showToast("Slide uploaded. Preparing notes and quizzes…", "info");

      void runExtraction(savedNote.id, uploadedKey, file.name);
    } catch (err: unknown) {
      const message =
        err instanceof Error
          ? err.message
          : "We couldn't upload your file right now. Please try again.";
      console.error("Upload error:", err);
      showToast(message, "error");
      setIsUploading(false);
    }
  };

  const handleUpdateNote = async (updated: Partial<Note>) => {
    if (!isAdmin || !selectedNoteId) return;

    setNotes((prev) =>
      prev.map((n) =>
        n.id === selectedNoteId
          ? {
              ...n,
              ...updated,
              content_in_r2: false,
              updated_at: new Date().toISOString(),
            }
          : n
      )
    );

    const res = await fetch(`/api/notes/${encodeURIComponent(selectedNoteId)}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(updated),
    });

    if (!res.ok) {
      const err = await res.json().catch(() => ({}));
      showToast(err.error || "Unable to save your changes right now.", "error");
      throw new Error("Save failed");
    }
  };

  const handleDeleteNote = async (id: string) => {
    if (!isAdmin) return;

    const res = await fetch(`/api/notes/${encodeURIComponent(id)}`, {
      method: "DELETE",
    });

    if (!res.ok) {
      const err = await res.json().catch(() => ({}));
      showToast(err.error || "Unable to delete this note right now.", "error");
      return;
    }

    fetchedQuizIdsRef.current.delete(id);
    setQuizzesByNoteId((prev) => {
      const next = { ...prev };
      delete next[id];
      return next;
    });

    const remaining = notes.filter((n) => n.id !== id);
    setNotes(remaining);
    if (selectedNoteId === id) {
      setSelectedNoteId(remaining.length > 0 ? remaining[0].id : null);
    }
    showToast("Note deleted.", "info");
  };

  const handleMoveNote = async (noteId: string, targetFolderId: string | null) => {
    if (!isAdmin) return;

    const existing = notes.find((n) => n.id === noteId);
    if (!existing || existing.folder_id === targetFolderId) return;

    const previousFolderId = existing.folder_id;
    const now = new Date().toISOString();

    setNotes((prev) =>
      prev.map((n) =>
        n.id === noteId ? { ...n, folder_id: targetFolderId, updated_at: now } : n
      )
    );

    try {
      const res = await fetch(`/api/notes/${encodeURIComponent(noteId)}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ folder_id: targetFolderId }),
      });

      if (!res.ok) {
        const err = await res.json().catch(() => ({}));
        throw new Error(err.error || "Unable to move note right now.");
      }

      const destName = targetFolderId
        ? folders.find((f) => f.id === targetFolderId)?.name || "folder"
        : "Unfiled";
      showToast(`Moved to "${destName}".`, "success");
    } catch (err: unknown) {
      console.error("Move note error:", err);
      setNotes((prev) =>
        prev.map((n) =>
          n.id === noteId ? { ...n, folder_id: previousFolderId } : n
        )
      );
      showToast(
        err instanceof Error ? err.message : "Could not move note to that folder.",
        "error"
      );
    }
  };

  const handleSignOut = async () => {
    await fetch("/api/auth/logout", { method: "POST" }).catch(() => {});
    router.replace("/login");
    router.refresh();
  };

  const isActiveNoteExtracting = Boolean(
    activeNote && extractingNoteIds.includes(activeNote.id)
  );
  const activeQuizzes = activeNote ? (quizzesByNoteId[activeNote.id] ?? []) : [];
  const isLoadingActiveQuizzes = Boolean(
    activeNote && loadingQuizNoteIds.includes(activeNote.id)
  );
  const isRecoveringActiveQuizzes = Boolean(
    activeNote && recoveringQuizNoteIds.includes(activeNote.id)
  );

  return (
    <div className="flex h-screen w-screen overflow-hidden bg-slate-100 dark:bg-black font-sans relative">
      {isSidebarDragging && (
        <div className="fixed inset-0 z-50 cursor-col-resize select-none pointer-events-auto bg-transparent" />
      )}

      {isSidebarOpen && (
        <>
          <Sidebar
            folders={folders}
            notes={notes}
            selectedFolderId={selectedFolderId}
            selectedNoteId={selectedNoteId}
            onSelectFolder={setSelectedFolderId}
            onSelectNote={setSelectedNoteId}
            onCreateFolder={handleCreateFolder}
            onDeleteFolder={handleDeleteFolder}
            onCreateBlankNote={handleCreateBlankNote}
            onUploadSlide={handleUploadSlide}
            onDeleteNote={handleDeleteNote}
            onMoveNote={handleMoveNote}
            userRole={userRole}
            userEmail={userEmail}
            onSignOut={handleSignOut}
            isUploading={isUploading}
            uploadProgress={uploadProgress}
            width={sidebarWidth}
            onToggleCollapse={() => setIsSidebarOpen(false)}
          />

          <div
            onMouseDown={(e) => {
              e.preventDefault();
              setIsSidebarDragging(true);
            }}
            onDoubleClick={() => setSidebarWidth(300)}
            className={`w-1.5 bg-slate-200/80 dark:bg-neutral-900 hover:bg-blue-400 dark:hover:bg-blue-500 transition-colors cursor-col-resize shrink-0 z-20 group relative ${
              isSidebarDragging ? "bg-blue-500" : ""
            }`}
            title="Drag to resize sidebar (Double click to reset to 300px)"
          >
            <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-0.5 h-8 bg-slate-400 dark:bg-neutral-700 group-hover:bg-white rounded-full opacity-60 group-hover:opacity-100" />
          </div>
        </>
      )}

      <div className="flex-1 flex flex-col h-full overflow-hidden">
        {dbNotice && (
          <div className="px-4 py-2 bg-amber-50 dark:bg-neutral-950 border-b border-amber-200 dark:border-neutral-800 text-xs text-amber-800 dark:text-amber-300 font-medium shrink-0">
            {dbNotice}
          </div>
        )}
        <SplitWorkspace
          note={activeNote}
          folders={folders}
          quizzes={activeQuizzes}
          isLoadingQuizzes={isLoadingActiveQuizzes}
          isRecoveringQuizzes={isRecoveringActiveQuizzes}
          isAdmin={isAdmin}
          onUpdateNote={handleUpdateNote}
          onMoveNote={handleMoveNote}
          isExtracting={isActiveNoteExtracting}
          isLoadingNote={isLoadingNote}
          isSidebarOpen={isSidebarOpen}
          onToggleSidebar={() => setIsSidebarOpen(true)}
        />
      </div>

      <ToastContainer toasts={toasts} onDismiss={dismissToast} />
    </div>
  );
}
