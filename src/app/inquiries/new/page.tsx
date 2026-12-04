import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { getVehicleMakes, getVehicleModels } from "@/lib/queries";
import { Button } from "@/components/ui/button";
import { Field, Input, Select, Textarea } from "@/components/ui/input";
import { VehiclePicker } from "@/components/vehicle/vehicle-picker";
import { InquiryPhotoPicker } from "./photo-picker";
import { createInquiry } from "./actions";

export const metadata = { title: "Ask a vendor" };

export default async function NewInquiryPage({
  searchParams,
}: PageProps<"/inquiries/new">) {
  const { vendor, product, error } = await searchParams;
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  const { data: vendors } = await supabase
    .from("vendors")
    .select("id, business_name")
    .eq("status", "approved")
    .order("business_name");

  const [makes, models, profile] = await Promise.all([
    getVehicleMakes(),
    getVehicleModels(),
    user
      ? supabase
          .from("profiles")
          .select("full_name, phone, email")
          .eq("id", user.id)
          .maybeSingle()
          .then((r) => r.data)
      : Promise.resolve(null),
  ]);

  return (
    <div className="mx-auto max-w-md px-4 py-6 pb-10">
      <h1 className="text-xl font-bold text-ink-900">Ask a vendor</h1>
      <p className="mt-1 text-sm text-ink-500">
        Can&apos;t find a part? Vendors can source it for you.
      </p>
      {typeof error === "string" && error ? (
        <p className="mt-3 rounded-lg bg-red-50 px-3 py-2 text-sm text-red-700">
          {error}
        </p>
      ) : null}
      <form action={createInquiry} className="mt-5 flex flex-col gap-4">
        <Field label="Vendor">
          <Select
            name="vendor_id"
            required
            defaultValue={typeof vendor === "string" ? vendor : ""}
          >
            <option value="" disabled>
              Choose a vendor…
            </option>
            {(vendors ?? []).map((v: any) => (
              <option key={v.id} value={v.id}>
                {v.business_name}
              </option>
            ))}
          </Select>
        </Field>
        <input
          type="hidden"
          name="product_id"
          value={typeof product === "string" ? product : ""}
        />
        <Field label="Your name">
          <Input
            name="name"
            defaultValue={profile?.full_name ?? ""}
            placeholder="e.g. Tendai Moyo"
          />
        </Field>
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
          <Field label="Phone / WhatsApp">
            <Input
              name="contact"
              type="tel"
              required
              defaultValue={profile?.phone ?? ""}
              placeholder="+263 7…"
            />
          </Field>
          <Field label="Email">
            <Input
              name="email"
              type="email"
              required
              defaultValue={profile?.email ?? user?.email ?? ""}
              placeholder="you@example.com"
            />
          </Field>
        </div>
        <Field label="What are you looking for?">
          <Textarea
            name="message"
            required
            rows={4}
            placeholder="e.g. Do you have a Mazda Demio new shape 1.3 petrol engine? My car is a 2011."
          />
        </Field>
        <div>
          <p className="mb-2 text-sm font-medium text-ink-900">
            Your vehicle{" "}
            <span className="font-normal text-ink-400">(optional)</span>
          </p>
          <VehiclePicker makes={makes} models={models} />
        </div>
        <InquiryPhotoPicker />
        <Button type="submit" size="lg">
          Send inquiry
        </Button>
      </form>
    </div>
  );
}
