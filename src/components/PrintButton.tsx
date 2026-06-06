"use client";

import { Button } from "@/components/ui/Button";

export function PrintButton() {
  return (
    <Button type="button" variant="accent" onClick={() => window.print()}>
      Print / Save PDF
    </Button>
  );
}
