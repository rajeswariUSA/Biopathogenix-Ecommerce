import Link from "next/link";

export default function PaymentMethodsPage() {
  return (
    <div className="space-y-8">

      {/* Empty State Box */}
      <div className="flex items-center gap-4 rounded border border-[#E6EEF5] bg-[#F7FAFD] px-6 py-5 text-[#0B3C5D]">
        <div className="h-6 w-6 rounded border-2 border-[#CBD5E1] bg-white" />
        <p className="text-sm">
          No saved methods found.
        </p>
      </div>

      {/* Add Button */}
      <div>
        <Link
          href="/my-account/add-payment-method"
          className="inline-block rounded bg-[#E5EDF4] px-6 py-3 text-xs font-semibold uppercase tracking-wide text-[#0B3C5D] hover:bg-[#D7E6F2] transition"
        >
          Add Payment Method
        </Link>
      </div>

    </div>
  );
}
