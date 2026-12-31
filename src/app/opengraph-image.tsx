import { readFile } from "node:fs/promises";
import { join } from "node:path";
import { ImageResponse } from "next/og";
import { getAmbience } from "@/lib/ambience";
import { profile } from "@/lib/content";
import { siteTitle } from "@/lib/seo";

// The link-preview card (Open Graph / X), shared by the home page and the
// essays: the fm. mark, the name, the role, and the domain on the room's
// daylight backdrop, with the desk on the right. Generated once at build time.
export const alt = siteTitle;
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";

// `desk.png` is a still of the 3D scene (home camera, daylight, transparent
// background) at the size it is drawn here; retake it when the desk changes.
const desk = { width: 720, height: 622, left: 504, top: 30 };

const asset = (name: string) =>
  readFile(join(process.cwd(), "src/assets/share", name));

export default async function Image() {
  const [regular, bold, still] = await Promise.all([
    asset("Geist-Regular.ttf"),
    asset("Geist-Bold.ttf"),
    asset("desk.png"),
  ]);
  const { background, ink, muted } = getAmbience(0);
  return new ImageResponse(
    (
      <div
        style={{
          width: "100%",
          height: "100%",
          display: "flex",
          flexDirection: "column",
          justifyContent: "space-between",
          padding: "64px 72px",
          background,
          color: ink,
          fontFamily: "Geist",
        }}
      >
        <img
          alt=""
          src={`data:image/png;base64,${still.toString("base64")}`}
          width={desk.width}
          height={desk.height}
          style={{ position: "absolute", left: desk.left, top: desk.top }}
        />
        <div
          style={{
            fontSize: 60,
            fontWeight: 700,
            letterSpacing: -4,
            lineHeight: 1,
          }}
        >
          fm.
        </div>
        <div style={{ display: "flex", flexDirection: "column" }}>
          <div
            style={{
              width: 480,
              fontSize: 88,
              fontWeight: 700,
              letterSpacing: -4,
              lineHeight: 1,
            }}
          >
            {profile.name}
          </div>
          <div style={{ fontSize: 30, marginTop: 24 }}>
            {`${profile.role.en} · ${profile.location.en}`}
          </div>
          <div style={{ fontSize: 26, color: muted, marginTop: 8 }}>
            fredymaldonado.com
          </div>
        </div>
      </div>
    ),
    {
      ...size,
      // Passing fonts replaces the built-in one, which only has a regular
      // weight, so both weights are listed.
      fonts: [
        { name: "Geist", data: regular, weight: 400 },
        { name: "Geist", data: bold, weight: 700 },
      ],
    },
  );
}
