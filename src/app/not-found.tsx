import { LinkButton } from "@/components/ui/Button";

export default function NotFound() {
  return (
    <div className="flex min-h-screen flex-col items-center justify-center gap-4 px-6 text-center">
      <div className="font-serif text-6xl font-bold text-brand-300">404</div>
      <h1 className="font-serif text-2xl font-bold text-brand-800">Record not found</h1>
      <p className="max-w-sm text-sm text-brand-400">
        The page or record you are looking for does not exist or may have been removed.
      </p>
      <LinkButton href="/" variant="accent">
        Back to Dashboard
      </LinkButton>
    </div>
  );
}
