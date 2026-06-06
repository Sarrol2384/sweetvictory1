"use client";

import { useRouter } from "next/navigation";
import { createClient } from "@/lib/supabase/client";

export function SignOutButton() {
  const router = useRouter();

  return (
    <button
      type="button"
      onClick={async () => {
        const supabase = createClient();
        await supabase.auth.signOut();
        router.push("/login");
        router.refresh();
      }}
      className="mt-3 w-full rounded-lg border border-stone-600 px-3 py-2 text-left text-xs font-medium text-stone-300 hover:bg-stone-800 hover:text-white"
    >
      Sign out
    </button>
  );
}
