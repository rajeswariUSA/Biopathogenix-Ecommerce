import Link from "next/link";

export default function EditAddressPage() {
  return (
    <div className="text-[#0B3C5D]">

      {/* Info Line */}
      <p className="text-sm mb-16">
        The following addresses will be used on the checkout page by default.
      </p>

      {/* Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-x-28">

        {/* Billing */}
        <div>
          <h2 className="text-[44px] leading-tight font-semibold mb-6">
            Billing address
          </h2>

          <Link
            href="/my-account/edit-address/billing"
            className="block text-sm text-blue-600 mb-6 hover:underline text-center md:text-left"
          >
            Edit Billing address
          </Link>

          <div className="italic leading-7">
            <p>test test</p>
            <p>test</p>
            <p>test</p>
            <p>asfd, AR 25895663</p>
          </div>
        </div>

        {/* Shipping */}
        <div>
          <h2 className="text-[44px] leading-tight font-semibold mb-6">
            Shipping address
          </h2>

          <Link
            href="/my-account/edit-address/shipping"
            className="block text-sm text-blue-600 mb-6 hover:underline text-right"
          >
            Add Shipping address
          </Link>

          <p className="italic leading-7">
            You have not set up this type of address yet.
          </p>
        </div>

      </div>
    </div>
  );
}
