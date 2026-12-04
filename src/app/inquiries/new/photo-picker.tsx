"use client";

import { useRef, useState } from "react";

/** Optional single-photo picker for inquiry attachments. */
export function InquiryPhotoPicker() {
  const ref = useRef<HTMLInputElement>(null);
  const [fileName, setFileName] = useState<string>();
  return (
    <div>
      <button
        type="button"
        onClick={() => ref.current?.click()}
        className="tap flex w-full items-center justify-center gap-2 rounded-xl border-2 border-dashed border-brand-300 bg-brand-50 px-4 py-3.5 text-sm font-medium text-brand-800 hover:border-brand-400 hover:bg-brand-100"
      >
        <svg
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth={1.8}
          className="h-5 w-5"
          aria-hidden
        >
          <path d="M4 8h3l2-3h6l2 3h3v11H4z" strokeLinejoin="round" />
          <circle cx="12" cy="13" r="3.2" />
        </svg>
        {fileName ?? "Attach a photo of the part (optional)"}
      </button>
      <input
        ref={ref}
        type="file"
        name="part_photo"
        accept="image/*"
        className="hidden"
        onChange={(e) => setFileName(e.target.files?.[0]?.name)}
      />
      <p className="mt-1 text-xs text-ink-400">
        A photo of the old/broken part helps the vendor quote accurately.
      </p>
    </div>
  );
}
