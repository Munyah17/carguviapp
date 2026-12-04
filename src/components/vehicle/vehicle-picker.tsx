"use client";

import { useMemo, useState } from "react";
import { Field, Select } from "@/components/ui/input";

export interface VehicleOpt {
  id: number;
  name: string;
  make_id?: number | null;
  model_id?: number | null;
  generation_id?: number | null;
  year_start?: number | null;
  year_end?: number | null;
}

export const VEHICLE_TYPES = [
  { value: "car", label: "Car" },
  { value: "bakkie", label: "Bakkie / Double Cab" },
  { value: "suv", label: "SUV" },
  { value: "van", label: "Van / Minibus" },
  { value: "truck", label: "Truck" },
  { value: "other", label: "Other" },
];

/**
 * Structured vehicle selector — type, make, model and year of manufacture.
 * Submits vehicle_type, make_id, model_id and year as form fields.
 */
export function VehiclePicker({
  makes,
  models,
  required = false,
  defaultType,
  defaultMakeId,
  defaultModelId,
  defaultYear,
}: {
  makes: VehicleOpt[];
  models: VehicleOpt[];
  required?: boolean;
  defaultType?: string | null;
  defaultMakeId?: number | null;
  defaultModelId?: number | null;
  defaultYear?: number | null;
}) {
  const [type, setType] = useState(defaultType ?? "");
  const [makeId, setMakeId] = useState<number | "">(defaultMakeId ?? "");
  const [modelId, setModelId] = useState<number | "">(defaultModelId ?? "");

  const modelOpts = useMemo(
    () => models.filter((m) => !makeId || m.make_id === makeId),
    [models, makeId],
  );

  const years = useMemo(() => {
    const end = new Date().getFullYear() + 1;
    const list: number[] = [];
    for (let y = end; y >= 1980; y--) list.push(y);
    return list;
  }, []);

  return (
    <div className="grid grid-cols-2 gap-3">
      <Field label="Vehicle type">
        <Select
          name="vehicle_type"
          value={type}
          onChange={(e) => setType(e.target.value)}
        >
          <option value="">Select…</option>
          {VEHICLE_TYPES.map((t) => (
            <option key={t.value} value={t.value}>
              {t.label}
            </option>
          ))}
        </Select>
      </Field>
      <Field label="Year of manufacture">
        <Select
          name="vehicle_year"
          required={required}
          defaultValue={defaultYear ?? ""}
        >
          <option value="">Select…</option>
          {years.map((y) => (
            <option key={y} value={y}>
              {y}
            </option>
          ))}
        </Select>
      </Field>
      <Field label="Make">
        <Select
          name="make_id"
          required={required}
          value={makeId}
          onChange={(e) => {
            setMakeId(e.target.value ? Number(e.target.value) : "");
            setModelId("");
          }}
        >
          <option value="">Select make…</option>
          {makes.map((m) => (
            <option key={m.id} value={m.id}>
              {m.name}
            </option>
          ))}
        </Select>
      </Field>
      <Field label="Model">
        <Select
          name="model_id"
          required={required}
          value={modelId}
          disabled={!makeId}
          onChange={(e) =>
            setModelId(e.target.value ? Number(e.target.value) : "")
          }
        >
          <option value="">Select model…</option>
          {modelOpts.map((m) => (
            <option key={m.id} value={m.id}>
              {m.name}
            </option>
          ))}
        </Select>
      </Field>
    </div>
  );
}
