import { createHash } from "node:crypto";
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

/**
 * Best-effort client IP. On Vercel, x-forwarded-for is set by the platform and
 * its first entry is the visitor. Only a salted SHA-256 of it is stored.
 */
function senderKeyFor(request: NextRequest): string {
  const forwarded = request.headers.get("x-forwarded-for");
  const ip =
    forwarded?.split(",")[0]?.trim() ||
    request.headers.get("x-real-ip")?.trim() ||
    "unknown";
  return createHash("sha256").update(`itzu-support:${ip}`).digest("hex");
}

export async function POST(request: NextRequest) {
  let body: SupportPayload;
  try {
    body = (await request.json()) as SupportPayload;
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
  if (!supabase) {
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
    p_sender_key: senderKeyFor(request),
  });

  if (error) {
    // PGRST202 / 42883: supabase/phase6_support_rate_limit.sql not applied yet.
    console.error("Support submission failed:", error.code, error.message);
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
