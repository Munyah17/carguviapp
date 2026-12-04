"use server";

import { createClient } from "@/lib/supabase/server";
import { createAdminClient } from "@/lib/supabase/admin";
import { redirect } from "next/navigation";

export async function createInquiry(formData: FormData) {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  const vendorId = String(formData.get("vendor_id"));

  // Contact details are compulsory — the vendor replies on these channels.
  const phone = String(formData.get("contact") ?? "").trim();
  const email = String(formData.get("email") ?? "").trim();
  if (!phone) redirect("/inquiries/new?error=" + encodeURIComponent("A phone / WhatsApp number is required."));
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    redirect("/inquiries/new?error=" + encodeURIComponent("A valid email address is required."));
  }

  // Optional vehicle details + part photo.
  const vehicleType = String(formData.get("vehicle_type") ?? "") || null;
  const vehicleMakeId = Number(formData.get("make_id")) || null;
  const vehicleModelId = Number(formData.get("model_id")) || null;
  const vehicleYear = Number(formData.get("vehicle_year")) || null;

  const admin = createAdminClient();
  let photoUrl: string | null = null;
  const file = formData.get("part_photo");
  if (file instanceof File && file.size > 0 && file.size <= 8 * 1024 * 1024) {
    const ext = file.name.split(".").pop()?.toLowerCase() ?? "jpg";
    const path = `inquiries/${user?.id ?? "guest"}/${crypto.randomUUID()}.${ext}`;
    const { error: upErr } = await admin.storage
      .from("sourcing-photos")
      .upload(path, file);
    if (!upErr) {
      photoUrl = admin.storage.from("sourcing-photos").getPublicUrl(path)
        .data.publicUrl;
    }
  }

  const { error } = await supabase.from("inquiries").insert({
    vendor_id: vendorId,
    product_id: String(formData.get("product_id") ?? "") || null,
    user_id: user?.id ?? null,
    name: String(formData.get("name") ?? "") || null,
    contact: phone,
    email,
    message: String(formData.get("message") ?? ""),
    vehicle_type: vehicleType,
    vehicle_make_id: vehicleMakeId,
    vehicle_model_id: vehicleModelId,
    vehicle_year: vehicleYear,
    photo_url: photoUrl,
  });
  if (error) throw error;

  // Notify the vendor owner — demand signal.
  const { data: vendor } = await admin
    .from("vendors")
    .select("owner_user_id")
    .eq("id", vendorId)
    .single();
  if (vendor?.owner_user_id) {
    await admin.from("notifications").insert({
      user_id: vendor.owner_user_id,
      type: "inquiry",
      title: "New customer inquiry",
      body: String(formData.get("message") ?? "").slice(0, 140),
    });
  }
  redirect("/inquiries?sent=1");
}
