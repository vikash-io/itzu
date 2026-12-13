import { createHmac } from "node:crypto";
import { NextRequest, NextResponse } from "next/server";
import { createSupabaseServiceRoleClient } from "@/lib/supabase/server";
import { sanitizeMultiline, sanitizeSingleLine } from "@/lib/orders/types";

interface SupportPayload {
  name?: unknown;
  email?: unknown;
  productSlug?: unknown;
  topic?: unknown;
  message?: unknown;
  /** Hidden spam-trap field. Real visitors never see or fill it. */
  website?: unknown;
}

interface SubmitSupportRpcRow {
  request_id: string | null;
  accepted: boolean;
  reason: string;
  retry_after_seconds: number;
}

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const SLUG_PATTERN = /^[a-z0-9-]{1,64}$/;

const MAX_BODY_BYTES = 16 * 1024;

/**
 * The visitor's IP, taken only from headers our hosting platform sets.
 *
 * - On Vercel, x-real-ip is set by the platform and overwrites any value the
 *   client sent, so it can be trusted.
 * - Elsewhere, only the LAST x-forwarded-for entry is used: it is the one
 *   appended by the nearest proxy. Earlier entries are client-controlled.
 * - With neither, every request shares one "unknown" bucket, which errs on
 *   the side of rate-limiting rather than letting traffic through.
 *
 * The client never supplies the IP or the hash; nothing from the request body
 * is used here.
 */
function trustedClientIp(request: NextRequest): string {
  if (process.env.VERCEL) {
    const realIp = request.headers.get("x-real-ip")?.trim();
    if (realIp) return realIp;
  }
  const forwarded = request.headers.get("x-forwarded-for");
  if (forwarded) {
    const parts = forwarded.split(",").map((p) => p.trim()).filter(Boolean);
    const last = parts[parts.length - 1];
    if (last) return last;
  }
  return "unknown";
}

/**
 * 64-char lowercase hex HMAC-SHA-256 of the IP. Keyed with a server secret so
 * the stored value can't be reversed by hashing every possible IPv4 address.
 * Set SUPPORT_SENDER_HASH_SECRET; the service-role key (also server-only) is
 * the fallback so a missing variable doesn't break the form.
 */
function senderKeyFor(request: NextRequest): string | null {
  const secret =
    process.env.SUPPORT_SENDER_HASH_SECRET?.trim() ||
    process.env.SUPABASE_SERVICE_ROLE_KEY?.trim();
  if (!secret) return null;
  return createHmac("sha256", secret)
    .update(`itzu-support:${trustedClientIp(request)}`)
    .digest("hex");
}

export async function POST(request: NextRequest) {
  const declaredLength = Number(request.headers.get("content-length") ?? 0);
  if (declaredLength > MAX_BODY_BYTES) {
    return NextResponse.json(
      { ok: false, error: "Message is too large." },
      { status: 413 }
    );
  }

  let body: SupportPayload;
  try {
    const raw = await request.text();
    if (raw.length > MAX_BODY_BYTES) {
      return NextResponse.json(
        { ok: false, error: "Message is too large." },
        { status: 413 }
      );
    }
    body = JSON.parse(raw) as SupportPayload;
    if (!body || typeof body !== "object" || Array.isArray(body)) throw new Error();
  } catch {
    return NextResponse.json(
      { ok: false, error: "Invalid JSON payload." },
      { status: 400 }
    );
  }

  // Bots that fill every field trip the hidden trap. Pretend success so they
  // don't learn to avoid it, but store nothing.
  if (typeof body.website === "string" && body.website.trim() !== "") {
    return NextResponse.json({ ok: true, persisted: true }, { status: 201 });
  }

  const name = sanitizeSingleLine(body.name, 200);
  const email = sanitizeSingleLine(body.email, 300);
  const rawSlug = sanitizeSingleLine(body.productSlug, 64).toLowerCase();
  const productSlug = SLUG_PATTERN.test(rawSlug) ? rawSlug : "general";
  const topic = sanitizeSingleLine(body.topic, 120) || "General Enquiry";
  const message = sanitizeMultiline(body.message, 2100);

  if (!name || name.length > 120) {
    return NextResponse.json(
      { ok: false, error: "Please provide a valid name (1–120 characters)." },
      { status: 400 }
    );
  }
  if (!email || email.length > 254 || !EMAIL_PATTERN.test(email)) {
    return NextResponse.json(
      { ok: false, error: "Please provide a valid email address." },
      { status: 400 }
    );
  }
  if (!message || message.length > 2000) {
    return NextResponse.json(
      { ok: false, error: "Please provide a valid message (1–2000 characters)." },
      { status: 400 }
    );
  }

  const supabase = createSupabaseServiceRoleClient();
  const senderKey = senderKeyFor(request);
  if (!supabase || !senderKey) {
    return NextResponse.json(
      { ok: false, error: "Support form is not configured on the server." },
      { status: 503 }
    );
  }

  const { data, error } = await supabase.rpc("submit_support_request", {
    p_name: name,
    p_email: email,
    p_product_slug: productSlug,
    p_topic: topic,
    p_message: message,
    p_sender_key: senderKey,
  });

  if (error) {
    console.error("Support submission failed:", error.code, error.message);

    // 22023: the database rejected the input (route validation should catch
    // this first).
    if (error.code === "22023") {
      return NextResponse.json(
        { ok: false, error: "Please check your details and try again." },
        { status: 400 }
      );
    }
    // 55P03: lock_timeout hit under heavy load.
    if (error.code === "55P03") {
      return NextResponse.json(
        { ok: false, error: "We're busy right now. Please try again in a moment." },
        { status: 503, headers: { "Retry-After": "30" } }
      );
    }
    // PGRST202 / 42883: phase6a_support_submit_rpc.sql not applied yet.
    return NextResponse.json(
      {
        ok: false,
        error:
          "We couldn't send your message right now. Please try again in a few minutes.",
      },
      { status: error.code === "PGRST202" || error.code === "42883" ? 503 : 502 }
    );
  }

  const row = (Array.isArray(data) ? data[0] : data) as
    | SubmitSupportRpcRow
    | undefined;

  if (!row) {
    return NextResponse.json(
      { ok: false, error: "Unexpected response from the support service." },
      { status: 502 }
    );
  }

  if (!row.accepted) {
    const retryAfter = Math.max(60, row.retry_after_seconds || 600);
    return NextResponse.json(
      {
        ok: false,
        error: `You've sent several messages recently. Please wait about ${Math.ceil(
          retryAfter / 60
        )} minutes and try again.`,
      },
      { status: 429, headers: { "Retry-After": String(retryAfter) } }
    );
  }

  return NextResponse.json({ ok: true, persisted: true }, { status: 201 });
}
