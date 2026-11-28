"use client";

import React, { useState } from "react";
import { Folder, Note, UserRole } from "@/types/database";
import {
  Folder as FolderIcon,
  FolderInput,
  Plus,
  Trash2,
  FileText,
  UploadCloud,
  Search,
  BookOpen,
  ChevronRight,
  ShieldCheck,
  User,
  Loader2,
  PanelLeftClose,
  ChevronDown,
  LogOut,
  Check,
  GripVertical,
} from "lucide-react";
import { ThemeToggle } from "./ThemeToggle";

interface SidebarProps {
  folders: Folder[];
  notes: Note[];
  selectedFolderId: string | null;
  selectedNoteId: string | null;
  onSelectFolder: (id: string | null) => void;
  onSelectNote: (id: string) => void;
  onCreateFolder: (name: string) => Promise<void>;
  onDeleteFolder: (id: string) => Promise<void>;
  onCreateBlankNote: (folderId: string | null) => Promise<void>;
  onUploadSlide: (file: File, folderId: string | null) => Promise<void>;
  onDeleteNote: (id: string) => Promise<void>;
  onMoveNote: (noteId: string, folderId: string | null) => Promise<void>;
  userRole: UserRole;
  userEmail: string;
  onSignOut: () => void;
  isUploading: boolean;
  uploadProgress: number;
  width?: number;
  onToggleCollapse?: () => void;
}

