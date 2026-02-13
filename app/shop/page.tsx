import Link from "next/link";
import { fetchProducts } from "@/lib/products";
import { fetchCategories, CATEGORY_FALLBACK, getCategoryImage, sortCategories } from "@/lib/categories";
import ShopProductGrid from "@/components/shop/ShopProductGrid";

const FALLBACK_IMAGE = "/images/shop/96-Well-PCR-Plate-1-scaled.jpg";

const fallbackProducts = [
  {
    id: 1,
    title: "10 mL Tube with Cap Non-Sterile",
    image: "/images/shop/10-mL-Tube-with-Cap-Non-Sterile-Case-of-2000.png",
    price: 125.00,
    originalPrice: 165.00,
    category: "LABORATORY SUPPLIES"
  },
  {
    id: 2,
    title: "1000 µL Tecan Tips Non-Sterile",
    image: "/images/shop/1000-uL-Tecan-Tips-Non-Sterile-Non-Filtered-Box-of-2x96-1.png",
    price: 89.50,
    originalPrice: 125.00,
    category: "PIPETTE TIPS"
  },
  {
    id: 3,
    title: "1000 µL Tecan Tips Non-Sterile",
    image: "/images/shop/1000-uL-Tecan-Tips-Non-Sterile-Non-Filtered-Box-of-2x96-2.png",
    price: 89.50,
    originalPrice: 125.00,
    category: "PIPETTE TIPS"
  },
  {
    id: 4,
    title: "2 mL Centrifuge Tube",
    image: "/images/shop/2-mL-Centrifuge-Tube-Box-of-500-2.png",
    price: 95.00,
    originalPrice: 130.00,
    category: "CENTRIFUGE TUBES"
  },
  {
    id: 5,
    title: "Lab Essentials Kit",
    image: "/images/shop/2.png",
    price: 299.99,
    originalPrice: 399.99,
    category: "LABORATORY SUPPLIES"
  },
  {
    id: 6,
    title: "25 mL Reagent Reservoir Sterile",
    image: "/images/shop/25-mL-Reagent-Reservoir-Sterile-Case-of-200-scaled.jpg",
    price: 185.00,
    originalPrice: 250.00,
    category: "REAGENT SUPPLIES"
  },
  {
    id: 7,
    title: "25 mL Reagent Reservoir Sterile",
    image: "/images/shop/25-mL-Reagent-Reservoir-Sterile-Case-of-200_-scaled.jpg",
    price: 185.00,
    originalPrice: 250.00,
    category: "REAGENT SUPPLIES"
  },
  {
    id: 8,
    title: "384 PCR Plate",
    image: "/images/shop/384-PCR-Plate.png",
    price: 225.00,
    originalPrice: 300.00,
    category: "PCR PLATES"
  },
  {
    id: 9,
    title: "384-Well PCR Plates",
    image: "/images/shop/384-Well-PCR-Plates-2-scaled.jpg",
    price: 230.00,
    originalPrice: 310.00,
    category: "PCR PLATES"
  },
  {
    id: 10,
    title: "384-Well PCR Plates",
    image: "/images/shop/384-Well-PCR-Plates-3-scaled.jpg",
    price: 230.00,
    originalPrice: 310.00,
    category: "PCR PLATES"
  },
  {
    id: 11,
    title: "384-Well PCR Plates",
    image: "/images/shop/384-Well-PCR-Plates-4-scaled.jpg",
    price: 230.00,
    originalPrice: 310.00,
    category: "PCR PLATES"
  },
  {
    id: 12,
    title: "384-Well PCR Plates",
    image: "/images/shop/384-Well-PCR-Plates-5-scaled.jpg",
    price: 230.00,
    originalPrice: 310.00,
    category: "PCR PLATES"
  },
  {
    id: 13,
    title: "384-Well PCR Plates",
    image: "/images/shop/384-Well-PCR-Plates-6-scaled.jpg",
    price: 230.00,
    originalPrice: 310.00,
    category: "PCR PLATES"
  },
  {
    id: 14,
    title: "384-Well PCR Plates",
    image: "/images/shop/384-Well-PCR-Plates-scaled.jpg",
    price: 230.00,
    originalPrice: 310.00,
    category: "PCR PLATES"
  },
  {
    id: 15,
    title: "4 mL CS Tube",
    image: "/images/shop/4-mL-CS-Tub-Pack-of-100.png",
    price: 110.00,
    originalPrice: 150.00,
    category: "CENTRIFUGE TUBES"
  },
  {
    id: 16,
    title: "4 mL Tube No Additive",
    image: "/images/shop/4-mL-Tube-No-Additive-Pack-of-400.png",
    price: 165.00,
    originalPrice: 220.00,
    category: "CENTRIFUGE TUBES"
  },
  {
    id: 17,
    title: "96-Well PCR Plate",
    image: "/images/shop/96-Well-PCR-Plate-1-scaled.jpg",
    price: 155.00,
    originalPrice: 210.00,
    category: "PCR PLATES"
  },
  {
    id: 18,
    title: "96-Well PCR Plate",
    image: "/images/shop/96-Well-PCR-Plate-2-scaled.jpg",
    price: 155.00,
    originalPrice: 210.00,
    category: "PCR PLATES"
  },
  {
    id: 19,
    title: "96-Well PCR Plate",
    image: "/images/shop/96-Well-PCR-Plate-3-scaled.jpg",
    price: 155.00,
    originalPrice: 210.00,
    category: "PCR PLATES"
  },
  {
    id: 20,
    title: "96-Well PCR Plate",
    image: "/images/shop/96-Well-PCR-Plate-4-scaled.jpg",
    price: 155.00,
    originalPrice: 210.00,
    category: "PCR PLATES"
  },
  {
    id: 21,
    title: "96-Well PCR Plate",
    image: "/images/shop/96-Well-PCR-Plate-5-scaled.jpg",
    price: 155.00,
    originalPrice: 210.00,
    category: "PCR PLATES"
  },
  {
    id: 22,
    title: "96-Well PCR Plate",
    image: "/images/shop/96-Well-PCR-Plate-6-scaled.jpg",
    price: 155.00,
    originalPrice: 210.00,
    category: "PCR PLATES"
  },
  {
    id: 23,
    title: "96-Well PCR Plate",
    image: "/images/shop/96-Well-PCR-Plate-8-scaled.jpg",
    price: 155.00,
    originalPrice: 210.00,
    category: "PCR PLATES"
  },
  {
    id: 24,
    title: "96-Well PCR Plate",
    image: "/images/shop/96-Well-PCR-Plate-9-scaled.jpg",
    price: 155.00,
    originalPrice: 210.00,
    category: "PCR PLATES"
  },
  {
    id: 25,
    title: "96-Well PCR Plate",
    image: "/images/shop/96-Well-PCR-Plate-scaled.jpg",
    price: 155.00,
    originalPrice: 210.00,
    category: "PCR PLATES"
  },
  {
    id: 26,
    title: "96-Well PCR Plate",
    image: "/images/shop/96-Well-PCR-Plate7-scaled.jpg",
    price: 155.00,
    originalPrice: 210.00,
    category: "PCR PLATES"
  },
  {
    id: 27,
    title: "ABR Quadraplex Front",
    image: "/images/shop/ABR-Quadraplex-Front.png",
    price: 1250.00,
    originalPrice: 1650.00,
    category: "DIAGNOSTIC SYSTEMS"
  },
  {
    id: 28,
    title: "ABR Quadraplex Inside",
    image: "/images/shop/ABR-Quadraplex-Inside.png",
    price: 1250.00,
    originalPrice: 1650.00,
    category: "DIAGNOSTIC SYSTEMS"
  },
  {
    id: 29,
    title: "ABR Version 2 Quadraplex Front",
    image: "/images/shop/ABR-Version-2-Quadraplex-Front.png",
    price: 1450.00,
    originalPrice: 1899.00,
    category: "DIAGNOSTIC SYSTEMS"
  },
  {
    id: 30,
    title: "ABR Version 2 Quadraplex Inside",
    image: "/images/shop/ABR-Version-2-Quadraplex-Inside.png",
    price: 1450.00,
    originalPrice: 1899.00,
    category: "DIAGNOSTIC SYSTEMS"
  },
  {
    id: 31,
    title: "Alcohol Pads",
    image: "/images/shop/Alcohol-pads.png",
    price: 45.99,
    originalPrice: 60.00,
    category: "SPECIMEN COLLECTION SUPPLIES"
  },
  {
    id: 32,
    title: "Aimes Media Swab Kit",
    image: "/images/shop/amies-media-for-website-1.jpg",
    price: 150.00,
    originalPrice: 199.99,
    category: "SPECIMEN COLLECTION SUPPLIES"
  },
];

