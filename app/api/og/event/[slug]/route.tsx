import { ImageResponse } from "@vercel/og";
import { db } from "@/lib/db";
import { fmtDateLong, fmtTime } from "@/lib/format";
import { CATEGORY_META, categoryFromString } from "@/lib/categories";

export const runtime = "nodejs";

export async function GET(
  _req: Request,
  ctx: { params: Promise<{ slug: string }> }
) {
  const { slug } = await ctx.params;
  const event = await db.event.findUnique({ where: { slug } });
  if (!event) return new Response("Not found", { status: 404 });

  const meta = CATEGORY_META[categoryFromString(event.category)];

  return new ImageResponse(
    (
      <div
        style={{
          height: "100%",
          width: "100%",
          background: "#faf6ee",
          color: "#15171c",
          display: "flex",
          flexDirection: "column",
          padding: 72,
          fontFamily: "Georgia, serif",
        }}
      >
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
          <div style={{ display: "flex", alignItems: "center", gap: 12 }}>
            <div
              style={{
                width: 36,
                height: 36,
                border: "1.5px solid #15171c",
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
                fontSize: 18,
              }}
            >
              F·B
            </div>
            <div style={{ display: "flex", flexDirection: "column" }}>
              <div style={{ fontSize: 18 }}>Family Business Club</div>
              <div style={{ fontSize: 12, letterSpacing: 3, textTransform: "uppercase", color: "#5b5d63" }}>
                Columbia Business School
              </div>
            </div>
          </div>
          <div
            style={{
              fontSize: 12,
              letterSpacing: 3,
              textTransform: "uppercase",
              color: "#7a233d",
            }}
          >
            {meta.label}
          </div>
        </div>

        <div style={{ display: "flex", flexDirection: "column", marginTop: "auto" }}>
          <div
            style={{
              fontSize: event.title.length > 60 ? 56 : 72,
              lineHeight: 1.05,
              letterSpacing: -1.5,
              maxWidth: 1000,
            }}
          >
            {event.title}
          </div>
          <div style={{ display: "flex", marginTop: 32, gap: 32, fontSize: 22, color: "#5b5d63" }}>
            <div>{fmtDateLong(event.startsAt)}</div>
            <div>·</div>
            <div>{fmtTime(event.startsAt)}</div>
            {event.location && <div>·</div>}
            {event.location && <div>{event.location}</div>}
          </div>
        </div>
      </div>
    ),
    {
      width: 1200,
      height: 630,
    }
  );
}
