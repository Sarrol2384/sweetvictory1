"use client";

import { useTransition } from "react";
import { finalizeTransfer, bookOutExternalTransfer } from "@/app/ops/actions";
import { Button } from "@/components/ui/Button";

export function TransferActions({
  transferId,
  status,
  transferType,
}: {
  transferId: number;
  status: string;
  transferType: string;
}) {
  const [isPending, startTransition] = useTransition();

  if (status === "BOOKED_OUT") return null;

  return (
    <div className="flex gap-2">
      {transferType === "INTERNAL" && status === "STARTED" && (
        <Button
          type="button"
          variant="primary"
          disabled={isPending}
          onClick={() =>
            startTransition(async () => {
              await finalizeTransfer(transferId);
            })
          }
        >
          Finalize Internal T/Over
        </Button>
      )}
      {transferType === "EXTERNAL" && status === "STARTED" && (
        <Button
          type="button"
          variant="accent"
          disabled={isPending}
          onClick={() =>
            startTransition(async () => {
              await bookOutExternalTransfer(transferId);
            })
          }
        >
          Book Out External T/Over
        </Button>
      )}
    </div>
  );
}
