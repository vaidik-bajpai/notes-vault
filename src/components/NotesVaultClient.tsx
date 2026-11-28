"use client";

import React, { useState, useEffect, useRef, useCallback } from "react";
import { useRouter } from "next/navigation";
import { Folder, Note } from "@/types/database";
import { Sidebar } from "@/components/Sidebar";
import { SplitWorkspace } from "@/components/SplitWorkspace";
import { isStaleProcessing, isUsableExtractedText } from "@/lib/note-validation";
import type { SessionUser } from "@/lib/session";

interface NotesVaultClientProps {
  initialUser: SessionUser;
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

  // Already has extracted text -> show it without re-extracting
  if (note.extraction_status === "completed" && hasValidText) {
    return false;
  }

  // Already actively extracting -> do not start a duplicate extraction
  if (note.extraction_status === "processing" && !isStaleProcessing(note.updated_at)) {
    return false;
  }

  // Extract only when text is missing/bad or previous extraction resolved to an error/stale state
  return !hasValidText || note.extraction_status === "failed";
}

export function NotesVaultClient({ initialUser }: NotesVaultClientProps) {
  const router = useRouter();
  const [folders, setFolders] = useState<Folder[]>([]);
  const [notes, setNotes] = useState<Note[]>([]);
  const [selectedFolderId, setSelectedFolderId] = useState<string | null>(null);
  const [selectedNoteId, setSelectedNoteId] = useState<string | null>(null);
  const [dbNotice, setDbNotice] = useState<string | null>(null);

  const userRole = initialUser.role;
  const userEmail = initialUser.email;
  const isAdmin = userRole === "admin";

  // Sidebar resizable & toggle state
  const [isSidebarOpen, setIsSidebarOpen] = useState(true);
  const [sidebarWidth, setSidebarWidth] = useState(300);
  const [isSidebarDragging, setIsSidebarDragging] = useState(false);

  // Upload, extraction, and lazy note load state
  const [isUploading, setIsUploading] = useState(false);
  const [uploadProgress, setUploadProgress] = useState(0);
  const [extractingNoteIds, setExtractingNoteIds] = useState<string[]>([]);
  const [isLoadingNote, setIsLoadingNote] = useState(false);

  const inFlightExtractionsRef = useRef<Set<string>>(new Set());
  const checkedOnOpenNoteIdRef = useRef<string | null>(null);

  // Handle sidebar dragging with requestAnimationFrame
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

  // Load lightweight folder & note metadata from server APIs
  useEffect(() => {
    async function loadInitialData() {
      try {
        const [foldersRes, notesRes] = await Promise.all([
          fetch("/api/folders"),
          fetch("/api/notes"),
        ]);

        if (foldersRes.status === 503 || notesRes.status === 503) {
          setDbNotice(
            "Supabase tables are not initialized yet. Run supabase/schema.sql in your Supabase SQL Editor."
          );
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
      }
    }
    loadInitialData();
  }, []);

  const activeNote = notes.find((n) => n.id === selectedNoteId) || null;
  const activeNoteNeedsFetch = Boolean(activeNote?.content_in_r2);

  // Lazy-fetch R2 Markdown content when an R2-backed note is selected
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

  // Shared single-flight extraction runner (used on upload and missing/failed recovery on open)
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
          throw new Error(data.error || "Extraction failed");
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
      } catch (err: unknown) {
        const message = err instanceof Error ? err.message : "Extraction failed";
        console.error("Extraction error:", err);
        setNotes((prev) =>
          prev.map((n) =>
            n.id === noteId
              ? {
                  ...n,
                  content: `> **Extraction Failed:** ${message}\n\nYou can edit these notes directly.`,
                  content_in_r2: false,
                  extraction_status: "failed",
                  updated_at: new Date().toISOString(),
                }
              : n
          )
        );
      } finally {
        inFlightExtractionsRef.current.delete(noteId);
        setExtractingNoteIds((prev) => prev.filter((id) => id !== noteId));
      }
    },
    [isAdmin]
  );

  // When opening a slide, show extracted text if present; otherwise extract only if not already extracting or if resolved to error/bad state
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

  // Folder actions (admin only)
  const handleCreateFolder = async (name: string) => {
    if (!isAdmin) return;

    const res = await fetch("/api/folders", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ name }),
    });

    if (!res.ok) {
      const err = await res.json().catch(() => ({}));
      alert(err.error || "Failed to create folder");
      return;
    }

    const { folder } = (await res.json()) as { folder: Folder };
    setFolders((prev) => [...prev, folder]);
    setSelectedFolderId(folder.id);
    setDbNotice(null);
  };

  const handleDeleteFolder = async (id: string) => {
    if (!isAdmin) return;

    const res = await fetch(`/api/folders/${encodeURIComponent(id)}`, {
      method: "DELETE",
    });

    if (!res.ok) {
      const err = await res.json().catch(() => ({}));
      alert(err.error || "Failed to delete folder");
      return;
    }

    setFolders((prev) => prev.filter((f) => f.id !== id));
    const remainingNotes = notes.filter((n) => n.folder_id !== id);
    setNotes(remainingNotes);
    if (selectedFolderId === id) setSelectedFolderId(null);
    if (selectedNoteId && !remainingNotes.some((n) => n.id === selectedNoteId)) {
      setSelectedNoteId(remainingNotes[0]?.id ?? null);
    }
  };

  // Note actions (admin only)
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
      alert(err.error || "Failed to create note");
      return;
    }

    const { note } = (await res.json()) as { note: Note };
    setNotes((prev) => [note, ...prev]);
    setSelectedNoteId(note.id);
    setDbNotice(null);
  };

  // Upload lecture slide directly to Cloudflare R2 (with automatic server-side fallback if browser CORS is blocked)
  const handleUploadSlide = async (file: File, folderId: string | null) => {
    if (!isAdmin) return;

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

        if (!res.ok) throw new Error("Could not get presigned upload URL");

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
              reject(new Error(`Direct R2 upload failed with status ${xhr.status}`));
            }
          };

          xhr.onerror = () => reject(new Error("CORS or network error on direct R2 upload"));
          xhr.send(file);
        });

        uploadedKey = fileKey;
        uploadedViewUrl = viewUrl;
      } catch (directErr) {
        console.warn(
          "Direct R2 upload encountered CORS/network error. Switching to server-side R2 upload fallback...",
          directErr
        );
        setUploadProgress(50);

        const formData = new FormData();
        formData.append("file", file);

        const fallbackRes = await fetch("/api/upload", {
          method: "POST",
          body: formData,
        });

        if (!fallbackRes.ok) {
          const errData = await fallbackRes.json().catch(() => ({}));
          throw new Error(errData.error || "Server upload to R2 failed");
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
        throw new Error(errData.error || "Failed to save note to database");
      }

      const { note: savedNote } = (await createRes.json()) as { note: Note };

      checkedOnOpenNoteIdRef.current = savedNote.id;
      setNotes((prev) => [savedNote, ...prev]);
      setSelectedNoteId(savedNote.id);
      setIsUploading(false);
      setUploadProgress(100);
      setDbNotice(null);

      void runExtraction(savedNote.id, uploadedKey, file.name);
    } catch (err: unknown) {
      const message = err instanceof Error ? err.message : "Unknown upload error";
      console.error("Upload error:", err);
      alert(`Upload failed: ${message}`);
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
      throw new Error("Failed to save changes to database");
    }
  };

  const handleDeleteNote = async (id: string) => {
    if (!isAdmin) return;

    const res = await fetch(`/api/notes/${encodeURIComponent(id)}`, {
      method: "DELETE",
    });

    if (!res.ok) {
      const err = await res.json().catch(() => ({}));
      alert(err.error || "Failed to delete note");
      return;
    }

    const remaining = notes.filter((n) => n.id !== id);
    setNotes(remaining);
    if (selectedNoteId === id) {
      setSelectedNoteId(remaining.length > 0 ? remaining[0].id : null);
    }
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
        throw new Error("Failed to move note");
      }
    } catch (err) {
      console.error("Move note error:", err);
      setNotes((prev) =>
        prev.map((n) =>
          n.id === noteId ? { ...n, folder_id: previousFolderId } : n
        )
      );
      alert("Could not move note to the selected folder.");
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

  return (
    <div className="flex h-screen w-screen overflow-hidden bg-slate-100 dark:bg-slate-950 font-sans relative">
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
            className={`w-1.5 bg-slate-200/80 dark:bg-slate-800 hover:bg-blue-400 dark:hover:bg-blue-500 transition-colors cursor-col-resize shrink-0 z-20 group relative ${
              isSidebarDragging ? "bg-blue-500" : ""
            }`}
            title="Drag to resize sidebar (Double click to reset to 300px)"
          >
            <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-0.5 h-8 bg-slate-400 dark:bg-slate-600 group-hover:bg-white rounded-full opacity-60 group-hover:opacity-100" />
          </div>
        </>
      )}

      <div className="flex-1 flex flex-col h-full overflow-hidden">
        {dbNotice && (
          <div className="px-4 py-2 bg-amber-50 dark:bg-amber-950/60 border-b border-amber-200 dark:border-amber-900 text-xs text-amber-800 dark:text-amber-300 font-medium shrink-0">
            {dbNotice}
          </div>
        )}
        <SplitWorkspace
          note={activeNote}
          folders={folders}
          isAdmin={isAdmin}
          onUpdateNote={handleUpdateNote}
          onMoveNote={handleMoveNote}
          isExtracting={isActiveNoteExtracting}
          isLoadingNote={isLoadingNote}
          isSidebarOpen={isSidebarOpen}
          onToggleSidebar={() => setIsSidebarOpen(true)}
        />
      </div>
    </div>
  );
}
