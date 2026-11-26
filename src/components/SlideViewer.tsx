"use client";

import React, { useState } from "react";
import { ExternalLink, Download, FileText, Maximize2, Minimize2 } from "lucide-react";

interface SlideViewerProps {
  slideUrl: string | null;
  fileName: string | null;
  fileSize?: number | null;
}

export function SlideViewer({ slideUrl, fileName, fileSize }: SlideViewerProps) {
  const [isFullscreen, setIsFullscreen] = useState(false);

  if (!slideUrl) {
    return (
      <div className="h-full flex flex-col items-center justify-center p-8 text-center bg-slate-50 border-r border-slate-200">
        <div className="w-16 h-16 rounded-full bg-blue-50 flex items-center justify-center text-blue-500 mb-4 shadow-sm">
          <FileText className="w-8 h-8" />
        </div>
        <h3 className="text-base font-semibold text-slate-800 mb-1">No Lecture Slide Attached</h3>
        <p className="text-sm text-slate-500 max-w-xs">
          Upload a lecture slide PDF to this note to view it side-by-side with your extracted notes.
        </p>
      </div>
    );
  }

  return (
    <div
      className={`h-full flex flex-col bg-slate-100 border-r border-slate-200 ${
        isFullscreen ? "fixed inset-0 z-50 bg-white" : ""
      }`}
    >
      {/* Slide Topbar */}
      <div className="h-12 border-b border-slate-200 bg-white px-4 flex items-center justify-between shrink-0">
        <div className="flex items-center space-x-2 overflow-hidden">
          <FileText className="w-4 h-4 text-rose-500 shrink-0" />
          <span className="text-xs font-medium text-slate-700 truncate max-w-[200px]" title={fileName || "Lecture Slide"}>
            {fileName || "Lecture Slide.pdf"}
          </span>
          <span className="text-[11px] px-1.5 py-0.5 rounded bg-slate-100 text-slate-500 font-mono">
            Original Slide
          </span>
        </div>

        <div className="flex items-center space-x-1.5">
          <a
            href={slideUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="p-1.5 text-slate-500 hover:text-slate-800 hover:bg-slate-100 rounded-md transition"
            title="Open in new tab"
          >
            <ExternalLink className="w-4 h-4" />
          </a>

          <a
            href={slideUrl}
            download={fileName || "lecture-slide.pdf"}
            className="p-1.5 text-slate-500 hover:text-slate-800 hover:bg-slate-100 rounded-md transition"
            title="Download original PDF"
          >
            <Download className="w-4 h-4" />
          </a>

          <button
            onClick={() => setIsFullscreen(!isFullscreen)}
            className="p-1.5 text-slate-500 hover:text-slate-800 hover:bg-slate-100 rounded-md transition"
            title={isFullscreen ? "Exit Fullscreen" : "Fullscreen Slide"}
          >
            {isFullscreen ? <Minimize2 className="w-4 h-4" /> : <Maximize2 className="w-4 h-4" />}
          </button>
        </div>
      </div>

      {/* Embedded PDF Viewer */}
      <div className="flex-1 w-full h-full bg-slate-200 relative">
        <iframe
          src={`${slideUrl}#view=FitH`}
          className="w-full h-full border-0"
          title="Lecture Slide Viewer"
        />
      </div>

      {/* Subtle Hint footer */}
      <div className="px-3 py-1.5 bg-amber-50 border-t border-amber-200/60 text-[11px] text-amber-800 flex items-center justify-between shrink-0">
        <span>💡 Cross-check handwritten notes or diagrams here with the editor on the right</span>
      </div>
    </div>
  );
}
