import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { getVendorForUser } from "@/lib/queries";
import { InventoryManager } from "./inventory-manager";

export const dynamic = "force-dynamic";
export const metadata = { title: "Inventory" };

export default async function VendorInventoryPage() {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) redirect("/login?next=/vendor/inventory");
  const info = await getVendorForUser(user.id);
  if (!info?.vendor) redirect("/vendor/apply");

  const { data: products } = await supabase
    .from("products")
    .select(
      "id, title, price, currency, quantity, availability, status, category_id, categories(name), product_images(url, sort_order)",
    )
    .eq("vendor_id", info.vendor.id)
    .order("updated_at", { ascending: false });

  const items = (products ?? []).map((p: any) => ({
    id: p.id as string,
    title: p.title as string,
    price: Number(p.price),
    currency: p.currency as string,
    quantity: p.quantity as number | null,
    availability: p.availability as string,
    status: p.status as string,
    category: (p.categories as any)?.name ?? null,
    image: ((p.product_images ?? []) as any[]).sort(
      (a, b) => a.sort_order - b.sort_order,
    )[0]?.url ?? null,
  }));

  return (
    <div className="mx-auto max-w-7xl px-4 py-6 pb-10">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-xl font-bold text-ink-900">Inventory</h1>
          <p className="mt-0.5 text-sm text-ink-500">
            Prices and stock here are what customers see on your storefront and
            in search.
          </p>
        </div>
      </div>
      <InventoryManager items={items} />
    </div>
  );
}
