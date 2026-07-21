import { forwardRef } from "react";
import { cn } from "@/lib/utils";

export function FieldLabel({
  htmlFor,
  children,
}: {
  htmlFor?: string;
  children: React.ReactNode;
}) {
  return (
    <label htmlFor={htmlFor} className="mb-1 block text-sm font-medium text-brand-700">
      {children}
    </label>
  );
}

const inputBase =
  "w-full rounded-lg border border-brand-200 bg-white px-3 py-2 text-sm text-brand-800 shadow-sm outline-none transition focus:border-brand-500 focus:ring-2 focus:ring-brand-200 disabled:bg-brand-50";

export const Input = forwardRef<HTMLInputElement, React.InputHTMLAttributes<HTMLInputElement>>(
  function Input({ className, ...props }, ref) {
    return <input ref={ref} className={cn(inputBase, className)} {...props} />;
  },
);

export const Textarea = forwardRef<
  HTMLTextAreaElement,
  React.TextareaHTMLAttributes<HTMLTextAreaElement>
>(function Textarea({ className, ...props }, ref) {
  return <textarea ref={ref} className={cn(inputBase, "min-h-[80px]", className)} {...props} />;
});

export const Select = forwardRef<
  HTMLSelectElement,
  React.SelectHTMLAttributes<HTMLSelectElement>
>(function Select({ className, children, ...props }, ref) {
  return (
    <select ref={ref} className={cn(inputBase, "appearance-none bg-white", className)} {...props}>
      {children}
    </select>
  );
});

export function FormRow({
  label,
  htmlFor,
  error,
  className,
  required,
  children,
}: {
  label: string;
  htmlFor?: string;
  error?: string;
  className?: string;
  required?: boolean;
  children: React.ReactNode;
}) {
  return (
    <div className={className}>
      <FieldLabel htmlFor={htmlFor}>
        {label}
        {required ? <span className="text-accent-600"> *</span> : null}
      </FieldLabel>
      {children}
      {error && <p className="mt-1 text-xs font-medium text-accent-600">{error}</p>}
    </div>
  );
}

export function FieldGroup({
  title,
  children,
}: {
  title: string;
  children: React.ReactNode;
}) {
  // Use a section + heading instead of fieldset/legend — browsers often draw
  // the fieldset border through the middle of the legend text.
  return (
    <section className="rounded-xl border border-brand-100 bg-white p-5 shadow-card">
      <h3 className="mb-4 font-serif text-base font-semibold text-accent-600">
        {title}
      </h3>
      <div className="grid grid-cols-1 gap-4 md:grid-cols-2">{children}</div>
    </section>
  );
}