export default async function ShopPage() {
  const [{ items, total }, categories] = await Promise.all([
    fetchProducts(),
    fetchCategories(),
  ]);
  const mappedProducts = items.map((item) => {
    const price = Number(item.price ?? 0);
    const comparePrice = item.compare_price ? Number(item.compare_price) : 0;
    return {
      id: item.id,
      title: item.name,
      image: item.primary_image?.image_url || FALLBACK_IMAGE,
      price,
      originalPrice: comparePrice,
      category: item.category_name || "",
    };
  });
  const products = mappedProducts.length ? mappedProducts : fallbackProducts;
  const visibleCount = products.length;
  const totalCount = mappedProducts.length ? total || visibleCount : visibleCount;
  const sortedCategories = sortCategories(categories.length ? categories : CATEGORY_FALLBACK);

  return (
    <main className="min-h-screen bg-white">
      {/* Header Section */}
      <div className="bg-[#f8fafd] py-20 border-b border-gray-100">
        <div className="max-w-[1400px] mx-auto px-6">
          <h1 className="text-[48px] font-bold text-[#0b2e59]">Products</h1>
          <p className="text-[#0b2e59]/60 text-lg mt-2">High-quality laboratory and specimen collection supplies.</p>
        </div>
      </div>

      {/* Product Grid Section */}
      <div className="max-w-[1400px] mx-auto px-6 py-12">
        <div className="mb-12">
          <div className="flex items-center justify-between gap-6 flex-wrap">
            <h2 className="text-2xl font-bold text-[#0b2e59]">Shop by Category</h2>
            <Link href="/shop" className="text-sm font-semibold text-[#0b76d1] hover:text-[#0b2e59]">
              View all products
            </Link>
          </div>
          <div className="mt-6 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 xl:grid-cols-7 gap-4">
            {sortedCategories.map((category) => {
              const href =
                category.slug === "quality-control"
                  ? "/quality-control"
                  : `/product-category/${category.slug}/`;
              return (
              <Link
                key={category.slug}
                href={href}
                className="group rounded-xl border border-gray-100 bg-white p-4 shadow-sm transition hover:-translate-y-1 hover:shadow-md"
              >
                <div className="flex items-center gap-4">
                  <div
                    className="h-12 w-12 rounded-lg bg-gray-50 bg-cover bg-center"
                    style={{ backgroundImage: `url(${getCategoryImage(category.slug, category.icon)})` }}
                  />
                  <div>
                    <p className="text-sm font-semibold text-[#0b2e59]">{category.name}</p>
                    <span className="text-xs text-gray-500">Browse products</span>
                  </div>
                </div>
              </Link>
              );
            })}
          </div>
        </div>
        <div className="mb-8">
          <h2 className="text-xl font-bold text-gray-800">
            SHOWING 1-{visibleCount} OF {totalCount} RESULTS
          </h2>
        </div>
        
        <ShopProductGrid products={products} />
      </div>
    </main>
  );
}
