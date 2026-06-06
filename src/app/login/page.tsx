import Image from "next/image";
import { Suspense } from "react";
import { LoginForm } from "@/components/LoginForm";

export default function LoginPage() {
  return (
    <div className="flex min-h-screen flex-col items-center justify-center bg-gradient-to-b from-stone-50 to-brand-50 px-6 py-12">
      <div className="mb-8 w-full max-w-xs">
        <Image
          src="/logo.png"
          alt="Sweet Victory Funeral Services"
          width={280}
          height={120}
          className="h-auto w-full object-contain"
          priority
        />
      </div>
      <div className="w-full max-w-sm rounded-2xl border border-brand-100 bg-white p-8 shadow-card">
        <h1 className="font-serif text-xl font-bold text-brand-800">Staff sign in</h1>
        <p className="mt-1 mb-6 text-sm text-brand-400">Mortuary register — authorised users only</p>
        <Suspense fallback={<p className="text-sm text-brand-400">Loading...</p>}>
          <LoginForm />
        </Suspense>
      </div>
    </div>
  );
}
