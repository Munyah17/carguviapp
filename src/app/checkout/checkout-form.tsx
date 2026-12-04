"use client";

import { useRef, useState, useTransition } from "react";
import { formatPrice } from "@/lib/format";
import { cn } from "@/lib/cn";
import { Button } from "@/components/ui/button";
import {
  IconCard,
  IconCheck,
  IconChevronLeft,
  IconChevronRight,
  IconLock,
  IconPin,
  IconShield,
  IconStore,
  IconTruck,
  IconUser,
} from "@/components/ui/icons";
import {
  VehiclePicker,
  type VehicleOpt,
} from "@/components/vehicle/vehicle-picker";

interface Group {
  vendorId: string;
  vendor: {
    business_name: string;
    vendor_locations: {
      id: string;
      name: string;
      address: string;
      area: string | null;
    }[];
  };
  items: {
    id: string;
    title: string;
    quantity: number;
    unit_price: number;
    pickup_available?: boolean;
    delivery_available?: boolean;
  }[];
}

const STEPS = [
  { label: "Your details", icon: IconUser },
  { label: "Delivery", icon: IconTruck },
  { label: "Payment", icon: IconCard },
];

const PAYMENTS = [
  {
    value: "ecocash",
    label: "EcoCash",
    hint: "Pay from your EcoCash wallet",
  },
  {
    value: "zipit",
    label: "ZIPIT",
    hint: "Instant bank transfer",
  },
  {
    value: "cash_on_pickup",
    label: "Cash on pickup",
    hint: "Pay when you collect",
  },
];

