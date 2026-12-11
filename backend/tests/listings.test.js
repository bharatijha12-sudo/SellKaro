const { describe, it, before, after } = require("node:test");
const assert = require("node:assert/strict");
const http = require("node:http");
const {
  UserRole,
  ListingType,
  ListingStatus,
  ProductCondition,
  ServiceStatus,
} = require("@prisma/client");

const app = require("../src/app");
const { prisma, disconnectDatabase } = require("../src/config/database");

let server;
let baseUrl;
const createdUserEmails = [];
const createdListingIds = [];
const createdServiceIds = [];

function makeEmail(tag) {
  const email = `phase3.${tag}.${Date.now()}.${Math.floor(Math.random() * 10000)}@sellkaro.test`;
  createdUserEmails.push(email);
  return email;
}

async function requestJson(path, options = {}) {
  const { headers = {}, ...restOptions } = options;
  const response = await fetch(`${baseUrl}${path}`, {
    ...restOptions,
    headers: {
      "Content-Type": "application/json",
      ...headers,
    },
  });
  const body = await response.json();
  return { status: response.status, body };
}

async function registerTestUser(tag, name) {
  const email = makeEmail(tag);
  const res = await requestJson("/api/auth/register", {
    method: "POST",
    body: JSON.stringify({
      name,
      email,
      password: "Password!1234",
    }),
  });
  assert.equal(res.status, 201);
  return res.body.data;
}

