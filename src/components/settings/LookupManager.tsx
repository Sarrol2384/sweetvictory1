"use client";

import { useState, useTransition } from "react";
import { createLookup, updateLookup, deleteLookup, type LookupKind } from "@/app/settings/actions";
import { Card, CardHeader } from "@/components/ui/Card";
import { Button } from "@/components/ui/Button";
import { Input } from "@/components/ui/Field";

type Row = { id: number; name: string };

export function LookupManager({
  kind,
  title,
  subtitle,
  rows,
}: {
  kind: LookupKind;
  title: string;
  subtitle: string;
  rows: Row[];
}) {
  const [isPending, startTransition] = useTransition();
  const [newName, setNewName] = useState("");
  const [editingId, setEditingId] = useState<number | null>(null);
  const [editName, setEditName] = useState("");
  const [error, setError] = useState<string | null>(null);

  const handleAdd = () => {
    setError(null);
    startTransition(async () => {
      const r = await createLookup(kind, newName);
      if (!r.ok) setError(r.error ?? "Failed");
      else setNewName("");
    });
  };

  const handleSave = (id: number) => {
    setError(null);
    startTransition(async () => {
      const r = await updateLookup(kind, id, editName);
      if (!r.ok) setError(r.error ?? "Failed");
      else setEditingId(null);
    });
  };

  const handleDelete = (id: number) => {
    if (!confirm("Delete this entry?")) return;
    setError(null);
    startTransition(async () => {
      const r = await deleteLookup(kind, id);
      if (!r.ok) setError(r.error ?? "Failed");
    });
  };

  return (
    <Card className="flex min-h-0 flex-1 flex-col overflow-hidden">
      <div className="shrink-0">
        <CardHeader title={title} subtitle={subtitle} />
      </div>
      <div className="shrink-0 space-y-3 border-b border-brand-100 p-5">
        <div className="flex gap-2">
          <Input
            placeholder="New name..."
            value={newName}
            onChange={(e) => setNewName(e.target.value)}
            onKeyDown={(e) => e.key === "Enter" && handleAdd()}
          />
          <Button type="button" variant="accent" onClick={handleAdd} disabled={isPending}>
            Add
          </Button>
        </div>
        {error && <p className="text-sm font-medium text-accent-600">{error}</p>}
      </div>
      <ul className="min-h-0 flex-1 divide-y divide-brand-100 overflow-y-auto">
        {rows.length === 0 && (
          <li className="px-4 py-6 text-center text-sm text-brand-400">No entries yet.</li>
        )}
        {rows.map((row) => (
          <li key={row.id} className="flex items-center gap-2 px-4 py-3">
            {editingId === row.id ? (
              <>
                <Input
                  value={editName}
                  onChange={(e) => setEditName(e.target.value)}
                  className="flex-1"
                />
                <Button
                  type="button"
                  variant="primary"
                  onClick={() => handleSave(row.id)}
                  disabled={isPending}
                >
                  Save
                </Button>
                <Button type="button" variant="ghost" onClick={() => setEditingId(null)}>
                  Cancel
                </Button>
              </>
            ) : (
              <>
                <span className="flex-1 font-medium text-brand-800">{row.name}</span>
                <Button
                  type="button"
                  variant="ghost"
                  onClick={() => {
                    setEditingId(row.id);
                    setEditName(row.name);
                  }}
                >
                  Edit
                </Button>
                <Button
                  type="button"
                  variant="ghost"
                  className="text-accent-600"
                  onClick={() => handleDelete(row.id)}
                  disabled={isPending}
                >
                  Delete
                </Button>
              </>
            )}
          </li>
        ))}
      </ul>
    </Card>
  );
}