export function CheckoutForm({
  groups,
  addresses,
  subtotal,
  defaultName,
  defaultPhone,
  defaultEmail,
  makes,
  models,
  defaultVehicle,
  action,
}: {
  groups: Group[];
  addresses: any[];
  subtotal: number;
  defaultName?: string;
  defaultPhone?: string;
  defaultEmail?: string;
  makes: VehicleOpt[];
  models: VehicleOpt[];
  defaultVehicle?: {
    vehicle_type: string | null;
    make_id: number;
    model_id: number;
    year: number | null;
  } | null;
  action: (fd: FormData) => Promise<{ error?: string }>;
}) {
  const [step, setStep] = useState(0);
  const [pending, startTransition] = useTransition();
  const [error, setError] = useState<string>();
  // Vendors the customer chose delivery for — drives the address requirement.
  const [deliveryVendors, setDeliveryVendors] = useState<Set<string>>(new Set());
  const formRef = useRef<HTMLFormElement>(null);

  const flatDeliveryFee = 5.5; // quote is computed server-side; display estimate
  const anyDelivery = deliveryVendors.size > 0;
  const estTotal =
    subtotal + (anyDelivery ? flatDeliveryFee * deliveryVendors.size : 0);
  const itemCount = groups.reduce(
    (s, g) => s + g.items.reduce((n, i) => n + i.quantity, 0),
    0,
  );

  const readForm = () => new FormData(formRef.current ?? undefined);

  const validateStep = (): string | null => {
    const fd = readForm();
    if (step === 0) {
      if (!String(fd.get("guest_name") ?? "").trim())
        return "Please enter your full name.";
      if (!String(fd.get("guest_phone") ?? "").trim())
        return "Please enter a phone / WhatsApp number so the vendor can reach you.";
      const email = String(fd.get("contact_email") ?? "").trim();
      if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email))
        return "Please enter a valid email address for order updates.";
      const pw = String(fd.get("new_password") ?? "");
      if (String(fd.get("new_email") ?? "").trim() && pw && pw.length < 6)
        return "Password must be at least 6 characters — or clear both account fields.";
      return null;
    }
    if (step === 1 && anyDelivery) {
      const hasSaved = fd.get("address_id");
      const line1 = String(fd.get("addr_line1") ?? "").trim();
      if (!hasSaved && !line1)
        return "You chose delivery — enter a delivery address, or switch to pickup.";
    }
    return null;
  };

  const next = () => {
    const err = validateStep();
    if (err) {
      setError(err);
      return;
    }
    setError(undefined);
    setStep((s) => Math.min(s + 1, STEPS.length - 1));
    window.scrollTo({ top: 0, behavior: "smooth" });
  };
  const back = () => {
    setError(undefined);
    setStep((s) => Math.max(s - 1, 0));
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  const toggleDelivery = (vendorId: string, delivery: boolean) => {
    setDeliveryVendors((prev) => {
      const nextSet = new Set(prev);
      if (delivery) nextSet.add(vendorId);
      else nextSet.delete(vendorId);
      return nextSet;
    });
  };

  const submit = () => {
    const err = validateStep();
    if (err) {
      setError(err);
      setStep(err.includes("delivery address") ? 1 : 0);
      return;
    }
    const fd = readForm();
    startTransition(async () => {
      const res = await action(fd);
      if (res?.error) setError(res.error);
    });
  };

  const inputCls =
    "h-11 w-full rounded-lg border border-surface-300 bg-white px-3 text-base text-ink-900 placeholder:text-ink-300 focus:border-brand-500 focus:outline-none focus:ring-2 focus:ring-brand-100 sm:text-sm";

  return (
    <form
      ref={formRef}
      onSubmit={(e) => {
        e.preventDefault();
        submit();
      }}
      className="mt-5"
    >
      {/* Step indicator */}
      <ol className="flex items-center gap-2">
        {STEPS.map((s, i) => {
          const done = i < step;
          const active = i === step;
          return (
            <li key={s.label} className="flex flex-1 items-center gap-2">
              <span
                className={cn(
                  "flex h-7 w-7 shrink-0 items-center justify-center rounded-full text-xs font-bold",
                  done
                    ? "bg-trust-600 text-white"
                    : active
                      ? "bg-brand-700 text-white"
                      : "bg-surface-200 text-ink-400",
                )}
              >
                {done ? <IconCheck className="h-3.5 w-3.5" /> : i + 1}
              </span>
              <span
                className={cn(
                  "hidden text-xs font-medium sm:block",
                  active ? "text-ink-900" : "text-ink-400",
                )}
              >
                {s.label}
              </span>
              {i < STEPS.length - 1 ? (
                <span
                  className={cn(
                    "h-px flex-1",
                    done ? "bg-trust-600" : "bg-surface-200",
                  )}
                />
              ) : null}
            </li>
          );
        })}
      </ol>

      <div className="mt-5 grid gap-6 lg:grid-cols-[1fr_340px]">
        {/* ---------------- Left: steps ---------------- */}
        <div className="flex min-w-0 flex-col gap-5">
          {/* STEP 1 — Your details + vehicle */}
          <section
            className={cn(
              "rounded-xl border border-surface-200 bg-white p-4 sm:p-5",
              step !== 0 && "hidden",
            )}
          >
            <h2 className="flex items-center gap-2 text-base font-semibold text-ink-900">
              <IconUser className="h-5 w-5 text-brand-700" /> Your details
            </h2>
            <p className="mt-1 text-xs text-ink-500">
              Shared only with the vendors you&apos;re ordering from, so they
              can confirm stock and coordinate collection or delivery.
            </p>
            <div className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-2">
              <label className="block">
                <span className="mb-1 block text-xs font-medium text-ink-600">
                  Full name <span className="text-red-500">*</span>
                </span>
                <input
                  name="guest_name"
                  autoComplete="name"
                  defaultValue={defaultName}
                  placeholder="e.g. Tendai Moyo"
                  className={inputCls}
                />
              </label>
              <label className="block">
                <span className="mb-1 block text-xs font-medium text-ink-600">
                  Phone / WhatsApp <span className="text-red-500">*</span>
                </span>
                <input
                  name="guest_phone"
                  type="tel"
                  autoComplete="tel"
                  defaultValue={defaultPhone}
                  placeholder="e.g. 0772 000 000"
                  className={inputCls}
                />
              </label>
              <label className="block">
                <span className="mb-1 block text-xs font-medium text-ink-600">
                  Email <span className="text-red-500">*</span>
                </span>
                <input
                  name="contact_email"
                  type="email"
                  autoComplete="email"
                  defaultValue={defaultEmail}
                  placeholder="you@example.com"
                  className={inputCls}
                />
              </label>
            </div>

            <div className="mt-5 rounded-lg border border-surface-200 bg-surface-50 p-4">
              <h3 className="text-sm font-semibold text-ink-900">
                Your vehicle{" "}
                <span className="font-normal text-ink-400">(optional)</span>
              </h3>
              <p className="mt-0.5 text-xs text-ink-500">
                Helps vendors confirm the parts fit before they fulfil your
                order.
              </p>
              <div className="mt-3">
                <VehiclePicker
                  makes={makes}
                  models={models}
                  defaultType={defaultVehicle?.vehicle_type}
                  defaultMakeId={defaultVehicle?.make_id}
                  defaultModelId={defaultVehicle?.model_id}
                  defaultYear={defaultVehicle?.year}
                />
              </div>
            </div>

            <div className="mt-5 rounded-lg border border-dashed border-brand-300 bg-brand-50/40 p-4">
              <h3 className="text-sm font-semibold text-ink-900">
                Save this order to an account{" "}
                <span className="font-normal text-ink-400">(optional)</span>
              </h3>
              <p className="mt-1 text-xs text-ink-500">
                Track orders and your garage next time — takes 10 seconds.
                Leave blank to check out as a guest.
              </p>
              <div className="mt-3 grid grid-cols-1 gap-3 sm:grid-cols-2">
                <label className="block">
                  <span className="mb-1 block text-xs font-medium text-ink-600">
                    Email
                  </span>
                  <input
                    name="new_email"
                    type="email"
                    autoComplete="email"
                    placeholder="you@example.com"
                    className={inputCls}
                  />
                </label>
                <label className="block">
                  <span className="mb-1 block text-xs font-medium text-ink-600">
                    Password
                  </span>
                  <input
                    name="new_password"
                    type="password"
                    autoComplete="new-password"
                    minLength={6}
                    placeholder="Min. 6 characters"
                    className={inputCls}
                  />
                </label>
              </div>
            </div>
          </section>

          {/* STEP 2 — Delivery */}
          <div className={cn("flex flex-col gap-5", step !== 1 && "hidden")}>
            {groups.map((g) => {
              const loc = g.vendor.vendor_locations?.[0];
              const canPickup = g.items.some(
                (i) => i.pickup_available !== false,
              );
              const canDeliver = g.items.some(
                (i) => i.delivery_available !== false,
              );
              return (
                <section
                  key={g.vendorId}
                  className="rounded-xl border border-surface-200 bg-white"
                >
                  <div className="border-b border-surface-200 px-4 py-3">
                    <h2 className="text-sm font-semibold text-ink-900">
                      {g.vendor.business_name}
                    </h2>
                    <ul className="mt-1.5 space-y-1">
                      {g.items.map((i) => (
                        <li
                          key={i.id}
                          className="flex justify-between text-sm text-ink-600"
                        >
                          <span className="min-w-0 truncate">
                            {i.quantity} × {i.title}
                          </span>
                          <span className="ml-3 shrink-0 font-medium text-ink-900">
                            {formatPrice(i.unit_price * i.quantity)}
                          </span>
                        </li>
                      ))}
                    </ul>
                  </div>
                  <div className="grid grid-cols-2 gap-2 p-3">
                    {canPickup ? (
                      <label className="tap flex cursor-pointer items-center gap-2 rounded-lg border border-surface-300 px-2.5 py-2.5 has-checked:border-brand-500 has-checked:bg-brand-50 has-checked:ring-1 has-checked:ring-brand-500">
                        <input
                          type="radio"
                          name={`fulfilment_${g.vendorId}`}
                          value="pickup"
                          defaultChecked
                          onChange={() => toggleDelivery(g.vendorId, false)}
                          className="shrink-0"
                        />
                        <span className="min-w-0">
                          <span className="flex items-center gap-1 text-sm font-medium text-ink-900">
                            <IconStore className="h-4 w-4 shrink-0 text-ink-500" />{" "}
                            Pickup
                          </span>
                          {loc ? (
                            <span className="block truncate text-xs text-ink-500">
                              {loc.area || loc.address}
                            </span>
                          ) : null}
                        </span>
                      </label>
                    ) : null}
                    {canDeliver ? (
                      <label className="tap flex cursor-pointer items-center gap-2 rounded-lg border border-surface-300 px-2.5 py-2.5 has-checked:border-brand-500 has-checked:bg-brand-50 has-checked:ring-1 has-checked:ring-brand-500">
                        <input
                          type="radio"
                          name={`fulfilment_${g.vendorId}`}
                          value="delivery"
                          onChange={() => toggleDelivery(g.vendorId, true)}
                          className="shrink-0"
                        />
                        <span className="min-w-0">
                          <span className="flex items-center gap-1 text-sm font-medium text-ink-900">
                            <IconTruck className="h-4 w-4 shrink-0 text-ink-500" />{" "}
                            Delivery
                          </span>
                          <span className="block truncate text-xs text-ink-500">
                            From ~{formatPrice(flatDeliveryFee)}
                          </span>
                        </span>
                      </label>
                    ) : null}
                  </div>
                </section>
              );
            })}

            {/* Delivery address */}
            <section className="rounded-xl border border-surface-200 bg-white p-4 sm:p-5">
              <h2 className="flex items-center gap-2 text-base font-semibold text-ink-900">
                <IconPin className="h-5 w-5 text-brand-700" /> Delivery address
                {anyDelivery ? (
                  <span className="text-xs font-normal text-ink-400">
                    — required for delivery
                  </span>
                ) : (
                  <span className="text-xs font-normal text-ink-400">
                    — only needed if you choose delivery
                  </span>
                )}
              </h2>
              {addresses.length === 0 ? (
                <div className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-2">
                  <label className="block sm:col-span-2">
                    <span className="mb-1 block text-xs font-medium text-ink-600">
                      Street address
                    </span>
                    <input
                      name="addr_line1"
                      placeholder="e.g. 14 Mbuya Nehanda Close"
                      className={inputCls}
                    />
                  </label>
                  <label className="block">
                    <span className="mb-1 block text-xs font-medium text-ink-600">
                      Suburb / area
                    </span>
                    <input
                      name="addr_area"
                      placeholder="e.g. Borrowdale"
                      className={inputCls}
                    />
                  </label>
                  <label className="block">
                    <span className="mb-1 block text-xs font-medium text-ink-600">
                      City
                    </span>
                    <input
                      name="addr_city"
                      defaultValue="Harare"
                      className={inputCls}
                    />
                  </label>
                </div>
              ) : (
                <div className="mt-3 space-y-2">
                  {addresses.map((a) => (
                    <label
                      key={a.id}
                      className="tap flex cursor-pointer items-start gap-2 rounded-lg border border-surface-300 p-3 has-checked:border-brand-500 has-checked:bg-brand-50 has-checked:ring-1 has-checked:ring-brand-500"
                    >
                      <input
                        type="radio"
                        name="address_id"
                        value={a.id}
                        defaultChecked={a.is_default}
                        className="mt-0.5"
                      />
                      <span className="text-sm">
                        <span className="font-medium text-ink-900">
                          {a.label ?? a.recipient_name ?? "Address"}
                        </span>
                        <span className="block text-ink-500">
                          {a.line1}, {a.area ? `${a.area}, ` : ""}
                          {a.city}
                        </span>
                      </span>
                    </label>
                  ))}
                </div>
              )}
            </section>
          </div>

          {/* STEP 3 — Payment */}
          <div className={cn("flex flex-col gap-5", step !== 2 && "hidden")}>
            <section className="rounded-xl border border-surface-200 bg-white p-4 sm:p-5">
              <h2 className="flex items-center gap-2 text-base font-semibold text-ink-900">
                <IconCard className="h-5 w-5 text-brand-700" /> Payment method
              </h2>
              <div className="mt-3 space-y-2">
                {PAYMENTS.map((p) => (
                  <label
                    key={p.value}
                    className="tap flex cursor-pointer items-start gap-3 rounded-lg border border-surface-300 p-3.5 has-checked:border-brand-500 has-checked:bg-brand-50 has-checked:ring-1 has-checked:ring-brand-500"
                  >
                    <input
                      type="radio"
                      name="payment_method"
                      value={p.value}
                      defaultChecked={p.value === "ecocash"}
                      className="mt-0.5"
                    />
                    <span className="min-w-0">
                      <span className="block text-sm font-medium text-ink-900">
                        {p.label}
                      </span>
                      <span className="block text-xs text-ink-500">
                        {p.hint}
                      </span>
                    </span>
                  </label>
                ))}
              </div>
              <p className="mt-3 flex items-center gap-1.5 text-xs text-ink-400">
                <IconLock className="h-3.5 w-3.5" />
                Demo environment — payments are simulated by the configured
                provider.
              </p>
            </section>

            {/* Review */}
            <section className="rounded-xl border border-surface-200 bg-white p-4 sm:p-5">
              <h2 className="text-base font-semibold text-ink-900">
                Review your order
              </h2>
              <dl className="mt-3 space-y-2 text-sm">
                <div className="flex justify-between">
                  <dt className="text-ink-500">Items</dt>
                  <dd className="font-medium text-ink-900">{itemCount}</dd>
                </div>
                <div className="flex justify-between">
                  <dt className="text-ink-500">Vendors</dt>
                  <dd className="font-medium text-ink-900">
                    {groups.length}
                  </dd>
                </div>
                <div className="flex justify-between">
                  <dt className="text-ink-500">Delivery</dt>
                  <dd className="font-medium text-ink-900">
                    {anyDelivery
                      ? `${deliveryVendors.size} vendor${deliveryVendors.size > 1 ? "s" : ""} delivering`
                      : "Pickup only"}
                  </dd>
                </div>
              </dl>
            </section>
          </div>

          {error ? (
            <p className="rounded-lg bg-red-50 px-3 py-2.5 text-sm text-red-700">
              {error}
            </p>
          ) : null}

          {/* Step navigation */}
          <div className="flex items-center justify-between gap-3 pb-2 lg:pb-0">
            {step > 0 ? (
              <Button
                type="button"
                variant="secondary"
                onClick={back}
                disabled={pending}
              >
                <IconChevronLeft className="h-4 w-4" /> Back
              </Button>
            ) : (
              <span />
            )}
            {step < STEPS.length - 1 ? (
              <Button type="button" onClick={next} className="px-6">
                Continue <IconChevronRight className="h-4 w-4" />
              </Button>
            ) : (
              <Button
                type="submit"
                size="lg"
                className="px-8"
                disabled={pending}
              >
                {pending ? "Placing order…" : "Place order"}
              </Button>
            )}
          </div>
        </div>

        {/* ---------------- Right: sticky summary (desktop) ---------------- */}
        <aside className="hidden lg:block">
          <div className="sticky top-32 rounded-xl border border-surface-200 bg-white p-5">
            <h2 className="text-sm font-semibold text-ink-900">
              Order summary
            </h2>
            <ul className="mt-3 max-h-64 space-y-2 overflow-y-auto pr-1">
              {groups.map((g) =>
                g.items.map((i) => (
                  <li
                    key={i.id}
                    className="flex items-baseline justify-between gap-3 text-sm"
                  >
                    <span className="min-w-0 truncate text-ink-600">
                      <span className="font-medium text-ink-900">
                        {i.quantity}×
                      </span>{" "}
                      {i.title}
                    </span>
                    <span className="shrink-0 font-medium text-ink-900">
                      {formatPrice(i.unit_price * i.quantity)}
                    </span>
                  </li>
                )),
              )}
            </ul>
            <div className="mt-4 space-y-1.5 border-t border-surface-200 pt-3 text-sm">
              <div className="flex justify-between text-ink-500">
                <span>Subtotal</span>
                <span>{formatPrice(subtotal)}</span>
              </div>
              <div className="flex justify-between text-ink-500">
                <span>Delivery</span>
                <span>
                  {anyDelivery
                    ? `~${formatPrice(flatDeliveryFee * deliveryVendors.size)}`
                    : "—"}
                </span>
              </div>
              <div className="flex items-center justify-between pt-1">
                <span className="text-sm font-semibold text-ink-900">
                  Total
                </span>
                <span className="text-lg font-bold text-ink-900">
                  {formatPrice(estTotal)}
                </span>
              </div>
            </div>
            <p className="mt-3 flex items-center gap-1.5 text-xs text-ink-400">
              <IconShield className="h-3.5 w-3.5 text-trust-600" />
              Prices confirmed by vendors before fulfilment.
            </p>
          </div>
        </aside>
      </div>

      {/* Mobile bottom bar */}
      <div className="fixed inset-x-0 bottom-14 z-30 border-t border-surface-200 bg-white p-4 lg:hidden">
        <div className="mx-auto max-w-4xl">
          <div className="flex items-center justify-between gap-3">
            <div>
              <p className="text-xs text-ink-500">
                Step {step + 1} of {STEPS.length} — {STEPS[step].label}
              </p>
              <p className="text-lg font-bold text-ink-900">
                {formatPrice(estTotal)}
              </p>
            </div>
            {step < STEPS.length - 1 ? (
              <Button type="button" onClick={next} className="px-6">
                Continue <IconChevronRight className="h-4 w-4" />
              </Button>
            ) : (
              <Button
                type="submit"
                size="lg"
                className="px-6"
                disabled={pending}
              >
                {pending ? "Placing…" : "Place order"}
              </Button>
            )}
          </div>
        </div>
      </div>
    </form>
  );
}
