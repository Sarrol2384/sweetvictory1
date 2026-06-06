"use client";

import { useTransition } from "react";
import { togglePaid } from "@/app/ops/actions";

export function PaidToggle({
  deceasedId,
  paid,
}: {
  deceasedId: number;
  paid: boolean;
}) {
  const [isPending, startTransition] = useTransition();

  return (
    <button
      type="button"
      disabled={isPending}
      onClick={() =>
        startTransition(async () => {
          await togglePaid(deceasedId, !paid);
        })
      }
      className={
        paid
          ? "rounded-full bg-emerald-100 px-2.5 py-0.5 text-xs font-semibold text-emerald-700 hover:bg-emerald-200"
          : "rounded-full bg-stone-100 px-2.5 py-0.5 text-xs font-semibold text-stone-600 hover:bg-stone-200"
      }
    >
      {paid ? "Paid" : "Unpaid"}
    </button>
  );
}