export function Sidebar({
  folders,
  notes,
  selectedFolderId,
  selectedNoteId,
  onSelectFolder,
  onSelectNote,
  onCreateFolder,
  onDeleteFolder,
  onCreateBlankNote,
  onUploadSlide,
  onDeleteNote,
  onMoveNote,
  userRole,
  userEmail,
  onSignOut,
  isUploading,
  uploadProgress,
  width = 300,
  onToggleCollapse,
}: SidebarProps) {
  const [searchQuery, setSearchQuery] = useState("");
  const [isCreatingFolder, setIsCreatingFolder] = useState(false);
  const [newFolderName, setNewFolderName] = useState("");
  const [isFoldersOpen, setIsFoldersOpen] = useState(true);
  const [isNotesOpen, setIsNotesOpen] = useState(true);
  const [draggingNoteId, setDraggingNoteId] = useState<string | null>(null);
  const [dragOverTarget, setDragOverTarget] = useState<string | null | undefined>(undefined);
  const [movingNoteId, setMovingNoteId] = useState<string | null>(null);
  const fileInputRef = React.useRef<HTMLInputElement>(null);

  const isAdmin = userRole === "admin";

  // Filter notes by search query and selected folder
  const filteredNotes = notes.filter((n) => {
    const query = searchQuery.toLowerCase();
    const matchesSearch =
      n.title.toLowerCase().includes(query) ||
      n.content.toLowerCase().includes(query);

    const matchesFolder =
      selectedFolderId === null || n.folder_id === selectedFolderId;

    return matchesSearch && matchesFolder;
  });

  const handleCreateFolderSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (newFolderName.trim()) {
      await onCreateFolder(newFolderName.trim());
      setNewFolderName("");
      setIsCreatingFolder(false);
    }
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files[0]) {
      const file = e.target.files[0];
      onUploadSlide(file, selectedFolderId);
      e.target.value = "";
    }
  };

  const handleDropOnFolder = async (e: React.DragEvent, targetFolderId: string | null) => {
    if (!isAdmin) return;
    e.preventDefault();
    const droppedNoteId = e.dataTransfer.getData("text/plain") || draggingNoteId;
    setDragOverTarget(undefined);
    setDraggingNoteId(null);
    if (droppedNoteId) {
      await onMoveNote(droppedNoteId, targetFolderId);
    }
  };

  return (
    <aside
      style={{ width: `${width}px` }}
      className="h-full border-r border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-900 flex flex-col shrink-0 select-none relative overflow-hidden"
    >
      {/* Brand Header */}
      <div className="h-14 border-b border-slate-200 dark:border-slate-800 px-3 flex items-center justify-between bg-white dark:bg-slate-900 shrink-0">
        <div className="flex items-center space-x-2 truncate">
          <div className="w-8 h-8 rounded-lg bg-blue-600 flex items-center justify-center text-white shadow-xs shrink-0">
            <BookOpen className="w-4 h-4" />
          </div>
          <div className="truncate">
            <h2 className="font-serif text-sm font-bold text-slate-900 dark:text-slate-100 leading-tight truncate">
              ExamVault
            </h2>
            <p className="text-[10px] text-slate-400 dark:text-slate-500 truncate">
              Lecture Archive
            </p>
          </div>
        </div>

        <div className="flex items-center space-x-1 shrink-0">
          {/* User Role Badge */}
          <div
            className="flex items-center space-x-1 px-1 py-0.5 rounded-md text-xs font-medium"
            title={`Signed in as ${userEmail} (${userRole})`}
          >
            {isAdmin ? (
              <span className="flex items-center space-x-1 text-blue-700 dark:text-blue-300 bg-blue-100 dark:bg-blue-950 px-1.5 py-0.5 rounded-full text-[10px] font-semibold">
                <ShieldCheck className="w-3 h-3" />
                <span>Admin</span>
              </span>
            ) : (
              <span className="flex items-center space-x-1 text-emerald-700 dark:text-emerald-300 bg-emerald-100 dark:bg-emerald-950 px-1.5 py-0.5 rounded-full text-[10px] font-semibold">
                <User className="w-3 h-3" />
                <span>Viewer</span>
              </span>
            )}
          </div>

          <ThemeToggle />

          {/* Close Sidebar Toggle */}
          {onToggleCollapse && (
            <button
              onClick={onToggleCollapse}
              className="p-1 text-slate-400 hover:text-slate-700 hover:bg-slate-100 dark:hover:text-slate-200 dark:hover:bg-slate-800 rounded-md transition"
              title="Collapse Sidebar"
            >
              <PanelLeftClose className="w-4 h-4" />
            </button>
          )}
        </div>
      </div>

      {/* Search Bar */}
      <div className="p-3 border-b border-slate-200/80 dark:border-slate-800 bg-white dark:bg-slate-900">
        <div className="relative">
          <Search className="w-4 h-4 text-slate-400 dark:text-slate-500 absolute left-3 top-2.5" />
          <input
            type="text"
            placeholder="Search notes or formulas..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="w-full text-xs pl-9 pr-3 py-2 bg-slate-100 dark:bg-slate-800 rounded-lg border-0 text-slate-800 dark:text-slate-100 placeholder-slate-400 dark:placeholder-slate-500 focus:outline-hidden focus:ring-2 focus:ring-blue-500/30 focus:bg-white dark:focus:bg-slate-950 transition"
          />
        </div>
      </div>

      {/* Main Sidebar scroll area */}
      <div className="flex-1 overflow-y-auto p-3 space-y-4">
        {/* Folders Section */}
        <div>
          <div className="flex items-center justify-between px-1 mb-1.5 text-xs font-semibold text-slate-500 dark:text-slate-400">
            <button
              onClick={() => setIsFoldersOpen(!isFoldersOpen)}
              className="flex items-center space-x-1 hover:text-slate-800 dark:hover:text-slate-200 transition py-0.5"
            >
              {isFoldersOpen ? (
                <ChevronDown className="w-3.5 h-3.5" />
              ) : (
                <ChevronRight className="w-3.5 h-3.5" />
              )}
              <span>FOLDERS ({folders.length})</span>
            </button>
            {isAdmin && isFoldersOpen && (
              <button
                onClick={() => setIsCreatingFolder(true)}
                className="p-1 hover:text-blue-600 dark:hover:text-blue-400 hover:bg-slate-200/60 dark:hover:bg-slate-800 rounded transition"
                title="Create Folder"
              >
                <Plus className="w-3.5 h-3.5" />
              </button>
            )}
          </div>

          {/* Collapsible Folders Container */}
          {isFoldersOpen && (
            <>
              {isCreatingFolder && (
                <form onSubmit={handleCreateFolderSubmit} className="mb-2 px-1">
                  <input
                    type="text"
                    placeholder="Folder name (e.g. Physics)"
                    value={newFolderName}
                    onChange={(e) => setNewFolderName(e.target.value)}
                    autoFocus
                    onBlur={() => !newFolderName && setIsCreatingFolder(false)}
                    className="w-full text-xs px-2.5 py-1.5 bg-white dark:bg-slate-950 text-slate-900 dark:text-slate-100 border border-blue-400 dark:border-blue-500 rounded-md focus:outline-hidden"
                  />
                </form>
              )}

              <div className="space-y-0.5">
                <button
                  onClick={() => onSelectFolder(null)}
                  onDragOver={(e) => {
                    if (!isAdmin || !draggingNoteId) return;
                    e.preventDefault();
                    e.dataTransfer.dropEffect = "move";
                    setDragOverTarget(null);
                  }}
                  onDragLeave={() => {
                    if (dragOverTarget === null) setDragOverTarget(undefined);
                  }}
                  onDrop={(e) => handleDropOnFolder(e, null)}
                  className={`w-full flex items-center justify-between px-2.5 py-1.5 rounded-lg text-xs font-medium transition ${
                    dragOverTarget === null
                      ? "ring-2 ring-blue-500 bg-blue-50 dark:bg-blue-950/70 text-blue-700 dark:text-blue-200"
                      : selectedFolderId === null
                        ? "bg-blue-50 dark:bg-blue-950/60 text-blue-700 dark:text-blue-300 font-semibold"
                        : "text-slate-600 dark:text-slate-300 hover:bg-slate-200/50 dark:hover:bg-slate-800/70"
                  }`}
                  title={isAdmin && draggingNoteId ? "Drop here to unfile from folder" : undefined}
                >
                  <div className="flex items-center space-x-2">
                    <FolderIcon className="w-3.5 h-3.5 text-slate-400 dark:text-slate-500" />
                    <span>{dragOverTarget === null ? "Unfile (All Notes)" : "All Notes"}</span>
                  </div>
                  <span className="text-[11px] text-slate-400 dark:text-slate-500">
                    {notes.length}
                  </span>
                </button>

                {folders.map((folder) => {
                  const count = notes.filter((n) => n.folder_id === folder.id).length;
                  const isSelected = selectedFolderId === folder.id;
                  const isDropHovered = dragOverTarget === folder.id;

                  return (
                    <div
                      key={folder.id}
                      onDragOver={(e) => {
                        if (!isAdmin || !draggingNoteId) return;
                        e.preventDefault();
                        e.dataTransfer.dropEffect = "move";
                        setDragOverTarget(folder.id);
                      }}
                      onDragLeave={() => {
                        if (dragOverTarget === folder.id) setDragOverTarget(undefined);
                      }}
                      onDrop={(e) => handleDropOnFolder(e, folder.id)}
                      className={`group flex items-center justify-between px-2.5 py-1.5 rounded-lg text-xs font-medium transition ${
                        isDropHovered
                          ? "ring-2 ring-blue-500 bg-blue-50 dark:bg-blue-950/70 text-blue-700 dark:text-blue-200"
                          : isSelected
                            ? "bg-blue-50 dark:bg-blue-950/60 text-blue-700 dark:text-blue-300 font-semibold"
                            : "text-slate-600 dark:text-slate-300 hover:bg-slate-200/50 dark:hover:bg-slate-800/70"
                      }`}
                    >
                      <button
                        onClick={() => onSelectFolder(folder.id)}
                        className="flex items-center space-x-2 flex-1 text-left truncate"
                      >
                        <FolderIcon
                          className={`w-3.5 h-3.5 ${
                            isSelected || isDropHovered
                              ? "text-blue-600 dark:text-blue-400"
                              : "text-slate-400 dark:text-slate-500"
                          }`}
                        />
                        <span className="truncate">{folder.name}</span>
                      </button>

                      <div className="flex items-center space-x-1">
                        <span className="text-[11px] text-slate-400 dark:text-slate-500 group-hover:hidden">
                          {count}
                        </span>
                        {isAdmin && (
                          <button
                            onClick={(e) => {
                              e.stopPropagation();
                              if (confirm(`Delete folder "${folder.name}"?`)) {
                                onDeleteFolder(folder.id);
                              }
                            }}
                            className="hidden group-hover:block p-1 text-slate-400 hover:text-rose-600 dark:hover:text-rose-400 transition"
                            title="Delete folder"
                          >
                            <Trash2 className="w-3 h-3" />
                          </button>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
            </>
          )}
        </div>

        {/* Upload Progress Bar */}
        {isUploading && (
          <div className="p-3 bg-blue-50 dark:bg-blue-950/50 border border-blue-200 dark:border-blue-800 rounded-lg text-xs">
            <div className="flex items-center justify-between text-blue-700 dark:text-blue-300 font-medium mb-1.5">
              <span className="flex items-center space-x-1.5">
                <Loader2 className="w-3.5 h-3.5 animate-spin" />
                <span>Uploading Slide...</span>
              </span>
              <span>{uploadProgress}%</span>
            </div>
            <div className="w-full bg-blue-200 dark:bg-blue-900 rounded-full h-1.5 overflow-hidden">
              <div
                className="bg-blue-600 dark:bg-blue-400 h-1.5 transition-all duration-200"
                style={{ width: `${uploadProgress}%` }}
              />
            </div>
          </div>
        )}

        {/* Notes in folder Section */}
        <div>
          <div className="flex items-center justify-between px-1 mb-1.5 text-xs font-semibold text-slate-500 dark:text-slate-400">
            <button
              onClick={() => setIsNotesOpen(!isNotesOpen)}
              className="flex items-center space-x-1 hover:text-slate-800 dark:hover:text-slate-200 transition py-0.5"
            >
              {isNotesOpen ? (
                <ChevronDown className="w-3.5 h-3.5" />
              ) : (
                <ChevronRight className="w-3.5 h-3.5" />
              )}
              <span>NOTES ({filteredNotes.length})</span>
            </button>
            {isAdmin && isNotesOpen && (
              <div className="flex items-center space-x-1">
                <button
                  onClick={() => fileInputRef.current?.click()}
                  className="p-1 text-blue-600 dark:text-blue-400 hover:bg-blue-50 dark:hover:bg-blue-950/60 rounded transition flex items-center space-x-1"
                  title="Upload Lecture Slide (PDF)"
                >
                  <UploadCloud className="w-3.5 h-3.5" />
                  <span className="text-[11px] font-medium">+ Slide</span>
                </button>
                <button
                  onClick={() => onCreateBlankNote(selectedFolderId)}
                  className="p-1 hover:text-slate-900 dark:hover:text-slate-100 hover:bg-slate-200/60 dark:hover:bg-slate-800 rounded transition"
                  title="Create Blank Note"
                >
                  <Plus className="w-3.5 h-3.5" />
                </button>
              </div>
            )}
          </div>

          <input
            ref={fileInputRef}
            type="file"
            accept="application/pdf"
            onChange={handleFileChange}
            className="hidden"
          />

          {/* Notes List Container */}
          {isNotesOpen && (
            <div className="space-y-1">
              {filteredNotes.length === 0 ? (
                <div className="py-6 text-center text-xs text-slate-400 dark:text-slate-500">
                  No notes in this folder.
                  {isAdmin && (
                    <p className="mt-1 text-[11px] text-slate-500 dark:text-slate-400">
                      Upload a slide PDF or create a note.
                    </p>
                  )}
                </div>
              ) : (
                filteredNotes.map((note) => {
                  const isSelected = selectedNoteId === note.id;
                  const isDraggingThis = draggingNoteId === note.id;
                  const isMovingThis = movingNoteId === note.id;
                  const currentFolderName = note.folder_id
                    ? folders.find((f) => f.id === note.folder_id)?.name
                    : null;

                  return (
                    <div
                      key={note.id}
                      draggable={isAdmin}
                      onDragStart={(e) => {
                        if (!isAdmin) return;
                        e.dataTransfer.setData("text/plain", note.id);
                        e.dataTransfer.effectAllowed = "move";
                        setDraggingNoteId(note.id);
                        setIsFoldersOpen(true);
                      }}
                      onDragEnd={() => {
                        setDraggingNoteId(null);
                        setDragOverTarget(undefined);
                      }}
                      onClick={() => onSelectNote(note.id)}
                      className={`group cursor-pointer p-2.5 rounded-lg border text-xs transition ${
                        isDraggingThis ? "opacity-50" : ""
                      } ${
                        isSelected
                          ? "bg-white dark:bg-slate-800 border-blue-500 shadow-xs"
                          : "bg-white/80 dark:bg-slate-900/80 border-slate-200/80 dark:border-slate-800 hover:bg-white dark:hover:bg-slate-800/80 hover:border-slate-300 dark:hover:border-slate-700"
                      }`}
                    >
                      <div className="flex items-start justify-between gap-1">
                        <div className="flex items-center space-x-1.5 overflow-hidden">
                          {isAdmin && (
                            <GripVertical
                              className="w-3 h-3 text-slate-300 dark:text-slate-600 shrink-0 cursor-grab active:cursor-grabbing"
                              aria-hidden="true"
                            />
                          )}
                          <FileText
                            className={`w-3.5 h-3.5 shrink-0 ${
                              note.original_slide_url
                                ? "text-rose-500 dark:text-rose-400"
                                : "text-blue-500 dark:text-blue-400"
                            }`}
                          />
                          <span
                            className={`font-semibold truncate ${
                              isSelected
                                ? "text-blue-700 dark:text-blue-300"
                                : "text-slate-800 dark:text-slate-200"
                            }`}
                          >
                            {note.title}
                          </span>
                        </div>

                        {isAdmin && (
                          <div className="flex items-center space-x-0.5 shrink-0">
                            <button
                              type="button"
                              onClick={(e) => {
                                e.stopPropagation();
                                setMovingNoteId(isMovingThis ? null : note.id);
                              }}
                              className={`p-1 rounded transition ${
                                isMovingThis
                                  ? "text-blue-600 dark:text-blue-400 bg-blue-50 dark:bg-blue-950/60 opacity-100"
                                  : "opacity-0 group-hover:opacity-100 text-slate-400 hover:text-blue-600 dark:hover:text-blue-400"
                              }`}
                              title="Move to folder"
                            >
                              <FolderInput className="w-3 h-3" />
                            </button>
                            <button
                              type="button"
                              onClick={(e) => {
                                e.stopPropagation();
                                if (confirm(`Delete note "${note.title}"?`)) {
                                  onDeleteNote(note.id);
                                }
                              }}
                              className="opacity-0 group-hover:opacity-100 p-1 text-slate-400 hover:text-rose-600 dark:hover:text-rose-400 transition"
                              title="Delete note"
                            >
                              <Trash2 className="w-3 h-3" />
                            </button>
                          </div>
                        )}
                      </div>

                      <div className="mt-1.5 flex items-center justify-between text-[10px] text-slate-400 dark:text-slate-500 gap-2">
                        <span className="truncate">
                          {new Date(note.updated_at).toLocaleDateString()}
                          {currentFolderName ? ` · ${currentFolderName}` : ""}
                        </span>
                        {note.original_slide_url && (
                          <span className="flex items-center space-x-0.5 text-rose-600 dark:text-rose-400 font-medium shrink-0">
                            <span>PDF</span>
                          </span>
                        )}
                      </div>

                      {/* Inline Move-to-Folder Picker */}
                      {isAdmin && isMovingThis && (
                        <div
                          onClick={(e) => e.stopPropagation()}
                          className="mt-2 pt-2 border-t border-slate-200 dark:border-slate-700 space-y-1"
                        >
                          <div className="text-[10px] font-semibold uppercase tracking-wider text-slate-400 dark:text-slate-500 px-1">
                            Move to folder
                          </div>
                          <button
                            type="button"
                            onClick={async () => {
                              await onMoveNote(note.id, null);
                              setMovingNoteId(null);
                            }}
                            className={`w-full flex items-center justify-between px-2 py-1 rounded text-[11px] transition ${
                              note.folder_id === null
                                ? "bg-blue-50 dark:bg-blue-950/60 text-blue-700 dark:text-blue-300 font-medium"
                                : "text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-700/60"
                            }`}
                          >
                            <span className="truncate">Unfiled (No Folder)</span>
                            {note.folder_id === null && <Check className="w-3 h-3 shrink-0" />}
                          </button>
                          {folders.map((folder) => (
                            <button
                              key={folder.id}
                              type="button"
                              onClick={async () => {
                                await onMoveNote(note.id, folder.id);
                                setMovingNoteId(null);
                              }}
                              className={`w-full flex items-center justify-between px-2 py-1 rounded text-[11px] transition ${
                                note.folder_id === folder.id
                                  ? "bg-blue-50 dark:bg-blue-950/60 text-blue-700 dark:text-blue-300 font-medium"
                                  : "text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-700/60"
                              }`}
                            >
                              <span className="truncate">{folder.name}</span>
                              {note.folder_id === folder.id && (
                                <Check className="w-3 h-3 shrink-0" />
                              )}
                            </button>
                          ))}
                        </div>
                      )}
                    </div>
                  );
                })
              )}
            </div>
          )}
        </div>
      </div>

      {/* Footer / Signed-in account */}
      <div className="p-3 border-t border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 flex items-center justify-between text-xs">
        <div className="truncate pr-2">
          <p className="font-medium text-slate-700 dark:text-slate-200 truncate">{userEmail}</p>
          <p className="text-[10px] text-slate-400 dark:text-slate-500 capitalize">
            {userRole} Account
          </p>
        </div>
        <button
          onClick={onSignOut}
          className="flex items-center space-x-1 px-2 py-1 text-xs text-slate-600 dark:text-slate-300 hover:text-rose-600 dark:hover:text-rose-400 hover:bg-rose-50 dark:hover:bg-rose-950/50 rounded-md font-medium transition shrink-0"
          title="Sign out"
        >
          <LogOut className="w-3.5 h-3.5" />
          <span>Sign Out</span>
        </button>
      </div>
    </aside>
  );
}
