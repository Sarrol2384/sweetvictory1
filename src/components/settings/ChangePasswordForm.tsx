"use client";

import { useState, useTransition } from "react";
import { changeOwnPassword } from "@/app/settings/users-actions";
import { Card, CardHeader } from "@/components/ui/Card";
import { Button } from "@/components/ui/Button";
import { Input } from "@/components/ui/Field";
import { cn } from "@/lib/utils";

export function ChangePasswordForm({ email }: { email: string }) {
  const [isPending, startTransition] = useTransition();
  const [error, setError] = useState<string | null>(null);
  const [msg, setMsg] = useState<string | null>(null);
  const [password, setPassword] = useState("");
  const [confirm, setConfirm] = useState("");

  return (
    <Card className="overflow-hidden">
      <CardHeader title="Change my password" subtitle={`Signed in as ${email}`} />
      <div className="space-y-3 p-5">
        {(error || msg) && (
          <p className={cn("text-sm font-medium", error ? "text-accent-600" : "text-emerald-700")}>
            {error ?? msg}
          </p>
        )}
        <Input
          type="password"
          placeholder="New password (min 8)"
          value={password}
          onChange={(e) => setPassword(e.target.value)}
          autoComplete="new-password"
        />
        <Input
          type="password"
          placeholder="Confirm password"
          value={confirm}
          onChange={(e) => setConfirm(e.target.value)}
          autoComplete="new-password"
        />
        <Button
          type="button"
          variant="accent"
          disabled={isPending}
          onClick={() => {
            setError(null);
            setMsg(null);
            if (password !== confirm) {
              setError("Passwords do not match");
              return;
            }
            startTransition(async () => {
              const r = await changeOwnPassword({ password });
              if (!r.ok) setError(r.error ?? "Failed");
              else {
                setMsg("Your password was updated");
                setPassword("");
                setConfirm("");
              }
            });
          }}
        >
          Update password
        </Button>
      </div>
    </Card>
  );
}
