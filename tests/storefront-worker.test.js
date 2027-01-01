import test from "node:test";
import assert from "node:assert/strict";
import worker from "../storefront/worker.js";

const BASE = "https://shelfkeep.example";
const ENV = { STRIPE_SECRET_KEY: "sk_test_123", ALLOWED_ORIGIN: "https://app.example" };

test("GET /api/health returns 200", async () => {
  const res = await worker.fetch(new Request(`${BASE}/api/health`), ENV);
  assert.strictEqual(res.status, 200);
  assert.deepStrictEqual(await res.json(), { ok: true, service: "shelfkeep-storefront" });
});

test("OPTIONS returns 204 and strict CORS headers only on matching origin", async () => {
  const res1 = await worker.fetch(
    new Request(`${BASE}/api/checkout`, { method: "OPTIONS", headers: { Origin: "https://app.example" } }),
    ENV,
  );
  assert.strictEqual(res1.status, 204);
  assert.strictEqual(res1.headers.get("Access-Control-Allow-Origin"), "https://app.example");

  const res2 = await worker.fetch(
    new Request(`${BASE}/api/checkout`, { method: "OPTIONS", headers: { Origin: "https://evil.example" } }),
    ENV,
  );
  assert.strictEqual(res2.headers.get("Access-Control-Allow-Origin"), null);
});

test("POST /api/checkout validates secret and redirect URLs", async () => {
  const res1 = await worker.fetch(new Request(`${BASE}/api/checkout`, { method: "POST" }), {});
  assert.strictEqual(res1.status, 503);

  const res2 = await worker.fetch(
    new Request(`${BASE}/api/checkout`, {
      method: "POST",
      body: JSON.stringify({ tier: "standard", successUrl: "https://evil.example/ok", cancelUrl: "https://evil.example/no" }),
    }),
    ENV,
  );
  assert.strictEqual(res2.status, 400);
});

test("POST /api/checkout computes tier pricing, referral credit, and Stripe session", async () => {
  const originalFetch = globalThis.fetch;
  let lastStripeBody = null;
  globalThis.fetch = async (url, init) => {
    if (String(url).includes("api.stripe.com")) {
      lastStripeBody = new URLSearchParams(init.body);
      return new Response(JSON.stringify({ id: "cs_test_123", url: "https://checkout.stripe.com/pay/cs_test_123" }), {
        status: 200,
        headers: { "Content-Type": "application/json" },
      });
    }
    return originalFetch(url, init);
  };

  try {
    const okUrls = { successUrl: "https://app.example/thanks", cancelUrl: "https://app.example/cancel" };
    const cases = [
      { body: { tier: "standard", ...okUrls }, expected: "999" },
      { body: { tier: "twin", ...okUrls }, expected: "4900" },
      { body: { tier: "twin", referralCode: "SAVE10-NOW", ...okUrls }, expected: "3900" },
      { body: { tier: "restoration", quantity: 10, ...okUrls }, expected: "5000" },
      { body: { tier: "standard", referralCode: "SAVE10-NOW", ...okUrls }, expected: "50" },
    ];
    for (const c of cases) {
      const res = await worker.fetch(
        new Request(`${BASE}/api/checkout`, { method: "POST", body: JSON.stringify(c.body) }),
        ENV,
      );
      assert.strictEqual(res.status, 200);
      const data = await res.json();
      assert.strictEqual(data.id, "cs_test_123");
      assert.strictEqual(lastStripeBody.get("line_items[0][price_data][unit_amount]"), c.expected);
    }
  } finally {
    globalThis.fetch = originalFetch;
  }
});

test("POST /api/upload-intent returns 501 with 14-day retention policy note", async () => {
  const res = await worker.fetch(new Request(`${BASE}/api/upload-intent`, { method: "POST" }), ENV);
  const data = await res.json();
  assert.strictEqual(res.status, 501);
  assert.match(data.retentionPolicy, /14-day/);
});
