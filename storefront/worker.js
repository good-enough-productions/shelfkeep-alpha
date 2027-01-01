/**
 * ShelfKeep Storefront Worker (Separate from Free Browser App)
 * Keeps shelfkeep-alpha strictly connect-src 'none' while handling
 * paid Stripe Checkout sessions and private R2 intake lifecycle rules.
 */

function jsonResponse(body, status, headers = {}) {
  return new Response(JSON.stringify(body), {
    status,
    headers: {
      "Content-Type": "application/json",
      "Cache-Control": "no-store",
      ...headers,
    },
  });
}

function isAllowedRedirect(value, allowedOrigin) {
  if (typeof value !== "string" || !value) return false;
  try {
    const parsed = new URL(value);
    if (allowedOrigin) return parsed.origin === allowedOrigin;
    return parsed.protocol === "https:";
  } catch {
    return false;
  }
}

export default {
  async fetch(request, env) {
    const url = new URL(request.url);
    const reqOrigin = request.headers.get("Origin");
    const allowedOrigin = env.ALLOWED_ORIGIN || "";
    const corsHeaders = {};
    if (allowedOrigin && reqOrigin === allowedOrigin) {
      corsHeaders["Access-Control-Allow-Origin"] = allowedOrigin;
      corsHeaders["Access-Control-Allow-Methods"] = "GET, POST, OPTIONS";
      corsHeaders["Access-Control-Allow-Headers"] = "Content-Type, Authorization";
      corsHeaders["Vary"] = "Origin";
    }

    if (request.method === "OPTIONS") {
      return new Response(null, { status: 204, headers: corsHeaders });
    }

    try {
      if (url.pathname === "/api/health" && request.method === "GET") {
        return jsonResponse({ ok: true, service: "shelfkeep-storefront" }, 200, corsHeaders);
      }

      if (url.pathname === "/api/checkout" && request.method === "POST") {
        if (!env.STRIPE_SECRET_KEY) {
          return jsonResponse({ error: "Stripe configuration missing" }, 503, corsHeaders);
        }

        const { tier, quantity = 1, referralCode, successUrl, cancelUrl } = await request.json();
        if (!isAllowedRedirect(successUrl, allowedOrigin) || !isAllowedRedirect(cancelUrl, allowedOrigin)) {
          return jsonResponse({ error: "Invalid redirect URL" }, 400, corsHeaders);
        }

        let unitAmount = 0;
        let name = "";
        switch (tier) {
          case "standard":
            unitAmount = 999;
            name = "ShelfKeep Standard Album";
            break;
          case "twin":
            unitAmount = 4900;
            name = "ShelfKeep True Physical Twin Deposit";
            break;
          case "restoration": {
            const clampedQty = Math.min(500, Math.max(1, Math.floor(Number(quantity) || 1)));
            unitAmount = 500 * clampedQty;
            name = `Photo Restoration (${clampedQty} photos)`;
            break;
          }
          default:
            return jsonResponse({ error: "Invalid tier" }, 400, corsHeaders);
        }

        const normalizedRef = typeof referralCode === "string" ? referralCode.trim().toUpperCase() : "";
        const validRef = /^[A-Z0-9-]{4,24}$/.test(normalizedRef);
        if (validRef) {
          unitAmount = Math.max(50, unitAmount - 1000); // $10 off, floor $0.50
        }

        const stripeResponse = await fetch("https://api.stripe.com/v1/checkout/sessions", {
          method: "POST",
          headers: {
            Authorization: `Bearer ${env.STRIPE_SECRET_KEY}`,
            "Content-Type": "application/x-www-form-urlencoded",
          },
          body: new URLSearchParams({
            "payment_method_types[]": "card",
            "line_items[0][price_data][currency]": "usd",
            "line_items[0][price_data][product_data][name]": name,
            "line_items[0][price_data][unit_amount]": String(unitAmount),
            "line_items[0][quantity]": "1",
            mode: "payment",
            success_url: successUrl,
            cancel_url: cancelUrl,
            "metadata[referral_code]": validRef ? normalizedRef : "none",
            "metadata[tier]": tier,
          }),
        });

        const session = await stripeResponse.json();
        if (!stripeResponse.ok) {
          return jsonResponse(
            { error: session?.error?.message || "Stripe session creation failed" },
            stripeResponse.status >= 400 ? stripeResponse.status : 502,
            corsHeaders,
          );
        }
        return jsonResponse({ id: session.id, url: session.url }, 200, corsHeaders);
      }

      if (url.pathname === "/api/upload-intent" && request.method === "POST") {
        // Explicit 501 until R2 presigned-URL signing credentials are provisioned.
        return jsonResponse(
          {
            error: "R2 presigned upload URL signing keys are not yet configured.",
            retentionPolicy: "14-day post-approval auto-delete under orders/ prefix",
          },
          501,
          corsHeaders,
        );
      }

      return jsonResponse({ error: "Not Found" }, 404, corsHeaders);
    } catch (err) {
      return jsonResponse({ error: String(err?.message || err) }, 500, corsHeaders);
    }
  },
};
