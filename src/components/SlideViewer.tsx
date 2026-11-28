"use client";

import React, { useState } from "react";
import { ExternalLink, Download, FileText, Maximize2, Minimize2 } from "lucide-react";

interface SlideViewerProps {
  slideUrl: string | null;
  fileName: string | null;
}

export function SlideViewer({ slideUrl, fileName }: SlideViewerProps) {
  const [isFullscreen, setIsFullscreen] = useState(false);

  if (!slideUrl) {
    return (
      <div className="h-full flex flex-col items-center justify-center p-8 text-center bg-slate-50 dark:bg-slate-950 border-r border-slate-200 dark:border-slate-800">
        <div className="w-16 h-16 rounded-full bg-blue-50 dark:bg-blue-950/60 flex items-center justify-center text-blue-500 dark:text-blue-400 mb-4 shadow-sm">
          <FileText className="w-8 h-8" />
        </div>
        <h3 className="text-base font-semibold text-slate-800 dark:text-slate-100 mb-1">
          No Lecture Slide Attached
        </h3>
        <p className="text-sm text-slate-500 dark:text-slate-400 max-w-xs">
          Upload a lecture slide PDF to this note to view it side-by-side with your extracted notes.
        </p>
      </div>
    );
  }

  return (
    <div
      className={`h-full flex flex-col bg-slate-100 dark:bg-slate-950 border-r border-slate-200 dark:border-slate-800 ${
        isFullscreen ? "fixed inset-0 z-50 bg-white dark:bg-slate-950" : ""
      }`}
    >
      {/* Slide Topbar */}
      <div className="h-12 border-b border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 px-4 flex items-center justify-between shrink-0">
        <div className="flex items-center space-x-2 overflow-hidden">
          <FileText className="w-4 h-4 text-rose-500 dark:text-rose-400 shrink-0" />
          <span
            className="text-xs font-medium text-slate-700 dark:text-slate-200 truncate max-w-[200px]"
            title={fileName || "Lecture Slide"}
          >
            {fileName || "Lecture Slide.pdf"}
          </span>
          <span className="text-[11px] px-1.5 py-0.5 rounded bg-slate-100 dark:bg-slate-800 text-slate-500 dark:text-slate-400 font-mono">
            Original Slide
          </span>
        </div>

        <div className="flex items-center space-x-1.5">
          <a
            href={slideUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="p-1.5 text-slate-500 dark:text-slate-400 hover:text-slate-800 dark:hover:text-slate-100 hover:bg-slate-100 dark:hover:bg-slate-800 rounded-md transition"
            title="Open in new tab"
          >
            <ExternalLink className="w-4 h-4" />
          </a>

          <a
            href={slideUrl}
            download={fileName || "lecture-slide.pdf"}
            className="p-1.5 text-slate-500 dark:text-slate-400 hover:text-slate-800 dark:hover:text-slate-100 hover:bg-slate-100 dark:hover:bg-slate-800 rounded-md transition"
            title="Download original PDF"
          >
            <Download className="w-4 h-4" />
          </a>

          <button
            onClick={() => setIsFullscreen(!isFullscreen)}
            className="p-1.5 text-slate-500 dark:text-slate-400 hover:text-slate-800 dark:hover:text-slate-100 hover:bg-slate-100 dark:hover:bg-slate-800 rounded-md transition"
            title={isFullscreen ? "Exit Fullscreen" : "Fullscreen Slide"}
          >
            {isFullscreen ? <Minimize2 className="w-4 h-4" /> : <Maximize2 className="w-4 h-4" />}
          </button>
        </div>
      </div>

      {/* Embedded PDF Viewer */}
      <div className="flex-1 w-full h-full bg-slate-200 dark:bg-slate-900 relative">
        <iframe
          src={`${slideUrl}#view=FitH`}
          className="w-full h-full border-0"
          title="Lecture Slide Viewer"
        />
      </div>
    </div>
  );
}
