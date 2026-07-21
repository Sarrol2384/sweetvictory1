"use client";

import { useMemo, useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import {
  createPremie,
  createPremieCategory,
  deletePremie,
  deletePremieCategory,
  updatePremie,
  updatePremieCategory,
} from "@/app/settings/premiums-actions";
import { Card, CardHeader } from "@/components/ui/Card";
import { Button } from "@/components/ui/Button";
import { Input, Select } from "@/components/ui/Field";
import { formatMoney } from "@/lib/schema";
import { cn } from "@/lib/utils";

type CategoryRow = {
  id: number;
  accessId: number;
  catCode: string | null;
  name: string | null;
  ageGroup: string | null;
  label: string;
};

type PremieRow = {
  id: number;
  accessId: number;
  memberCategory: string | null;
  categoryLabel: string;
  premieCode: string | null;
  description: string | null;
  coverAmt: number | null;
  premieAmt: number | null;
  riskPremie: number | null;
  ageStart: number | null;
  ageEnd: number | null;
  funeralCover: boolean | null;
};

export function PremiumsAdmin({
  categories,
  premies,
  selectedCategory,
}: {
  categories: CategoryRow[];
  premies: PremieRow[];
  selectedCategory: string | null;
}) {
  const router = useRouter();
  const [isPending, startTransition] = useTransition();
  const [error, setError] = useState<string | null>(null);
  const [msg, setMsg] = useState<string | null>(null);

  const [catForm, setCatForm] = useState({ catCode: "", name: "", ageGroup: "" });
  const [editingCatId, setEditingCatId] = useState<number | null>(null);
  const [editCat, setEditCat] = useState({ catCode: "", name: "", ageGroup: "" });

  const [premForm, setPremForm] = useState({
    memberCategory: selectedCategory ?? "",
    premieCode: "",
    description: "",
    coverAmt: "",
    premieAmt: "",
    riskPremie: "",
    ageStart: "",
    ageEnd: "",
    funeralCover: false,
  });
  const [editingPremId, setEditingPremId] = useState<number | null>(null);
  const [editPrem, setEditPrem] = useState(premForm);

  const categoryOptions = useMemo(
    () =>
      categories.map((c) => ({
        value: String(c.accessId),
        label: c.label + (c.ageGroup ? ` (${c.ageGroup})` : ""),
      })),
    [categories],
  );

  const setCategoryFilter = (value: string) => {
    router.push(value ? `/settings/premiums?category=${encodeURIComponent(value)}` : "/settings/premiums");
  };

  const run = (
    fn: () => Promise<{ ok: boolean; error?: string }>,
    success: string,
    onOk?: () => void,
  ) => {
    setError(null);
    setMsg(null);
    startTransition(async () => {
      const r = await fn();
      if (!r.ok) setError(r.error ?? "Failed");
      else {
        setMsg(success);
        onOk?.();
        router.refresh();
      }
    });
  };

  return (
    <div className="space-y-6">
      {(error || msg) && (
        <p className={cn("text-sm font-medium", error ? "text-accent-600" : "text-emerald-700")}>
          {error ?? msg}
        </p>
      )}

      <Card className="overflow-hidden">
        <CardHeader
          title="Categories"
          subtitle="Age-band categories used when a member joins (locked thereafter)"
        />
        <div className="space-y-4 p-5">
          <div className="grid grid-cols-1 gap-3 md:grid-cols-4">
            <Input
              placeholder="Code (e.g. SCATA)"
              value={catForm.catCode}
              onChange={(e) => setCatForm((f) => ({ ...f, catCode: e.target.value }))}
            />
            <Input
              placeholder="Category name"
              value={catForm.name}
              onChange={(e) => setCatForm((f) => ({ ...f, name: e.target.value }))}
            />
            <Input
              placeholder="Age group (e.g. 18 - 64)"
              value={catForm.ageGroup}
              onChange={(e) => setCatForm((f) => ({ ...f, ageGroup: e.target.value }))}
            />
            <Button
              type="button"
              variant="accent"
              disabled={isPending}
              onClick={() =>
                run(() => createPremieCategory(catForm), "Category added", () =>
                  setCatForm({ catCode: "", name: "", ageGroup: "" }),
                )
              }
            >
              Add category
            </Button>
          </div>

          <div className="overflow-x-auto rounded-lg border border-brand-100">
            <table className="min-w-full text-left text-sm">
              <thead className="border-b border-brand-100 bg-stone-50 text-xs uppercase text-brand-500">
                <tr>
                  <th className="px-3 py-2">ID</th>
                  <th className="px-3 py-2">Code</th>
                  <th className="px-3 py-2">Name</th>
                  <th className="px-3 py-2">Age group</th>
                  <th className="px-3 py-2 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-brand-100">
                {categories.map((c) => (
                  <tr key={c.id}>
                    {editingCatId === c.id ? (
                      <>
                        <td className="px-3 py-2 font-mono text-xs">{c.accessId}</td>
                        <td className="px-3 py-2">
                          <Input
                            value={editCat.catCode}
                            onChange={(e) => setEditCat((f) => ({ ...f, catCode: e.target.value }))}
                          />
                        </td>
                        <td className="px-3 py-2">
                          <Input
                            value={editCat.name}
                            onChange={(e) => setEditCat((f) => ({ ...f, name: e.target.value }))}
                          />
                        </td>
                        <td className="px-3 py-2">
                          <Input
                            value={editCat.ageGroup}
                            onChange={(e) => setEditCat((f) => ({ ...f, ageGroup: e.target.value }))}
                          />
                        </td>
                        <td className="px-3 py-2 text-right">
                          <Button
                            type="button"
                            variant="primary"
                            disabled={isPending}
                            onClick={() =>
                              run(async () => {
                                const r = await updatePremieCategory(c.id, editCat);
                                if (r.ok) setEditingCatId(null);
                                return r;
                              }, "Category saved")
                            }
                          >
                            Save
                          </Button>
                          <Button type="button" variant="ghost" onClick={() => setEditingCatId(null)}>
                            Cancel
                          </Button>
                        </td>
                      </>
                    ) : (
                      <>
                        <td className="px-3 py-2 font-mono text-xs text-brand-500">{c.accessId}</td>
                        <td className="px-3 py-2 font-mono text-xs">{c.catCode ?? "—"}</td>
                        <td className="px-3 py-2 font-medium text-brand-800">{c.name ?? "—"}</td>
                        <td className="px-3 py-2 text-brand-600">{c.ageGroup ?? "—"}</td>
                        <td className="px-3 py-2 text-right">
                          <Button
                            type="button"
                            variant="ghost"
                            onClick={() => {
                              setEditingCatId(c.id);
                              setEditCat({
                                catCode: c.catCode ?? "",
                                name: c.name ?? "",
                                ageGroup: c.ageGroup ?? "",
                              });
                            }}
                          >
                            Edit
                          </Button>
                          <Button
                            type="button"
                            variant="ghost"
                            className="text-accent-600"
                            disabled={isPending}
                            onClick={() => {
                              if (!confirm("Delete this category?")) return;
                              run(() => deletePremieCategory(c.id), "Category deleted");
                            }}
                          >
                            Delete
                          </Button>
                        </td>
                      </>
                    )}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </Card>

      <Card className="overflow-hidden">
        <CardHeader
          title="Premie codes"
          subtitle="Cover / risk / premie amounts by category (used for Add Fees)"
          action={
            <Select
              className="min-w-[220px]"
              value={selectedCategory ?? ""}
              onChange={(e) => setCategoryFilter(e.target.value)}
            >
              <option value="">All categories</option>
              {categoryOptions.map((c) => (
                <option key={c.value} value={c.value}>
                  {c.label}
                </option>
              ))}
            </Select>
          }
        />
        <div className="space-y-4 p-5">
          <div className="grid grid-cols-1 gap-3 md:grid-cols-3 lg:grid-cols-4">
            <Select
              value={premForm.memberCategory}
              onChange={(e) => setPremForm((f) => ({ ...f, memberCategory: e.target.value }))}
            >
              <option value="">Category…</option>
              {categoryOptions.map((c) => (
                <option key={c.value} value={c.value}>
                  {c.label}
                </option>
              ))}
            </Select>
            <Input
              placeholder="Premie code"
              value={premForm.premieCode}
              onChange={(e) => setPremForm((f) => ({ ...f, premieCode: e.target.value }))}
            />
            <Input
              placeholder="Description"
              className="md:col-span-2"
              value={premForm.description}
              onChange={(e) => setPremForm((f) => ({ ...f, description: e.target.value }))}
            />
            <Input
              placeholder="Cover amt"
              type="number"
              value={premForm.coverAmt}
              onChange={(e) => setPremForm((f) => ({ ...f, coverAmt: e.target.value }))}
            />
            <Input
              placeholder="Premie amt"
              type="number"
              value={premForm.premieAmt}
              onChange={(e) => setPremForm((f) => ({ ...f, premieAmt: e.target.value }))}
            />
            <Input
              placeholder="Risk premie"
              type="number"
              value={premForm.riskPremie}
              onChange={(e) => setPremForm((f) => ({ ...f, riskPremie: e.target.value }))}
            />
            <Input
              placeholder="Age start"
              type="number"
              value={premForm.ageStart}
              onChange={(e) => setPremForm((f) => ({ ...f, ageStart: e.target.value }))}
            />
            <Input
              placeholder="Age end"
              type="number"
              value={premForm.ageEnd}
              onChange={(e) => setPremForm((f) => ({ ...f, ageEnd: e.target.value }))}
            />
            <label className="flex items-center gap-2 text-sm text-brand-700">
              <input
                type="checkbox"
                checked={premForm.funeralCover}
                onChange={(e) => setPremForm((f) => ({ ...f, funeralCover: e.target.checked }))}
              />
              Funeral cover
            </label>
            <Button
              type="button"
              variant="accent"
              disabled={isPending}
              onClick={() =>
                run(() => createPremie(premForm), "Premie code added", () =>
                  setPremForm((f) => ({
                    ...f,
                    premieCode: "",
                    description: "",
                    coverAmt: "",
                    premieAmt: "",
                    riskPremie: "",
                    ageStart: "",
                    ageEnd: "",
                    funeralCover: false,
                  })),
                )
              }
            >
              Add premie
            </Button>
          </div>

          <div className="overflow-x-auto rounded-lg border border-brand-100">
            <table className="min-w-full text-left text-sm">
              <thead className="border-b border-brand-100 bg-stone-50 text-xs uppercase text-brand-500">
                <tr>
                  <th className="px-3 py-2">Code</th>
                  <th className="px-3 py-2">Category</th>
                  <th className="px-3 py-2">Description</th>
                  <th className="px-3 py-2">Ages</th>
                  <th className="px-3 py-2 text-right">Cover</th>
                  <th className="px-3 py-2 text-right">Risk</th>
                  <th className="px-3 py-2 text-right">Premie</th>
                  <th className="px-3 py-2 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-brand-100">
                {premies.length === 0 && (
                  <tr>
                    <td colSpan={8} className="px-3 py-10 text-center text-brand-400">
                      No premie codes for this filter.
                    </td>
                  </tr>
                )}
                {premies.map((p) =>
                  editingPremId === p.id ? (
                    <tr key={p.id} className="bg-brand-50/40">
                      <td className="px-3 py-2" colSpan={8}>
                        <div className="grid grid-cols-1 gap-2 md:grid-cols-4">
                          <Select
                            value={editPrem.memberCategory}
                            onChange={(e) =>
                              setEditPrem((f) => ({ ...f, memberCategory: e.target.value }))
                            }
                          >
                            {categoryOptions.map((c) => (
                              <option key={c.value} value={c.value}>
                                {c.label}
                              </option>
                            ))}
                          </Select>
                          <Input
                            value={editPrem.premieCode}
                            onChange={(e) =>
                              setEditPrem((f) => ({ ...f, premieCode: e.target.value }))
                            }
                          />
                          <Input
                            className="md:col-span-2"
                            value={editPrem.description}
                            onChange={(e) =>
                              setEditPrem((f) => ({ ...f, description: e.target.value }))
                            }
                          />
                          <Input
                            type="number"
                            placeholder="Cover"
                            value={editPrem.coverAmt}
                            onChange={(e) =>
                              setEditPrem((f) => ({ ...f, coverAmt: e.target.value }))
                            }
                          />
                          <Input
                            type="number"
                            placeholder="Premie"
                            value={editPrem.premieAmt}
                            onChange={(e) =>
                              setEditPrem((f) => ({ ...f, premieAmt: e.target.value }))
                            }
                          />
                          <Input
                            type="number"
                            placeholder="Risk"
                            value={editPrem.riskPremie}
                            onChange={(e) =>
                              setEditPrem((f) => ({ ...f, riskPremie: e.target.value }))
                            }
                          />
                          <div className="flex gap-2">
                            <Input
                              type="number"
                              placeholder="Age from"
                              value={editPrem.ageStart}
                              onChange={(e) =>
                                setEditPrem((f) => ({ ...f, ageStart: e.target.value }))
                              }
                            />
                            <Input
                              type="number"
                              placeholder="Age to"
                              value={editPrem.ageEnd}
                              onChange={(e) =>
                                setEditPrem((f) => ({ ...f, ageEnd: e.target.value }))
                              }
                            />
                          </div>
                          <div className="md:col-span-4 flex gap-2">
                            <Button
                              type="button"
                              variant="primary"
                              disabled={isPending}
                              onClick={() =>
                                run(async () => {
                                  const r = await updatePremie(p.id, editPrem);
                                  if (r.ok) setEditingPremId(null);
                                  return r;
                                }, "Premie saved")
                              }
                            >
                              Save
                            </Button>
                            <Button type="button" variant="ghost" onClick={() => setEditingPremId(null)}>
                              Cancel
                            </Button>
                          </div>
                        </div>
                      </td>
                    </tr>
                  ) : (
                    <tr key={p.id} className="hover:bg-brand-50/60">
                      <td className="whitespace-nowrap px-3 py-2 font-mono text-xs font-semibold text-amber-800">
                        {p.premieCode ?? "—"}
                      </td>
                      <td className="max-w-[160px] truncate px-3 py-2 text-brand-600">
                        {p.categoryLabel}
                      </td>
                      <td className="max-w-[240px] truncate px-3 py-2 text-brand-700">
                        {p.description ?? "—"}
                      </td>
                      <td className="whitespace-nowrap px-3 py-2 text-brand-600">
                        {p.ageStart != null && p.ageEnd != null
                          ? `${p.ageStart}–${p.ageEnd}`
                          : "—"}
                      </td>
                      <td className="whitespace-nowrap px-3 py-2 text-right">
                        {formatMoney(p.coverAmt)}
                      </td>
                      <td className="whitespace-nowrap px-3 py-2 text-right">
                        {formatMoney(p.riskPremie)}
                      </td>
                      <td className="whitespace-nowrap px-3 py-2 text-right font-medium">
                        {formatMoney(p.premieAmt)}
                      </td>
                      <td className="whitespace-nowrap px-3 py-2 text-right">
                        <Button
                          type="button"
                          variant="ghost"
                          onClick={() => {
                            setEditingPremId(p.id);
                            setEditPrem({
                              memberCategory: p.memberCategory ?? "",
                              premieCode: p.premieCode ?? "",
                              description: p.description ?? "",
                              coverAmt: p.coverAmt != null ? String(p.coverAmt) : "",
                              premieAmt: p.premieAmt != null ? String(p.premieAmt) : "",
                              riskPremie: p.riskPremie != null ? String(p.riskPremie) : "",
                              ageStart: p.ageStart != null ? String(p.ageStart) : "",
                              ageEnd: p.ageEnd != null ? String(p.ageEnd) : "",
                              funeralCover: p.funeralCover ?? false,
                            });
                          }}
                        >
                          Edit
                        </Button>
                        <Button
                          type="button"
                          variant="ghost"
                          className="text-accent-600"
                          disabled={isPending}
                          onClick={() => {
                            if (!confirm("Delete this premie code?")) return;
                            run(() => deletePremie(p.id), "Premie deleted");
                          }}
                        >
                          Delete
                        </Button>
                      </td>
                    </tr>
                  ),
                )}
              </tbody>
            </table>
          </div>
        </div>
      </Card>
    </div>
  );
}
