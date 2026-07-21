"use client";

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
} from "react";
import { createPortal } from "react-dom";
import { Button } from "@/components/ui/Button";

type PrintPreviewContextValue = {
  openPreview: (selector?: string) => void;
  closePreview: () => void;
};

const PrintPreviewContext = createContext<PrintPreviewContextValue | null>(null);

export function usePrintPreview() {
  const ctx = useContext(PrintPreviewContext);
  if (!ctx) {
    return {
      openPreview: () => window.print(),
      closePreview: () => undefined,
    };
  }
  return ctx;
}

export function PrintPreviewProvider({ children }: { children: React.ReactNode }) {
  const [open, setOpen] = useState(false);
  const [html, setHtml] = useState("");
  const [mounted, setMounted] = useState(false);

  useEffect(() => setMounted(true), []);

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") setOpen(false);
    };
    document.documentElement.classList.add("print-preview-open");
    document.body.classList.add("print-preview-open");
    window.addEventListener("keydown", onKey);
    return () => {
      document.documentElement.classList.remove("print-preview-open");
      document.body.classList.remove("print-preview-open");
      window.removeEventListener("keydown", onKey);
    };
  }, [open]);

  const openPreview = useCallback((selector = ".print-container") => {
    const el = document.querySelector(selector);
    if (!el) {
      window.print();
      return;
    }
    setHtml(el.innerHTML);
    setOpen(true);
  }, []);

  const closePreview = useCallback(() => setOpen(false), []);

  const value = useMemo(
    () => ({ openPreview, closePreview }),
    [openPreview, closePreview],
  );

  return (
    <PrintPreviewContext.Provider value={value}>
      {children}
      {mounted &&
        open &&
        createPortal(
          <div
            className="print-preview-root fixed inset-0 z-[100] flex flex-col bg-stone-200/95"
            role="dialog"
            aria-modal="true"
            aria-label="Print preview"
          >
            <div className="no-print flex shrink-0 items-center justify-between gap-3 border-b border-brand-200 bg-white px-4 py-3 shadow-sm">
              <div>
                <p className="text-xs font-semibold uppercase tracking-wide text-accent-600">
                  Print preview
                </p>
                <p className="text-sm text-brand-500">
                  Review the document, then print or save as PDF.
                </p>
              </div>
              <div className="flex flex-wrap gap-2">
                <Button type="button" variant="outline" onClick={closePreview}>
                  Close
                </Button>
                <Button type="button" variant="accent" onClick={() => window.print()}>
                  Print / Save PDF
                </Button>
              </div>
            </div>
            <div className="print-preview-scroll min-h-0 flex-1 overflow-auto p-4">
              <div
                className="print-preview-sheet mx-auto max-w-[1200px] bg-white p-6 shadow-card"
                dangerouslySetInnerHTML={{ __html: html }}
              />
            </div>
          </div>,
          document.body,
        )}
    </PrintPreviewContext.Provider>
  );
}
