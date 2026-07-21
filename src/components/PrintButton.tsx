"use client";

import { Button } from "@/components/ui/Button";
import { usePrintPreview } from "@/components/PrintPreview";

export function PrintButton({
  label = "Print preview",
  variant = "accent",
  className,
  selector = ".print-container",
}: {
  label?: string;
  variant?: "primary" | "accent" | "ghost" | "outline";
  className?: string;
  /** CSS selector for the printable region (default: .print-container) */
  selector?: string;
}) {
  const { openPreview } = usePrintPreview();

  return (
    <Button
      type="button"
      variant={variant}
      className={className}
      onClick={() => openPreview(selector)}
    >
      {label}
    </Button>
  );
}
