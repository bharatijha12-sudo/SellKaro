const { describe, it, before, after } = require("node:test");
const assert = require("node:assert/strict");
const http = require("node:http");

const app = require("../src/app");
const { disconnectDatabase } = require("../src/config/database");
const { seedDemoDataIfEmpty, DEMO_PASSWORD } = require("../src/data/seed");

let server;
let baseUrl;

async function reqJson(path, options = {}) {
  const { headers = {}, ...rest } = options;
  const res = await fetch(`${baseUrl}${path}`, {
    ...rest,
    headers: {
      "Content-Type": "application/json",
      ...headers,
    },
  });
  const body = await res.json();
  return { status: res.status, body };
}

describe("SellKaro Full-Stack End-to-End API Workflows", () => {
  let buyerToken;
  let sellerToken;
  let adminToken;
  let createdListingId;
  let createdReportCode;
  let createdOrderCode;
  let createdDisputeCode;

  before(async () => {
    await seedDemoDataIfEmpty();
    await new Promise((resolve) => {
      server = http.createServer(app);
      server.listen(0, "127.0.0.1", () => {
        const { port } = server.address();
        baseUrl = `http://127.0.0.1:${port}`;
        resolve();
      });
    });

    const buyerLogin = await reqJson("/api/auth/login", {
      method: "POST",
      body: JSON.stringify({ email: "buyer@sellkaro.demo", password: DEMO_PASSWORD }),
    });
    assert.equal(buyerLogin.status, 200);
    buyerToken = buyerLogin.body.data.token;

    const sellerLogin = await reqJson("/api/auth/login", {
      method: "POST",
      body: JSON.stringify({ email: "seller@sellkaro.demo", password: DEMO_PASSWORD }),
    });
    assert.equal(sellerLogin.status, 200);
    sellerToken = sellerLogin.body.data.token;

    const adminLogin = await reqJson("/api/auth/login", {
      method: "POST",
      body: JSON.stringify({ email: "admin@sellkaro.demo", password: DEMO_PASSWORD }),
    });
    assert.equal(adminLogin.status, 200);
    adminToken = adminLogin.body.data.token;
  });

  after(async () => {
    if (server) {
      await new Promise((resolve) => server.close(resolve));
    }
    await disconnectDatabase();
  });

  it("supports seeded electronics catalog, OTP, and public seller profile", async () => {
    const listings = await reqJson("/api/listings?type=PRODUCT&limit=20");
    assert.equal(listings.status, 200);
    assert.ok(listings.body.data.items.length >= 10);

    const otpSend = await reqJson("/api/auth/otp/send", {
      method: "POST",
      body: JSON.stringify({ contact: "9876543210", channel: "mobile" }),
    });
    assert.equal(otpSend.status, 200);
    assert.equal(otpSend.body.data.demoCode, "4829");

    const sellerProfile = await reqJson("/api/sellers/usr-seller-01");
    assert.equal(sellerProfile.status, 200);
    assert.equal(sellerProfile.body.data.seller.credentialId, "SK-ID-2204");
  });

  it("completes Seller Listing -> QuickCheck -> Condition Report -> Public Verify -> Order -> Delivery OTP -> Dispute -> Admin Resolution", async () => {
    // 1. Seller creates electronics listing
    const createListing = await reqJson("/api/listings", {
      method: "POST",
      headers: { Authorization: `Bearer ${sellerToken}` },
      body: JSON.stringify({
        title: "Sony Alpha A7 IV Mirrorless Body",
        description: "Clean full-frame mirrorless body with 4,100 shutter actuations.",
        price: 145000,
        type: "PRODUCT",
        status: "ACTIVE",
        category: "Cameras",
        location: "Bengaluru, KA",
        condition: "LIKE_NEW",
        brand: "Sony",
        model: "Alpha A7 IV",
        variant: "Body Only",
        batteryHealth: "NP-FZ100 healthy",
        knownDefects: ["Minor hotshoe paint wear"],
        accessories: ["Original charger", "Strap"],
        images: ["/images/camera-studio.jpg"],
      }),
    });
    assert.equal(createListing.status, 201);
    createdListingId = createListing.body.data.listing.id;

    // 2. Run QuickCheck -> Condition Report + SHA-256 hash
    const qcRes = await reqJson("/api/quickcheck/analyze", {
      method: "POST",
      headers: { Authorization: `Bearer ${sellerToken}` },
      body: JSON.stringify({
        listingId: createdListingId,
        category: "Cameras",
        brand: "Sony",
        model: "Alpha A7 IV",
        condition: "Like New",
        knownDefects: ["Minor hotshoe paint wear"],
        accessories: ["Original charger", "Strap"],
        checklist: [{ id: "c1", label: "Power-on & Shutter", status: "Pass", notes: "Clean" }],
        evidencePhotos: [
          { id: "ev-1", label: "Studio body", url: "/images/camera-studio.jpg" },
        ],
      }),
    });
    assert.equal(qcRes.status, 201);
    createdReportCode = qcRes.body.data.report.reportId;
    assert.ok(createdReportCode.startsWith("SK-R-"));
    assert.ok(qcRes.body.data.report.blockchainProof.reportHash.startsWith("0x"));

    // 3. Public verification lookup
    const verifyRes = await reqJson(`/api/verify/${createdReportCode}`);
    assert.equal(verifyRes.status, 200);
    assert.equal(verifyRes.body.data.verification.reportId, createdReportCode);
    assert.equal(verifyRes.body.data.verification.localHashMatches, true);

    // 4. Buyer adds to wishlist, saves address, places order
    const wishRes = await reqJson("/api/wishlist", {
      method: "POST",
      headers: { Authorization: `Bearer ${buyerToken}` },
      body: JSON.stringify({ listingId: createdListingId }),
    });
    assert.ok(wishRes.status === 200 || wishRes.status === 201);

    const addrRes = await reqJson("/api/addresses", {
      method: "POST",
      headers: { Authorization: `Bearer ${buyerToken}` },
      body: JSON.stringify({
        label: "HSR Layout",
        recipientName: "Aarav Mehta",
        line1: "27th Main Road, Sector 1",
        city: "Bengaluru",
        state: "Karnataka",
        pinCode: "560102",
      }),
    });
    assert.equal(addrRes.status, 201);

    const orderRes = await reqJson("/api/orders", {
      method: "POST",
      headers: { Authorization: `Bearer ${buyerToken}` },
      body: JSON.stringify({
        listingId: createdListingId,
        deliveryAddress: addrRes.body.data.address,
      }),
    });
    assert.equal(orderRes.status, 201);
    createdOrderCode = orderRes.body.data.order.orderId;

    // 5. Seller dispatches order
    const dispatchRes = await reqJson(`/api/orders/${createdOrderCode}/status`, {
      method: "PATCH",
      headers: { Authorization: `Bearer ${sellerToken}` },
      body: JSON.stringify({ status: "IN_TRANSIT" }),
    });
    assert.equal(dispatchRes.status, 200);
    assert.equal(dispatchRes.body.data.order.status, "IN_TRANSIT");

    // 6. Buyer confirms delivery with Demo OTP 4829
    const otpConfirm = await reqJson(`/api/orders/${createdOrderCode}/confirm-delivery`, {
      method: "POST",
      headers: { Authorization: `Bearer ${buyerToken}` },
      body: JSON.stringify({ otp: "4829" }),
    });
    assert.equal(otpConfirm.status, 200);
    assert.equal(otpConfirm.body.data.order.status, "COMPLETED");

    // 7. Buyer opens a dispute
    const disputeRes = await reqJson("/api/disputes", {
      method: "POST",
      headers: { Authorization: `Bearer ${buyerToken}` },
      body: JSON.stringify({
        orderId: createdOrderCode,
        reason: "Missing accessories / parts",
        explanation: "Original charger was missing from the delivered camera box.",
        evidenceItems: ["unboxing-photo-test.jpg"],
      }),
    });
    assert.equal(disputeRes.status, 201);
    createdDisputeCode = disputeRes.body.data.dispute.disputeCode;

    // 8. Admin reviews report and resolves dispute
    const adminOverview = await reqJson("/api/admin/overview", {
      headers: { Authorization: `Bearer ${adminToken}` },
    });
    assert.equal(adminOverview.status, 200);
    assert.ok(adminOverview.body.data.disputes.length >= 1);

    const resolveRes = await reqJson(`/api/admin/disputes/${createdDisputeCode}/resolve`, {
      method: "PATCH",
      headers: { Authorization: `Bearer ${adminToken}` },
      body: JSON.stringify({
        decision: "REFUND",
        reviewerNote: "Verified unboxing evidence shows missing charger.",
      }),
    });
    assert.equal(resolveRes.status, 200);
    assert.equal(resolveRes.body.data.dispute.status, "RESOLVED_REFUND");
  });
});
