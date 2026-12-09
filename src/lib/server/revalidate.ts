import { revalidatePath } from "next/cache";

export function revalidateStorefrontRoutes(): void {
  const paths = ["/", "/cart", "/checkout", "/track-order"];
  for (const p of paths) {
    try {
      revalidatePath(p);
    } catch {
      // Ignore when invoked outside Next.js request lifecycle (e.g., unit tests).
    }
  }
}
