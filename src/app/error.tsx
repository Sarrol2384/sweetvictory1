"use client";

import { useEffect } from "react";
import { LinkButton } from "@/components/ui/Button";

export default function Error({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  useEffect(() => {
    console.error(error);
  }, [error]);

  return (
    <div className="flex min-h-[60vh] flex-col items-center justify-center gap-4 px-6 text-center">
      <h1 className="font-serif text-2xl font-bold text-brand-800">Something went wrong</h1>
      <p className="max-w-md text-sm text-brand-500">
        {error.message || "An unexpected error occurred while loading this page."}
      </p>
      <div className="flex gap-3">
        <button
          type="button"
          onClick={() => reset()}
          className="rounded-lg bg-accent-500 px-4 py-2 text-sm font-semibold text-white hover:bg-accent-600"
        >
          Try again
        </button>
        <LinkButton href="/" variant="outline">
          Dashboard
        </LinkButton>
      </div>
    </div>
  );
}
