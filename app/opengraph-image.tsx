import { ImageResponse } from "next/og";
import { ICON_BACKGROUND, MARK_URI } from "@/lib/brand-icon";

export const alt = "Deen o Ibadat — Free, ad-free Ramadan and Quran companion";
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";

/** Social preview card (1200x630) for WhatsApp, X, LinkedIn, and Facebook shares. */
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
          padding: "64px 76px",
          background: `radial-gradient(circle at 82% 28%, #222b42 0%, ${ICON_BACKGROUND} 68%)`,
          color: "#f6efe1",
          fontFamily: "sans-serif",
        }}
      >
        <div style={{ display: "flex", alignItems: "center", gap: "18px" }}>
          <div
            style={{
              width: "68px",
              height: "68px",
              borderRadius: "20px",
              border: "1.5px solid rgba(226,176,74,0.45)",
              background: "rgba(226,176,74,0.1)",
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
            }}
          >
            {/* eslint-disable-next-line @next/next/no-img-element -- ImageResponse renders plain <img> */}
            <img src={MARK_URI} width={46} height={46} alt="" />
          </div>
          <div style={{ display: "flex", flexDirection: "column" }}>
            <span
              style={{
                fontSize: "16px",
                fontWeight: 700,
                letterSpacing: "0.24em",
                textTransform: "uppercase",
                color: "#e2b04a",
              }}
            >
              Ramadan &amp; Quran Companion
            </span>
            <span style={{ fontSize: "20px", color: "#a7abb8", marginTop: "4px" }}>Team MindForge</span>
          </div>
        </div>

        <div style={{ display: "flex", flexDirection: "column", maxWidth: "960px" }}>
          <div
            style={{
              fontSize: "74px",
              fontWeight: 700,
              lineHeight: 1.08,
              color: "#fff8e8",
              letterSpacing: "-0.02em",
            }}
          >
            Deen o Ibadat
          </div>
          <div
            style={{
              fontSize: "30px",
              lineHeight: 1.42,
              color: "#d9d4c7",
              marginTop: "18px",
            }}
          >
            Understand tonight&apos;s Taraweeh recitation, read the Mushaf with word meanings &amp; tafsir, share
            community Iftar, and ask volunteer teachers.
          </div>
        </div>

        <div style={{ display: "flex", alignItems: "center", gap: "14px" }}>
          {["6 Mushaf Layouts", "Tonight's Taraweeh", "30-Day Sehri & Iftar", "Free · Ad-Free · Private"].map((pill) => (
            <div
              key={pill}
              style={{
                padding: "10px 20px",
                borderRadius: "999px",
                border: "1px solid rgba(226,176,74,0.38)",
                background: "rgba(255,255,255,0.05)",
                fontSize: "18px",
                fontWeight: 600,
                color: "#f6dc97",
              }}
            >
              {pill}
            </div>
          ))}
        </div>
      </div>
    ),
    { ...size },
  );
}
