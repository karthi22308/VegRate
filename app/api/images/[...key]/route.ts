import { NextResponse, type NextRequest } from "next/server";
import { getBlobStore } from "@/src/lib/server/blobStore";

export async function GET(
  _request: NextRequest,
  context: { params: Promise<{ key: string[] }> }
) {
  const { key } = await context.params;
  if (!Array.isArray(key) || key.length !== 2 || key[0] !== "product-images") {
    return NextResponse.json({ error: "Image not found." }, { status: 404 });
  }

  const filename = key[1];
  if (!filename || !/^[a-zA-Z0-9._-]+$/.test(filename) || filename.includes("..")) {
    return NextResponse.json({ error: "Invalid image path." }, { status: 400 });
  }

  try {
    const store = getBlobStore();
    const result = await store.readBinary(`product-images/${filename}`);
    if (!result) {
      return NextResponse.json({ error: "Image not found." }, { status: 404 });
    }

    return new NextResponse(new Uint8Array(result.buffer), {
      status: 200,
      headers: {
        "Content-Type": result.contentType,
        "Cache-Control": "public, max-age=86400, stale-while-revalidate=604800",
        "X-Content-Type-Options": "nosniff",
      },
    });
  } catch (err) {
    console.error("Failed to stream product image:", err);
    return NextResponse.json(
      { error: "Unable to load product image." },
      { status: 500 }
    );
  }
}
