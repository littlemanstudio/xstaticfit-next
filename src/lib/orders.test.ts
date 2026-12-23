import assert from "node:assert/strict";
import { mock, test } from "node:test";
import Stripe from "stripe";

const env = process.env as Record<string, string | undefined>;
env.STRIPE_SECRET_KEY = "sk_test_x";
env.STRIPE_WEBHOOK_SECRET = "whsec_x";
env.RESEND_API_KEY = "x";

const session = {
  id: "cs_test_1",
  amount_total: 8000,
  currency: "usd",
  payment_intent: "pi_1",
  payment_status: "paid",
  metadata: {},
  customer_details: { name: "Ana", email: "ana@example.com" },
  line_items: { data: [{ quantity: 2, description: "Grips" }] },
};

mock.module("next/server", {
  namedExports: { NextRequest: Request, NextResponse: Response, after: () => {} },
});
const stripe = new Stripe("sk_test_x");
stripe.checkout.sessions.retrieve = (async () => session) as never;
mock.module("./stripe", { namedExports: { getStripe: () => stripe } });
mock.module("./adminAuth", { namedExports: { ADMIN_COOKIE: "a", verifyAdminToken: () => true } });

type Sent = { key: string | null; to: string };

async function deliver(statusFor: (to: string) => number) {
  const sent: Sent[] = [];
  mock.method(globalThis, "fetch", async (_url: string, init: RequestInit) => {
    const { to } = JSON.parse(String(init.body));
    sent.push({ key: new Headers(init.headers).get("Idempotency-Key"), to });
    return new Response("{}", { status: statusFor(to) });
  });
  const { POST } = await import("../app/api/webhook/route");
  const payload = JSON.stringify({ id: "evt_1", object: "event", type: "checkout.session.completed", data: { object: { id: session.id } } });
  const signature = stripe.webhooks.generateTestHeaderString({ payload, secret: "whsec_x" });
  const res = await POST(new Request("http://x", { method: "POST", body: payload, headers: { "stripe-signature": signature } }) as never);
  return { status: res.status, sent };
}

test("both order emails go out with their own idempotency key", async () => {
  const { status, sent } = await deliver(() => 200);
  assert.equal(status, 200);
  assert.deepEqual(sent.map((s) => s.key), ["order-owner-cs_test_1", "order-customer-cs_test_1"]);
});

test("a failed order email asks Stripe to retry, and still tries the other email", async () => {
  const owner = await deliver((to) => (to === "ana@example.com" ? 200 : 500));
  assert.equal(owner.status, 500);
  assert.equal(owner.sent.length, 2);
  assert.equal((await deliver((to) => (to === "ana@example.com" ? 500 : 200))).status, 500);
});

test("a rejected customer address does not retry forever", async () => {
  for (const code of [400, 422]) {
    assert.equal((await deliver((to) => (to === "ana@example.com" ? code : 200))).status, 200);
  }
});

test("two lines of the same product both leave stock", async () => {
  let saved = "xstatic-carbon-grips=10,1,0,5";
  stripe.products.list = (() => [{ id: "prod_1", metadata: { xf_inventory: "1", data: saved } }]) as never;
  stripe.products.update = (async (_id: string, p: { metadata: { data: string } }) => void (saved = p.metadata.data)) as never;
  const { decrementOnShip } = await import("./inventory");
  const { getProduct } = await import("./products");
  const name = getProduct("xstatic-carbon-grips")!.name;
  await decrementOnShip([{ name, qty: 2 }, { name, qty: 3 }]);
  assert.equal(saved, "xstatic-carbon-grips=5,1,0,5");
});

async function ship(fail: "status" | "stock" | null) {
  let stockWrites = 0;
  const { getProduct } = await import("./products");
  session.line_items.data[0].description = getProduct("xstatic-carbon-grips")!.name;
  mock.method(globalThis, "fetch", async () => new Response("{}"));
  stripe.checkout.sessions.update = (async () => {
    if (fail === "status") throw new Error("down");
  }) as never;
  stripe.products.list = (() => [{ id: "prod_1", metadata: { xf_inventory: "1", data: "xstatic-carbon-grips=10,0,0,5" } }]) as never;
  stripe.products.update = (async () => {
    if (fail === "stock") throw new Error("down");
    stockWrites++;
  }) as never;
  const { POST } = await import("../app/api/admin/ship/route");
  const res = await POST({
    cookies: { get: () => undefined },
    json: async () => ({ sessionId: session.id, tracking: "9400111899223197428490" }),
  } as never);
  return { status: res.status, stockWrites, body: await res.json() };
}

test("shipping takes stock once and warns when a save fails", async () => {
  const fine = await ship(null);
  assert.deepEqual([fine.status, fine.stockWrites, fine.body.warning], [200, 1, undefined]);
  const unsaved = await ship("status");
  assert.equal(unsaved.stockWrites, 0);
  assert.match(unsaved.body.warning, /shipped status/);
  assert.match((await ship("stock")).body.warning, /stock count was not updated/);
});
