"use client";

import { useMemo, useState, useTransition } from "react";
import Link from "next/link";
import { formatPrice } from "@/lib/format";
import { cn } from "@/lib/cn";
import { ButtonLink } from "@/components/ui/button";
import { IconPlus } from "@/components/ui/icons";
import { updateInventoryItem, bulkSetAvailability } from "../actions";

export interface InventoryItem {
  id: string;
  title: string;
  price: number;
  currency: string;
  quantity: number | null;
  availability: string;
  status: string;
  category: string | null;
  image: string | null;
}

type StockFilter = "all" | "in_stock" | "low" | "out" | "order";

const AVAIL_OPTIONS = [
  { value: "in_stock", label: "In stock" },
  { value: "low_stock", label: "Low stock" },
  { value: "out_of_stock", label: "Out of stock" },
  { value: "available_on_order", label: "On order" },
];

function stockBucket(a: InventoryItem): StockFilter {
  if (a.availability === "out_of_stock" || a.status === "sold") return "out";
  if (a.availability === "available_on_order") return "order";
  if (a.availability === "low_stock") return "low";
  return "in_stock";
}

export function InventoryManager({ items }: { items: InventoryItem[] }) {
  const [q, setQ] = useState("");
  const [filter, setFilter] = useState<StockFilter>("all");
  const [selected, setSelected] = useState<Set<string>>(new Set());
  const [pending, startTransition] = useTransition();
  const [savedId, setSavedId] = useState<string | null>(null);

  const filtered = useMemo(() => {
    const term = q.trim().toLowerCase();
    return items.filter((p) => {
      if (filter !== "all" && stockBucket(p) !== filter) return false;
      if (term && !p.title.toLowerCase().includes(term)) return false;
      return true;
    });
  }, [items, q, filter]);

  const stats = useMemo(() => {
    let value = 0;
    let low = 0;
    let out = 0;
    for (const p of items) {
      const b = stockBucket(p);
      if (b === "out") out++;
      if (b === "low") low++;
      if (b === "in_stock" || b === "low") {
        value += p.price * (p.quantity ?? 1);
      }
    }
    return { total: items.length, value, low, out };
  }, [items]);

  const toggle = (id: string) => {
    setSelected((s) => {
      const next = new Set(s);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  };

  const bulk = (availability: string) => {
    const fd = new FormData();
    fd.set("availability", availability);
    for (const id of selected) fd.append("product_id", id);
    startTransition(async () => {
      await bulkSetAvailability(fd);
      setSelected(new Set());
    });
  };

  if (!items.length) {
    return (
      <div className="mt-8 rounded-xl border border-dashed border-surface-300 bg-white p-10 text-center">
        <p className="text-sm text-ink-500">
          No inventory yet. Add your first product to start selling.
        </p>
        <div className="mt-4">
          <ButtonLink href="/vendor/products/new" size="sm">
            <IconPlus className="h-4 w-4" /> Add product
          </ButtonLink>
        </div>
      </div>
    );
  }

  return (
    <div className="mt-5">
      {/* Summary */}
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
        <Stat label="Listings" value={String(stats.total)} />
        <Stat label="Stock value" value={formatPrice(stats.value)} />
        <Stat label="Low stock" value={String(stats.low)} warn={stats.low > 0} />
        <Stat label="Out of stock" value={String(stats.out)} warn={stats.out > 0} />
      </div>

      {/* Filters */}
      <div className="mt-4 flex flex-wrap items-center gap-2">
        <input
          value={q}
          onChange={(e) => setQ(e.target.value)}
          placeholder="Search inventory…"
          className="h-9 w-56 rounded-lg border border-surface-300 px-3 text-sm"
        />
        {(
          [
            ["all", "All"],
            ["in_stock", "In stock"],
            ["low", "Low stock"],
            ["out", "Out of stock"],
            ["order", "On order"],
          ] as [StockFilter, string][]
        ).map(([v, label]) => (
          <button
            key={v}
            type="button"
            onClick={() => setFilter(v)}
            className={cn(
              "tap h-9 rounded-lg border px-3 text-xs font-medium",
              filter === v
                ? "border-brand-600 bg-brand-50 text-brand-800"
                : "border-surface-300 text-ink-600 hover:bg-surface-50",
            )}
          >
            {label}
          </button>
        ))}
        <span className="ml-auto text-xs text-ink-400">
          {filtered.length} of {items.length}
        </span>
      </div>

      {/* Bulk bar */}
      {selected.size > 0 ? (
        <div className="mt-3 flex flex-wrap items-center gap-2 rounded-xl border border-brand-200 bg-brand-50 px-4 py-2.5">
          <span className="text-sm font-medium text-brand-900">
            {selected.size} selected
          </span>
          <button
            type="button"
            disabled={pending}
            onClick={() => bulk("in_stock")}
            className="tap h-8 rounded-lg bg-white px-3 text-xs font-medium text-ink-700 shadow-sm"
          >
            Mark in stock
          </button>
          <button
            type="button"
            disabled={pending}
            onClick={() => bulk("out_of_stock")}
            className="tap h-8 rounded-lg bg-white px-3 text-xs font-medium text-ink-700 shadow-sm"
          >
            Mark out of stock
          </button>
          <button
            type="button"
            onClick={() => setSelected(new Set())}
            className="tap h-8 px-2 text-xs text-ink-500"
          >
            Clear
          </button>
        </div>
      ) : null}

      {/* Table */}
      <div className="mt-3 overflow-x-auto rounded-xl border border-surface-200 bg-white">
        <table className="w-full min-w-[720px] text-sm">
          <thead>
            <tr className="border-b border-surface-200 text-left text-xs uppercase tracking-wide text-ink-400">
              <th className="w-10 px-3 py-2.5" />
              <th className="px-3 py-2.5">Item</th>
              <th className="px-3 py-2.5">Price (USD)</th>
              <th className="px-3 py-2.5">Qty</th>
              <th className="px-3 py-2.5">Availability</th>
              <th className="px-3 py-2.5" />
            </tr>
          </thead>
          <tbody className="divide-y divide-surface-100">
            {filtered.map((p) => (
              <InventoryRow
                key={p.id}
                item={p}
                checked={selected.has(p.id)}
                onToggle={() => toggle(p.id)}
                pending={pending}
                saved={savedId === p.id}
                onSaved={() => setSavedId(p.id)}
              />
            ))}
          </tbody>
        </table>
        {!filtered.length ? (
          <p className="px-4 py-8 text-center text-sm text-ink-500">
            No items match this filter.
          </p>
        ) : null}
      </div>
    </div>
  );
}

function Stat({
  label,
  value,
  warn,
}: {
  label: string;
  value: string;
  warn?: boolean;
}) {
  return (
    <div className="rounded-xl border border-surface-200 bg-white p-4">
      <p className="text-xl font-bold text-ink-900">{value}</p>
      <p className={cn("mt-0.5 text-xs font-medium", warn ? "text-amber-600" : "text-ink-500")}>
        {label}
      </p>
    </div>
  );
}

function InventoryRow({
  item,
  checked,
  onToggle,
  pending,
  saved,
  onSaved,
}: {
  item: InventoryItem;
  checked: boolean;
  onToggle: () => void;
  pending: boolean;
  saved: boolean;
  onSaved: () => void;
}) {
  const [price, setPrice] = useState(String(item.price));
  const [quantity, setQuantity] = useState(
    item.quantity == null ? "" : String(item.quantity),
  );
  const [availability, setAvailability] = useState(item.availability);
  const [rowPending, startRow] = useTransition();

  const dirty =
    Number(price) !== item.price ||
    (quantity === "" ? null : Number(quantity)) !== item.quantity ||
    availability !== item.availability;

  const save = () => {
    const fd = new FormData();
    fd.set("product_id", item.id);
    fd.set("price", price);
    fd.set("quantity", quantity);
    fd.set("availability", availability);
    startRow(async () => {
      await updateInventoryItem(fd);
      onSaved();
    });
  };

  const input =
    "h-9 w-full rounded-lg border border-surface-300 px-2.5 text-sm text-ink-900";

  return (
    <tr className={cn("align-middle", checked && "bg-brand-50/50")}>
      <td className="px-3 py-2.5">
        <input
          type="checkbox"
          checked={checked}
          onChange={onToggle}
          className="h-4 w-4 accent-brand-700"
          aria-label={`Select ${item.title}`}
        />
      </td>
      <td className="px-3 py-2.5">
        <div className="flex items-center gap-3">
          <div className="h-11 w-11 shrink-0 overflow-hidden rounded-lg bg-surface-100">
            {item.image ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img src={item.image} alt="" className="h-full w-full object-cover" />
            ) : null}
          </div>
          <div className="min-w-0">
            <Link
              href={`/products/${item.id}`}
              className="tap line-clamp-1 text-sm font-medium text-ink-900 hover:text-brand-800"
            >
              {item.title}
            </Link>
            <p className="text-xs text-ink-400">
              {[item.category, item.status === "sold" ? "Sold" : null]
                .filter(Boolean)
                .join(" · ")}
            </p>
          </div>
        </div>
      </td>
      <td className="px-3 py-2.5">
        <input
          type="number"
          min={0}
          step="0.01"
          value={price}
          onChange={(e) => setPrice(e.target.value)}
          className={cn(input, "w-28")}
          aria-label="Price"
        />
      </td>
      <td className="px-3 py-2.5">
        <input
          type="number"
          min={0}
          value={quantity}
          onChange={(e) => setQuantity(e.target.value)}
          placeholder="—"
          className={cn(input, "w-20")}
          aria-label="Quantity"
        />
      </td>
      <td className="px-3 py-2.5">
        <select
          value={availability}
          onChange={(e) => setAvailability(e.target.value)}
          className={cn(input, "w-40")}
          aria-label="Availability"
        >
          {AVAIL_OPTIONS.map((o) => (
            <option key={o.value} value={o.value}>
              {o.label}
            </option>
          ))}
        </select>
      </td>
      <td className="px-3 py-2.5">
        <div className="flex items-center gap-2">
          {saved && !dirty ? (
            <span className="text-xs font-medium text-trust-700">Saved</span>
          ) : null}
          <button
            type="button"
            disabled={!dirty || rowPending || pending}
            onClick={save}
            className="tap h-8 rounded-lg bg-brand-700 px-3 text-xs font-semibold text-white disabled:opacity-40"
          >
            {rowPending ? "Saving…" : "Save"}
          </button>
        </div>
      </td>
    </tr>
  );
}
