"use client";

import React, { useState } from "react";
import { Folder, Note, UserRole } from "@/types/database";
import {
  Folder as FolderIcon,
  Plus,
  Trash2,
  FileText,
  UploadCloud,
  Search,
  BookOpen,
  ChevronRight,
  ShieldCheck,
  User,
  Sparkles,
  Loader2,
  PanelLeftClose,
  ChevronDown,
} from "lucide-react";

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
  userRole: UserRole;
  userEmail: string;
  onOpenAuth: () => void;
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
  userRole,
  userEmail,
  onOpenAuth,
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
  const fileInputRef = React.useRef<HTMLInputElement>(null);

  const isAdmin = userRole === "admin";

  // Filter notes by search query and selected folder
  const filteredNotes = notes.filter((n) => {
    const matchesSearch =
      n.title.toLowerCase().includes(searchQuery.toLowerCase()) ||
      n.content.toLowerCase().includes(searchQuery.toLowerCase());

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

  return (
    <aside
      style={{ width: `${width}px` }}
      className="h-full border-r border-slate-200 bg-slate-50 flex flex-col shrink-0 select-none relative overflow-hidden"
    >
      {/* Brand Header */}
      <div className="h-14 border-b border-slate-200 px-3 flex items-center justify-between bg-white shrink-0">
        <div className="flex items-center space-x-2 truncate">
          <div className="w-8 h-8 rounded-lg bg-blue-600 flex items-center justify-center text-white shadow-xs shrink-0">
            <BookOpen className="w-4 h-4" />
          </div>
          <div className="truncate">
            <h2 className="text-sm font-bold text-slate-900 leading-tight truncate">ExamVault</h2>
            <p className="text-[10px] text-slate-400 truncate">Hindi-English Study</p>
          </div>
        </div>

        <div className="flex items-center space-x-1 shrink-0">
          {/* User Role Badge */}
          <div
            onClick={onOpenAuth}
            className="cursor-pointer flex items-center space-x-1 px-1.5 py-0.5 rounded-md text-xs font-medium transition hover:bg-slate-100"
            title={`Click to switch user (${userEmail || "Guest"})`}
          >
            {isAdmin ? (
              <span className="flex items-center space-x-1 text-blue-700 bg-blue-100 px-1.5 py-0.5 rounded-full text-[10px] font-semibold">
                <ShieldCheck className="w-3 h-3" />
                <span>Admin</span>
              </span>
            ) : (
              <span className="flex items-center space-x-1 text-emerald-700 bg-emerald-100 px-1.5 py-0.5 rounded-full text-[10px] font-semibold">
                <User className="w-3 h-3" />
                <span>Viewer</span>
              </span>
            )}
          </div>

          {/* Close Sidebar Toggle */}
          {onToggleCollapse && (
            <button
              onClick={onToggleCollapse}
              className="p-1 text-slate-400 hover:text-slate-700 hover:bg-slate-100 rounded-md transition"
              title="Collapse Sidebar"
            >
              <PanelLeftClose className="w-4 h-4" />
            </button>
          )}
        </div>
      </div>

      {/* Search Bar */}
      <div className="p-3 border-b border-slate-200/80 bg-white">
        <div className="relative">
          <Search className="w-4 h-4 text-slate-400 absolute left-3 top-2.5" />
          <input
            type="text"
            placeholder="Search notes or formulas..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="w-full text-xs pl-9 pr-3 py-2 bg-slate-100 rounded-lg border-0 text-slate-800 placeholder-slate-400 focus:outline-hidden focus:ring-2 focus:ring-blue-500/20 focus:bg-white transition"
          />
        </div>
      </div>

      {/* Main Sidebar scroll area */}
      <div className="flex-1 overflow-y-auto p-3 space-y-4">
        {/* Folders Section */}
        <div>
          <div className="flex items-center justify-between px-1 mb-1.5 text-xs font-semibold text-slate-500">
            <button
              onClick={() => setIsFoldersOpen(!isFoldersOpen)}
              className="flex items-center space-x-1 hover:text-slate-800 transition py-0.5"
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
                className="p-1 hover:text-blue-600 hover:bg-slate-200/60 rounded transition"
                title="Create Folder"
              >
                <Plus className="w-3.5 h-3.5" />
              </button>
            )}
          </div>

          {/* Collapsible Folders Container */}
          {isFoldersOpen && (
            <>
              {/* New folder form */}
              {isCreatingFolder && (
                <form onSubmit={handleCreateFolderSubmit} className="mb-2 px-1">
                  <input
                    type="text"
                    placeholder="Folder name (e.g. Physics)"
                    value={newFolderName}
                    onChange={(e) => setNewFolderName(e.target.value)}
                    autoFocus
                    onBlur={() => !newFolderName && setIsCreatingFolder(false)}
                    className="w-full text-xs px-2.5 py-1.5 bg-white border border-blue-400 rounded-md focus:outline-hidden"
                  />
                </form>
              )}

              {/* Folder items */}
              <div className="space-y-0.5">
                <button
                  onClick={() => onSelectFolder(null)}
                  className={`w-full flex items-center justify-between px-2.5 py-1.5 rounded-lg text-xs font-medium transition ${
                    selectedFolderId === null
                      ? "bg-blue-50 text-blue-700 font-semibold"
                      : "text-slate-600 hover:bg-slate-200/50"
                  }`}
                >
                  <div className="flex items-center space-x-2">
                    <FolderIcon className="w-3.5 h-3.5 text-slate-400" />
                    <span>All Notes</span>
                  </div>
                  <span className="text-[11px] text-slate-400">{notes.length}</span>
                </button>

                {folders.map((folder) => {
                  const count = notes.filter((n) => n.folder_id === folder.id).length;
                  const isSelected = selectedFolderId === folder.id;

                  return (
                    <div
                      key={folder.id}
                      className={`group flex items-center justify-between px-2.5 py-1.5 rounded-lg text-xs font-medium transition ${
                        isSelected
                          ? "bg-blue-50 text-blue-700 font-semibold"
                          : "text-slate-600 hover:bg-slate-200/50"
                      }`}
                    >
                      <button
                        onClick={() => onSelectFolder(folder.id)}
                        className="flex items-center space-x-2 flex-1 text-left truncate"
                      >
                        <FolderIcon
                          className={`w-3.5 h-3.5 ${
                            isSelected ? "text-blue-600" : "text-slate-400"
                          }`}
                        />
                        <span className="truncate">{folder.name}</span>
                      </button>

                      <div className="flex items-center space-x-1">
                        <span className="text-[11px] text-slate-400 group-hover:hidden">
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
                            className="hidden group-hover:block p-1 text-slate-400 hover:text-rose-600 transition"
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
          <div className="p-3 bg-blue-50 border border-blue-200 rounded-lg text-xs">
            <div className="flex items-center justify-between text-blue-700 font-medium mb-1.5">
              <span className="flex items-center space-x-1.5">
                <Loader2 className="w-3.5 h-3.5 animate-spin" />
                <span>Uploading Slide...</span>
              </span>
              <span>{uploadProgress}%</span>
            </div>
            <div className="w-full bg-blue-200 rounded-full h-1.5 overflow-hidden">
              <div
                className="bg-blue-600 h-1.5 transition-all duration-200"
                style={{ width: `${uploadProgress}%` }}
              />
            </div>
          </div>
        )}

        {/* Notes in folder Section */}
        <div>
          <div className="flex items-center justify-between px-1 mb-1.5 text-xs font-semibold text-slate-500">
            <button
              onClick={() => setIsNotesOpen(!isNotesOpen)}
              className="flex items-center space-x-1 hover:text-slate-800 transition py-0.5"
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
                {/* Upload Slide Button */}
                <button
                  onClick={() => fileInputRef.current?.click()}
                  className="p-1 text-blue-600 hover:bg-blue-50 rounded transition flex items-center space-x-1"
                  title="Upload Lecture Slide (PDF)"
                >
                  <UploadCloud className="w-3.5 h-3.5" />
                  <span className="text-[11px] font-medium">+ Slide</span>
                </button>
                {/* Blank Note Button */}
                <button
                  onClick={() => onCreateBlankNote(selectedFolderId)}
                  className="p-1 hover:text-slate-900 hover:bg-slate-200/60 rounded transition"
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
                <div className="py-6 text-center text-xs text-slate-400">
                  No notes found.
                  {isAdmin && (
                    <p className="mt-1 text-[11px] text-blue-600 font-medium">
                      Upload a lecture slide to start!
                    </p>
                  )}
                </div>
              ) : (
                filteredNotes.map((note) => {
                  const isSelected = selectedNoteId === note.id;

                  return (
                    <div
                      key={note.id}
                      onClick={() => onSelectNote(note.id)}
                      className={`group cursor-pointer p-2.5 rounded-lg border text-xs transition ${
                        isSelected
                          ? "bg-white border-blue-500 shadow-xs"
                          : "bg-white/80 border-slate-200/80 hover:bg-white hover:border-slate-300"
                      }`}
                    >
                      <div className="flex items-start justify-between">
                        <div className="flex items-center space-x-1.5 overflow-hidden">
                          <FileText
                            className={`w-3.5 h-3.5 shrink-0 ${
                              note.original_slide_url ? "text-rose-500" : "text-blue-500"
                            }`}
                          />
                          <span
                            className={`font-semibold truncate ${
                              isSelected ? "text-blue-700" : "text-slate-800"
                            }`}
                          >
                            {note.title}
                          </span>
                        </div>

                        {isAdmin && (
                          <button
                            onClick={(e) => {
                              e.stopPropagation();
                              if (confirm(`Delete note "${note.title}"?`)) {
                                onDeleteNote(note.id);
                              }
                            }}
                            className="opacity-0 group-hover:opacity-100 p-1 text-slate-400 hover:text-rose-600 transition"
                            title="Delete note"
                          >
                            <Trash2 className="w-3 h-3" />
                          </button>
                        )}
                      </div>

                      {/* Metadata line */}
                      <div className="mt-1.5 flex items-center justify-between text-[10px] text-slate-400">
                        <span>{new Date(note.updated_at).toLocaleDateString()}</span>
                        {note.original_slide_url && (
                          <span className="flex items-center space-x-0.5 text-rose-600 font-medium">
                            <span>PDF</span>
                          </span>
                        )}
                      </div>
                    </div>
                  );
                })
              )}
            </div>
          )}
        </div>
      </div>

      {/* Footer / Account switcher */}
      <div className="p-3 border-t border-slate-200 bg-white flex items-center justify-between text-xs">
        <div className="truncate pr-2">
          <p className="font-medium text-slate-700 truncate">{userEmail || "Study User"}</p>
          <p className="text-[10px] text-slate-400 capitalize">{userRole} Account</p>
        </div>
        <button
          onClick={onOpenAuth}
          className="text-xs text-blue-600 hover:underline font-medium"
        >
          Account
        </button>
      </div>
    </aside>
  );
}
