import { ImageResponse } from "next/og";

export const dynamic = "force-static";

export const alt = "VegRate – Tamil Nadu Wholesale Vegetable Prices";
export const size = {
  width: 1200,
  height: 630,
};
export const contentType = "image/png";

export default function OpenGraphImage() {
  return new ImageResponse(
    (
      <div
        style={{
          width: "100%",
          height: "100%",
          display: "flex",
          flexDirection: "column",
          justifyContent: "space-between",
          backgroundColor: "#F8FAF8",
          padding: "64px",
          border: "16px solid #16834A",
        }}
      >
        <div style={{ display: "flex", alignItems: "center", gap: "18px" }}>
          <div
            style={{
              width: "56px",
              height: "56px",
              borderRadius: "14px",
              backgroundColor: "#16834A",
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              color: "#FFFFFF",
              fontSize: "30px",
              fontWeight: 700,
            }}
          >
            V
          </div>
          <div style={{ display: "flex", fontSize: "38px", fontWeight: 700, color: "#202B24" }}>
            Veg<span style={{ color: "#16834A" }}>Rate</span>
          </div>
        </div>

        <div style={{ display: "flex", flexDirection: "column", gap: "18px" }}>
          <div
            style={{
              fontSize: "56px",
              fontWeight: 700,
              color: "#202B24",
              lineHeight: 1.15,
            }}
          >
            Know Today&apos;s Wholesale Vegetable Prices.
          </div>
          <div style={{ fontSize: "28px", color: "#68736B", lineHeight: 1.4 }}>
            Transparent wholesale vegetable market rates across Tamil Nadu for
            traders, hotels, retail shops, and caterers.
          </div>
        </div>

        <div
          style={{
            display: "flex",
            alignItems: "center",
            justifyContent: "space-between",
            borderTop: "2px solid #DDE6DF",
            paddingTop: "24px",
            fontSize: "22px",
            color: "#105C37",
            fontWeight: 600,
          }}
        >
          <span>Tamil Nadu, India</span>
          <span>Information Platform Only</span>
        </div>
      </div>
    ),
    {
      ...size,
    }
  );
}