describe("Phase 3 Marketplace, Listings, Products, and Services", () => {
  let seller;
  let otherUser;
  let adminUser;
  let draftProductId;
  let activeProductId;
  let budgetProductId;
  let serviceListingId;
  let freelancerServiceId;
  let inactiveServiceId;

  before(async () => {
    await new Promise((resolve) => {
      server = http.createServer(app);
      server.listen(0, "127.0.0.1", () => {
        const { port } = server.address();
        baseUrl = `http://127.0.0.1:${port}`;
        resolve();
      });
    });

    seller = await registerTestUser("seller", "Seller One");
    otherUser = await registerTestUser("other", "Other User");
    adminUser = await registerTestUser("admin", "Admin Reviewer");

    await prisma.user.update({
      where: { id: adminUser.user.id },
      data: { role: UserRole.ADMIN },
    });
    const adminLogin = await requestJson("/api/auth/login", {
      method: "POST",
      body: JSON.stringify({
        email: adminUser.user.email,
        password: "Password!1234",
      }),
    });
    adminUser.token = adminLogin.body.data.token;
  });

  after(async () => {
    if (createdServiceIds.length > 0) {
      await prisma.freelancerService.deleteMany({
        where: { id: { in: createdServiceIds } },
      });
    }
    if (createdListingIds.length > 0) {
      await prisma.listing.deleteMany({
        where: { id: { in: createdListingIds } },
      });
    }
    if (createdUserEmails.length > 0) {
      await prisma.user.deleteMany({
        where: { email: { in: createdUserEmails } },
      });
    }
    if (server) {
      await new Promise((resolve) => server.close(resolve));
    }
    await disconnectDatabase();
  });

  it("rejects unauthenticated listing creation and invalid payloads", async () => {
    const unauth = await requestJson("/api/listings", {
      method: "POST",
      body: JSON.stringify({
        title: "ThinkPad X1 Carbon",
        description: "Clean business laptop with battery health report.",
        price: 42000,
        type: ListingType.PRODUCT,
      }),
    });
    assert.equal(unauth.status, 401);

    const badPrice = await requestJson("/api/listings", {
      method: "POST",
      headers: { Authorization: `Bearer ${seller.token}` },
      body: JSON.stringify({
        title: "Bad Price Item",
        description: "Price validation must reject negative and 3-decimal values.",
        price: -100,
        type: ListingType.PRODUCT,
      }),
    });
    assert.equal(badPrice.status, 422);
    assert.equal(badPrice.body.error.code, "VALIDATION_ERROR");

    const badPrecision = await requestJson("/api/listings", {
      method: "POST",
      headers: { Authorization: `Bearer ${seller.token}` },
      body: JSON.stringify({
        title: "Precision Item",
        description: "Price with three decimals must be rejected.",
        price: 120.555,
        type: ListingType.PRODUCT,
      }),
    });
    assert.equal(badPrecision.status, 422);
  });

  it("creates product and service listings using JWT ownerId (ignoring spoofed ownerId)", async () => {
    const draftRes = await requestJson("/api/listings", {
      method: "POST",
      headers: { Authorization: `Bearer ${seller.token}` },
      body: JSON.stringify({
        title: "MacBook Pro M2 14-inch",
        description: "Mint condition laptop with original charger and invoice.",
        price: 95000.5,
        type: ListingType.PRODUCT,
        status: ListingStatus.DRAFT,
        category: "Laptops",
        location: "Bengaluru",
        condition: ProductCondition.LIKE_NEW,
        brand: "Apple",
        model: "A2779",
        images: ["https://example.com/macbook.jpg"],
        ownerId: otherUser.user.id,
      }),
    });
    assert.equal(draftRes.status, 201);
    assert.equal(draftRes.body.data.listing.ownerId, seller.user.id);
    assert.equal(draftRes.body.data.listing.status, ListingStatus.DRAFT);
    assert.equal(draftRes.body.data.listing.price, "95000.50");
    draftProductId = draftRes.body.data.listing.id;
    createdListingIds.push(draftProductId);

    const activeRes = await requestJson("/api/listings", {
      method: "POST",
      headers: { Authorization: `Bearer ${seller.token}` },
      body: JSON.stringify({
        title: "Sony WH-1000XM5 Headphones",
        description: "Noise cancelling headphones tested and working properly.",
        price: 18500,
        type: ListingType.PRODUCT,
        status: ListingStatus.ACTIVE,
        category: "Audio",
        location: "Bengaluru",
        condition: ProductCondition.GOOD,
        brand: "Sony",
        model: "WH-1000XM5",
      }),
    });
    assert.equal(activeRes.status, 201);
    activeProductId = activeRes.body.data.listing.id;
    createdListingIds.push(activeProductId);

    const budgetRes = await requestJson("/api/listings", {
      method: "POST",
      headers: { Authorization: `Bearer ${seller.token}` },
      body: JSON.stringify({
        title: "Logitech MX Master 3S",
        description: "Ergonomic wireless mouse in great condition.",
        price: 5500,
        type: ListingType.PRODUCT,
        status: ListingStatus.ACTIVE,
        category: "Accessories",
        location: "Mumbai",
        condition: ProductCondition.LIKE_NEW,
        brand: "Logitech",
      }),
    });
    assert.equal(budgetRes.status, 201);
    budgetProductId = budgetRes.body.data.listing.id;
    createdListingIds.push(budgetProductId);

    const svcListingRes = await requestJson("/api/listings", {
      method: "POST",
      headers: { Authorization: `Bearer ${seller.token}` },
      body: JSON.stringify({
        title: "Laptop Hardware Inspection Service",
        description: "Detailed pre-purchase electronics diagnostic check.",
        price: 999,
        type: ListingType.SERVICE,
        status: ListingStatus.ACTIVE,
        category: "Inspection",
        location: "Bengaluru",
      }),
    });
    assert.equal(svcListingRes.status, 201);
    serviceListingId = svcListingRes.body.data.listing.id;
    createdListingIds.push(serviceListingId);
  });

  it("enforces visibility, filtering, search, sorting, and pagination on GET /api/listings", async () => {
    const publicFeed = await requestJson(`/api/listings?ownerId=${seller.user.id}`);
    assert.equal(publicFeed.status, 200);
    const ids = publicFeed.body.data.items.map((i) => i.id);
    assert.ok(ids.includes(activeProductId));
    assert.ok(ids.includes(budgetProductId));
    assert.ok(ids.includes(serviceListingId));
    assert.equal(ids.includes(draftProductId), false);

    const forbiddenDraftFilter = await requestJson("/api/listings?status=DRAFT");
    assert.equal(forbiddenDraftFilter.status, 403);
    assert.equal(forbiddenDraftFilter.body.error.code, "AUTHORIZATION_ERROR");

    const mineDrafts = await requestJson("/api/listings?mine=true&status=DRAFT", {
      headers: { Authorization: `Bearer ${seller.token}` },
    });
    assert.equal(mineDrafts.status, 200);
    assert.ok(mineDrafts.body.data.items.some((i) => i.id === draftProductId));

    const filteredSearch = await requestJson(
      `/api/listings?type=PRODUCT&location=Bengaluru&minPrice=10000&maxPrice=25000&q=Sony`
    );
    assert.equal(filteredSearch.status, 200);
    assert.equal(filteredSearch.body.data.items.length, 1);
    assert.equal(filteredSearch.body.data.items[0].id, activeProductId);

    const paginated = await requestJson(
      `/api/listings?ownerId=${seller.user.id}&sortBy=price_asc&page=1&limit=2`
    );
    assert.equal(paginated.status, 200);
    assert.equal(paginated.body.data.items.length, 2);
    assert.equal(paginated.body.data.pagination.page, 1);
    assert.equal(paginated.body.data.pagination.limit, 2);
    assert.equal(paginated.body.data.pagination.total, 3);
    assert.equal(paginated.body.data.pagination.totalPages, 2);
    assert.ok(
      Number(paginated.body.data.items[0].price) <= Number(paginated.body.data.items[1].price)
    );
  });

  it("retrieves listing and product details with proper draft protection", async () => {
    const draftPublic = await requestJson(`/api/listings/${draftProductId}`);
    assert.equal(draftPublic.status, 404);

    const draftOther = await requestJson(`/api/listings/${draftProductId}`, {
      headers: { Authorization: `Bearer ${otherUser.token}` },
    });
    assert.equal(draftOther.status, 404);

    const draftOwner = await requestJson(`/api/listings/${draftProductId}`, {
      headers: { Authorization: `Bearer ${seller.token}` },
    });
    assert.equal(draftOwner.status, 200);
    assert.equal(draftOwner.body.data.listing.id, draftProductId);

    const productDetail = await requestJson(`/api/products/${activeProductId}`);
    assert.equal(productDetail.status, 200);
    assert.equal(productDetail.body.data.product.id, activeProductId);

    const serviceAsProduct = await requestJson(`/api/products/${serviceListingId}`);
    assert.equal(serviceAsProduct.status, 404);
  });

  it("enforces ownership on PATCH and DELETE /api/listings/:id", async () => {
    const unauthorizedUpdate = await requestJson(`/api/listings/${activeProductId}`, {
      method: "PATCH",
      headers: { Authorization: `Bearer ${otherUser.token}` },
      body: JSON.stringify({ price: 1000 }),
    });
    assert.equal(unauthorizedUpdate.status, 403);
    assert.equal(unauthorizedUpdate.body.error.code, "AUTHORIZATION_ERROR");

    const ownerUpdate = await requestJson(`/api/listings/${draftProductId}`, {
      method: "PATCH",
      headers: { Authorization: `Bearer ${seller.token}` },
      body: JSON.stringify({
        status: ListingStatus.ACTIVE,
        price: 92000,
        images: null,
      }),
    });
    assert.equal(ownerUpdate.status, 200);
    assert.equal(ownerUpdate.body.data.listing.status, ListingStatus.ACTIVE);
    assert.equal(ownerUpdate.body.data.listing.price, "92000.00");
    assert.equal(ownerUpdate.body.data.listing.images, null);

    const unauthorizedDelete = await requestJson(`/api/listings/${budgetProductId}`, {
      method: "DELETE",
      headers: { Authorization: `Bearer ${otherUser.token}` },
    });
    assert.equal(unauthorizedDelete.status, 403);

    const ownerDelete = await requestJson(`/api/listings/${budgetProductId}`, {
      method: "DELETE",
      headers: { Authorization: `Bearer ${seller.token}` },
    });
    assert.equal(ownerDelete.status, 200);
    assert.equal(ownerDelete.body.data.listing.status, ListingStatus.REMOVED);

    const removedFetch = await requestJson(`/api/listings/${budgetProductId}`);
    assert.equal(removedFetch.status, 404);

    const adminPatch = await requestJson(`/api/listings/${activeProductId}`, {
      method: "PATCH",
      headers: { Authorization: `Bearer ${adminUser.token}` },
      body: JSON.stringify({ status: ListingStatus.INACTIVE }),
    });
    assert.equal(adminPatch.status, 200);
    assert.equal(adminPatch.body.data.listing.status, ListingStatus.INACTIVE);
  });

  it("creates, retrieves, filters, and updates freelancer services with milestones", async () => {
    const createActive = await requestJson("/api/services", {
      method: "POST",
      headers: { Authorization: `Bearer ${seller.token}` },
      body: JSON.stringify({
        title: "Full Electronics Diagnostics & Thermal Repaste",
        description: "Complete motherboard check, SSD health test, and thermal paste replacement.",
        price: 2500,
        status: ServiceStatus.ACTIVE,
        freelancerId: otherUser.user.id,
        milestones: [
          { title: "Initial Diagnostic Report", amount: 1000 },
          { title: "Cleaning & Thermal Service", amount: 1500 },
        ],
      }),
    });
    assert.equal(createActive.status, 201);
    assert.equal(createActive.body.data.service.freelancerId, seller.user.id);
    assert.equal(createActive.body.data.service.milestones.length, 2);
    assert.equal(createActive.body.data.service.price, "2500.00");
    freelancerServiceId = createActive.body.data.service.id;
    createdServiceIds.push(freelancerServiceId);

    const createInactive = await requestJson("/api/services", {
      method: "POST",
      headers: { Authorization: `Bearer ${seller.token}` },
      body: JSON.stringify({
        title: "Private Data Recovery Service",
        description: "Inactive service visible only to its owner or admin.",
        price: 4500,
        status: ServiceStatus.INACTIVE,
      }),
    });
    assert.equal(createInactive.status, 201);
    inactiveServiceId = createInactive.body.data.service.id;
    createdServiceIds.push(inactiveServiceId);

    const publicServices = await requestJson(
      `/api/services?freelancerId=${seller.user.id}&q=Diagnostics`
    );
    assert.equal(publicServices.status, 200);
    assert.equal(publicServices.body.data.items.length, 1);
    assert.equal(publicServices.body.data.items[0].id, freelancerServiceId);

    const hiddenInactive = await requestJson(`/api/services/${inactiveServiceId}`);
    assert.equal(hiddenInactive.status, 404);

    const ownerInactive = await requestJson(`/api/services/${inactiveServiceId}`, {
      headers: { Authorization: `Bearer ${seller.token}` },
    });
    assert.equal(ownerInactive.status, 200);

    const nonOwnerPatch = await requestJson(`/api/services/${freelancerServiceId}`, {
      method: "PATCH",
      headers: { Authorization: `Bearer ${otherUser.token}` },
      body: JSON.stringify({ price: 999 }),
    });
    assert.equal(nonOwnerPatch.status, 403);

    const ownerPatch = await requestJson(`/api/services/${freelancerServiceId}`, {
      method: "PATCH",
      headers: { Authorization: `Bearer ${seller.token}` },
      body: JSON.stringify({
        price: 3000,
        status: ServiceStatus.COMPLETED,
        milestones: [{ title: "All-in-One Package", amount: 3000 }],
      }),
    });
    assert.equal(ownerPatch.status, 200);
    assert.equal(ownerPatch.body.data.service.price, "3000.00");
    assert.equal(ownerPatch.body.data.service.status, ServiceStatus.COMPLETED);
    assert.equal(ownerPatch.body.data.service.milestones.length, 1);
  });

  it("supports category, condition, search alias, sorting, and seller filtering via ownerId and mine", async () => {
    const otherListingRes = await requestJson("/api/listings", {
      method: "POST",
      headers: { Authorization: `Bearer ${otherUser.token}` },
      body: JSON.stringify({
        title: "Bose QuietComfort Ultra Headphones",
        description: "Other seller active audio listing for seller isolation and filter checks.",
        price: 22000,
        type: ListingType.PRODUCT,
        status: ListingStatus.ACTIVE,
        category: "Audio",
        location: "Delhi",
        condition: ProductCondition.GOOD,
        brand: "Bose",
      }),
    });
    assert.equal(otherListingRes.status, 201);
    const otherListingId = otherListingRes.body.data.listing.id;
    createdListingIds.push(otherListingId);

    const byCategoryAndCondition = await requestJson(
      "/api/listings?category=Audio&condition=GOOD"
    );
    assert.equal(byCategoryAndCondition.status, 200);
    assert.ok(
      byCategoryAndCondition.body.data.items.some((item) => item.id === otherListingId)
    );
    assert.ok(
      byCategoryAndCondition.body.data.items.every(
        (item) => item.category === "Audio" && item.condition === ProductCondition.GOOD
      )
    );

    const bySearchAlias = await requestJson("/api/listings?search=QuietComfort");
    assert.equal(bySearchAlias.status, 200);
    assert.equal(bySearchAlias.body.data.items.length, 1);
    assert.equal(bySearchAlias.body.data.items[0].id, otherListingId);

    const sellerOnlyByOwnerId = await requestJson(`/api/listings?ownerId=${seller.user.id}`);
    assert.equal(sellerOnlyByOwnerId.status, 200);
    assert.ok(
      sellerOnlyByOwnerId.body.data.items.every((item) => item.ownerId === seller.user.id)
    );
    assert.equal(
      sellerOnlyByOwnerId.body.data.items.some((item) => item.id === otherListingId),
      false
    );

    const unauthMine = await requestJson("/api/listings?mine=true");
    assert.equal(unauthMine.status, 401);
    assert.equal(unauthMine.body.error.code, "AUTHENTICATION_ERROR");

    const sellerMine = await requestJson("/api/listings?mine=true", {
      headers: { Authorization: `Bearer ${seller.token}` },
    });
    assert.equal(sellerMine.status, 200);
    assert.ok(sellerMine.body.data.items.every((item) => item.ownerId === seller.user.id));
    assert.ok(sellerMine.body.data.items.some((item) => item.id === activeProductId));
    assert.equal(
      sellerMine.body.data.items.some((item) => item.id === budgetProductId),
      false
    );

    const sortPriceDesc = await requestJson("/api/listings?sortBy=price_desc");
    assert.equal(sortPriceDesc.status, 200);
    const descPrices = sortPriceDesc.body.data.items.map((item) => Number(item.price));
    for (let i = 1; i < descPrices.length; i += 1) {
      assert.ok(descPrices[i - 1] >= descPrices[i]);
    }

    const sortNewest = await requestJson("/api/listings?sortBy=newest");
    assert.equal(sortNewest.status, 200);
    const newestDates = sortNewest.body.data.items.map((item) => new Date(item.createdAt).getTime());
    for (let i = 1; i < newestDates.length; i += 1) {
      assert.ok(newestDates[i - 1] >= newestDates[i]);
    }

    const sortOldest = await requestJson("/api/listings?sortBy=oldest");
    assert.equal(sortOldest.status, 200);
    const oldestDates = sortOldest.body.data.items.map((item) => new Date(item.createdAt).getTime());
    for (let i = 1; i < oldestDates.length; i += 1) {
      assert.ok(oldestDates[i - 1] <= oldestDates[i]);
    }

    const myServices = await requestJson(
      "/api/services?mine=true&minPrice=2000&maxPrice=5000&sortBy=price_desc&page=1&limit=5",
      { headers: { Authorization: `Bearer ${seller.token}` } }
    );
    assert.equal(myServices.status, 200);
    assert.ok(myServices.body.data.items.some((s) => s.id === inactiveServiceId));
    assert.ok(myServices.body.data.items.some((s) => s.id === freelancerServiceId));
    assert.equal(myServices.body.data.pagination.page, 1);
  });

  it("returns 404 for unknown IDs and 422 for empty PATCH payloads", async () => {
    const unknownId = "non-existent-id-000";

    const getMissingListing = await requestJson(`/api/listings/${unknownId}`);
    assert.equal(getMissingListing.status, 404);
    assert.equal(getMissingListing.body.error.code, "NOT_FOUND");

    const getMissingProduct = await requestJson(`/api/products/${unknownId}`);
    assert.equal(getMissingProduct.status, 404);
    assert.equal(getMissingProduct.body.error.code, "NOT_FOUND");

    const patchMissingListing = await requestJson(`/api/listings/${unknownId}`, {
      method: "PATCH",
      headers: { Authorization: `Bearer ${seller.token}` },
      body: JSON.stringify({ title: "Updated Title" }),
    });
    assert.equal(patchMissingListing.status, 404);

    const deleteMissingListing = await requestJson(`/api/listings/${unknownId}`, {
      method: "DELETE",
      headers: { Authorization: `Bearer ${seller.token}` },
    });
    assert.equal(deleteMissingListing.status, 404);

    const getMissingService = await requestJson(`/api/services/${unknownId}`);
    assert.equal(getMissingService.status, 404);
    assert.equal(getMissingService.body.error.code, "NOT_FOUND");

    const patchMissingService = await requestJson(`/api/services/${unknownId}`, {
      method: "PATCH",
      headers: { Authorization: `Bearer ${seller.token}` },
      body: JSON.stringify({ price: 1500 }),
    });
    assert.equal(patchMissingService.status, 404);

    const emptyListingPatch = await requestJson(`/api/listings/${activeProductId}`, {
      method: "PATCH",
      headers: { Authorization: `Bearer ${seller.token}` },
      body: JSON.stringify({}),
    });
    assert.equal(emptyListingPatch.status, 422);
    assert.equal(emptyListingPatch.body.error.code, "VALIDATION_ERROR");

    const emptyServicePatch = await requestJson(`/api/services/${freelancerServiceId}`, {
      method: "PATCH",
      headers: { Authorization: `Bearer ${seller.token}` },
      body: JSON.stringify({}),
    });
    assert.equal(emptyServicePatch.status, 422);
    assert.equal(emptyServicePatch.body.error.code, "VALIDATION_ERROR");
  });
});
