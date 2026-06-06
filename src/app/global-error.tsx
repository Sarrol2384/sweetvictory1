"use client";

export default function GlobalError({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  return (
    <html lang="en">
      <body style={{ fontFamily: "Georgia, serif", padding: "2rem", textAlign: "center" }}>
        <h1 style={{ color: "#800020" }}>Sweet Victory — Application Error</h1>
        <p style={{ color: "#414f80", marginTop: "1rem" }}>
          {error.message || "The application encountered an error."}
        </p>
        <button
          type="button"
          onClick={() => reset()}
          style={{
            marginTop: "1.5rem",
            padding: "0.5rem 1rem",
            background: "#800020",
            color: "#fff",
            border: "none",
            borderRadius: "8px",
            cursor: "pointer",
          }}
        >
          Try again
        </button>
      </body>
    </html>
  );
}
