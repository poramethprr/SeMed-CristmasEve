import { createHash, timingSafeEqual } from "node:crypto";

// Verifies the Dev-mode admin password on the server so it never ships in the
// client bundle. Set ADMIN_PASSWORD in .env.local / Vercel (server-only var).
const digest = (s: string) => createHash("sha256").update(s).digest();

export async function POST(req: Request) {
  // Default password is built in; ADMIN_PASSWORD (if set) overrides it.
  // This code only runs on the server, so it is never sent to the browser.
  const expected = process.env.ADMIN_PASSWORD || "SemedAdmin";
  let password = "";
  try {
    password = String((await req.json()).password ?? "");
  } catch {}
  const ok = timingSafeEqual(digest(password), digest(expected));
  if (!ok) {
    // small delay to slow down guessing
    await new Promise((r) => setTimeout(r, 700));
    return Response.json({ ok: false }, { status: 401 });
  }
  return Response.json({ ok: true });
}
