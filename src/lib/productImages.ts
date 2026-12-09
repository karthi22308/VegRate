const PRODUCT_IMAGE_MAP: Record<string, string> = {
  "VR-001": "/images/products/vr-001.jpg",
  "VR-002": "/images/products/vr-002.jpg",
  "VR-003": "/images/products/vr-003.jpg",
  "VR-004": "/images/products/vr-004.jpg",
  "VR-005": "/images/products/vr-005.jpg",
  "VR-006": "/images/products/vr-006.jpg",
  "VR-007": "/images/products/vr-007.jpg",
  "VR-008": "/images/products/vr-008.jpg",
  "VR-009": "/images/products/vr-009.jpg",
  "VR-010": "/images/products/vr-010.jpg",
  "VR-011": "/images/products/vr-011.jpg",
  "VR-012": "/images/products/vr-012.jpg",
  "VR-013": "/images/products/vr-013.jpg",
  "VR-014": "/images/products/vr-014.jpg",
  "VR-015": "/images/products/vr-015.svg",
  "VR-016": "/images/products/vr-016.svg",
  "VR-017": "/images/products/vr-017.jpg",
  "VR-018": "/images/products/vr-018.svg",
  "VR-019": "/images/products/vr-019.svg",
  "VR-020": "/images/products/vr-020.svg",
};

const CATEGORY_FALLBACK_MAP: Record<string, string> = {
  "Daily Vegetables": "/images/products/vr-001.jpg",
  "Root Vegetables": "/images/products/vr-007.jpg",
  "Leafy Vegetables": "/images/products/vr-011.jpg",
  Gourds: "/images/products/vr-014.jpg",
  Beans: "/images/products/vr-017.jpg",
  Fruits: "/images/products/vr-020.svg",
};

export const DEFAULT_PRODUCT_IMAGE = "/images/products/default-produce.jpg";

export function getProductImageSrc(
  productId: string,
  category: string,
  explicitImageUrl?: string | null
): string {
  if (explicitImageUrl && explicitImageUrl.trim()) {
    return explicitImageUrl.trim();
  }
  const normalizedId = productId.trim().toUpperCase();
  if (PRODUCT_IMAGE_MAP[normalizedId]) {
    return PRODUCT_IMAGE_MAP[normalizedId];
  }
  return CATEGORY_FALLBACK_MAP[category] ?? DEFAULT_PRODUCT_IMAGE;
}
