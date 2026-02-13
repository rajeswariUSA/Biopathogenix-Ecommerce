export default function EditShippingAddressPage() {
  return (
    <div className="max-w-3xl text-[#0B3C5D]">

      {/* Title */}
      <h1 className="text-4xl font-semibold mb-10">
        Shipping address
      </h1>

      <form className="space-y-7">

        {/* First + Last Name */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          <Field label="First name" required />
          <Field label="Last name" required />
        </div>

        {/* Company */}
        <Field label="Company name" required />

        {/* Country */}
        <div>
          <label className="block text-[11px] uppercase tracking-wide mb-1">
            Country / Region <span className="text-red-500">*</span>
          </label>
          <p className="font-medium">United States (US)</p>
        </div>

        {/* Street */}
        <Field
          label="Street address"
          required
          placeholder="House number and street name"
        />

        <input
          placeholder="Apartment, suite, unit, etc. (optional)"
          className="w-full rounded border border-gray-300 px-4 py-3 text-sm focus:outline-none focus:ring-1 focus:ring-blue-500"
        />

        {/* City */}
        <Field label="Town / City" required />

        {/* State */}
        <div>
          <label className="block text-[11px] uppercase tracking-wide mb-1">
            State <span className="text-red-500">*</span>
          </label>

          <select className="w-full rounded border border-gray-400 px-4 py-3 text-sm bg-white">
            <option value="">Select an option...</option>
            <option>Arkansas</option>
            <option>California</option>
            <option>Texas</option>
          </select>
        </div>

        {/* Zip */}
        <Field label="ZIP code" required />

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
  placeholder,
}: {
  label: string;
  required?: boolean;
  placeholder?: string;
}) {
  return (
    <div>
      <label className="block text-[11px] uppercase tracking-wide mb-1">
        {label} {required && <span className="text-red-500">*</span>}
      </label>

      <input
        placeholder={placeholder}
        className="w-full rounded border border-gray-300 px-4 py-3 text-sm focus:outline-none focus:ring-1 focus:ring-blue-500"
      />
    </div>
  );
}
