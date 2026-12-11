import type { CapabilityStatus } from "@/types/engine";

export function CapabilityBadge({ status }: { status: CapabilityStatus }) {
  if (status === "fully-supported") {
    return (
      <span className="inline-flex items-center gap-1.5 rounded-full border border-emerald-200 bg-emerald-50 px-2.5 py-0.5 text-xs font-medium text-emerald-800">
        <span className="h-1.5 w-1.5 rounded-full bg-emerald-600" />
        Fully supported
      </span>
    );
  }

  if (status === "supported-with-limitations") {
    return (
      <span className="inline-flex items-center gap-1.5 rounded-full border border-amber-200 bg-amber-50 px-2.5 py-0.5 text-xs font-medium text-amber-900">
        <span className="h-1.5 w-1.5 rounded-full bg-amber-600" />
        Supported with limitations
      </span>
    );
  }

  return (
    <span className="inline-flex items-center gap-1.5 rounded-full border border-slate-200 bg-slate-100 px-2.5 py-0.5 text-xs font-medium text-slate-700">
      <span className="h-1.5 w-1.5 rounded-full bg-slate-400" />
      Not yet implemented
    </span>
  );
}
