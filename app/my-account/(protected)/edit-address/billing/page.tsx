export default function EditBillingAddressPage() {
  return (
    <div className="max-w-3xl text-[#0B3C5D]">

      {/* Title */}
      <h1 className="text-4xl font-semibold mb-10">
        Billing address
      </h1>

      <form className="space-y-7">

        {/* First + Last Name */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          <Field label="First name" required defaultValue="test" />
          <Field label="Last name" required defaultValue="test" />
        </div>

        {/* Company */}
        <Field label="Company name" required defaultValue="test" />

        {/* Country */}
        <div>
          <label className="block text-[11px] uppercase tracking-wide mb-1">
            Country / Region <span className="text-red-500">*</span>
          </label>
          <p className="font-medium">United States (US)</p>
        </div>

        {/* Street */}
        <Field label="Street address" required defaultValue="test" />
        <input
          placeholder="Apartment, suite, unit, etc. (optional)"
          className="w-full rounded border border-gray-300 px-4 py-3 text-sm focus:outline-none focus:ring-1 focus:ring-blue-500"
        />

        {/* City */}
        <Field label="Town / City" required defaultValue="asfd" />

        {/* State */}
        <div>
          <label className="block text-[11px] uppercase tracking-wide mb-1">
            State <span className="text-red-500">*</span>
          </label>
          <select className="w-full rounded border border-gray-400 px-4 py-3 text-sm bg-white">
            <option>Arkansas</option>
          </select>
        </div>

        {/* Zip */}
        <Field label="ZIP code" required defaultValue="25895663" />

        {/* Phone */}
        <Field label="Phone (optional)" defaultValue="85998569856" />

        {/* Email */}
        <Field label="Email address" required defaultValue="luck2026@yopmail.com" />

        {/* Button */}
        <button
          type="submit"
          className="mt-4 rounded bg-[#E5EDF4] px-6 py-3 text-xs font-semibold uppercase tracking-wide hover:bg-[#D7E6F2] transition"
        >
          Save address
        </button>

      </form>
    </div>
  );
}

/* Reusable Field */
function Field({
  label,
  required,
  defaultValue,
}: {
  label: string;
  required?: boolean;
  defaultValue?: string;
}) {
  return (
    <div>
      <label className="block text-[11px] uppercase tracking-wide mb-1">
        {label} {required && <span className="text-red-500">*</span>}
      </label>

      <input
        defaultValue={defaultValue}
        className="w-full rounded border border-gray-300 px-4 py-3 text-sm focus:outline-none focus:ring-1 focus:ring-blue-500"
      />
    </div>
  );
}
