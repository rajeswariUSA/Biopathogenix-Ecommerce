export default function AddPaymentMethodPage() {
  return (
    <div className="space-y-8 max-w-4xl">

      {/* Payment Type */}
      <div className="flex items-center justify-between">
        <label className="flex items-center gap-3 text-[#0B3C5D] text-sm">
          <input
            type="radio"
            defaultChecked
            className="h-4 w-4 accent-blue-600"
          />
          Card
        </label>

        {/* Card Icon Placeholder */}
        <div className="h-6 w-10 rounded bg-gray-200" />
      </div>

      {/* Card Form */}
      <div className="rounded border border-[#E6EEF5] bg-white p-6 space-y-6">

        {/* Row 1 */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">

          {/* Card Number */}
          <div className="md:col-span-1">
            <label className="block text-sm text-[#0B3C5D] mb-2">
              Card number
            </label>
            <input
              type="text"
              placeholder="1234 1234 1234 1234"
              className="w-full rounded border border-gray-300 px-4 py-3 focus:outline-none focus:ring-1 focus:ring-blue-500"
            />
          </div>

          {/* Expiry */}
          <div>
            <label className="block text-sm text-[#0B3C5D] mb-2">
              Expiration date
            </label>
            <input
              type="text"
              placeholder="MM / YY"
              className="w-full rounded border border-gray-300 px-4 py-3 focus:outline-none focus:ring-1 focus:ring-blue-500"
            />
          </div>

          {/* CVC */}
<div>
  <label className="block text-sm text-[#0B3C5D] mb-2">
    Security code
  </label>

  <div className="relative">

    {/* Input */}
    <input
      type="text"
      inputMode="numeric"
      placeholder="CVC"
      className="
        w-full rounded border border-gray-300 
        px-4 py-3 pr-14 text-left
        focus:outline-none focus:ring-1 focus:ring-blue-500
      "
    />

    {/* Icon Container */}
    <div className="pointer-events-none absolute inset-y-0 right-3 flex items-center">

      <svg
        width="30"
        height="20"
        viewBox="0 0 30 20"
        fill="currentColor"
        className="text-gray-400 opacity-80"
        aria-hidden="true"
      >
        <path
          fillRule="evenodd"
          clipRule="evenodd"
          d="M25 1.5H4C2.62 1.5 1.5 2.62 1.5 4V16C1.5 17.38 2.62 18.5 4 18.5H25C26.38 18.5 27.5 17.38 27.5 16V4C27.5 2.62 26.38 1.5 25 1.5ZM4 0H25C27.21 0 29 1.79 29 4V16C29 18.21 27.21 20 25 20H4C1.79 20 0 18.21 0 16V4C0 1.79 1.79 0 4 0Z"
        />
        <rect x="2" y="5" width="26" height="2" />
        <path d="M21 14h5v2h-5z" />
      </svg>

    </div>

  </div>
</div>


        </div>

        {/* Row 2 */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">

          {/* Country */}
          <div>
            <label className="block text-sm text-[#0B3C5D] mb-2">
              Country
            </label>
            <select
              className="w-full rounded border border-gray-300 px-4 py-3 bg-white focus:outline-none focus:ring-1 focus:ring-blue-500"
            >
              <option>United States</option>
              <option>India</option>
              <option>United Kingdom</option>
            </select>
          </div>

          {/* ZIP */}
          <div>
            <label className="block text-sm text-[#0B3C5D] mb-2">
              ZIP code
            </label>
            <input
              type="text"
              placeholder="12345"
              className="w-full rounded border border-gray-300 px-4 py-3 focus:outline-none focus:ring-1 focus:ring-blue-500"
            />
          </div>

        </div>

        {/* Disclaimer */}
        <p className="text-sm text-gray-600">
          By providing your card information, you allow BioPathogenix to charge your card
          for future payments in accordance with their terms.
        </p>

      </div>

      {/* Submit Button */}
      <button
        className="inline-flex items-center rounded bg-[#1185C8] px-8 py-3 text-sm font-semibold uppercase tracking-wide text-white hover:bg-[#0E6FA8] transition"
      >
        Add Payment Method
      </button>

    </div>
  );
}
