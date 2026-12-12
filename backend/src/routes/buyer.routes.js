const express = require("express");
const { prisma } = require("../config/database");
const asyncHandler = require("../utils/asyncHandler");
const ApiError = require("../utils/ApiError");
const { sendSuccess } = require("../utils/ApiResponse");
const { authenticate, SAFE_USER_SELECT } = require("../middleware/auth.middleware");
const blockchainService = require("../services/blockchain.service");

const router = express.Router();

function serializeOrder(o) {
  if (!o) return null;
  return {
    ...o,
    orderId: o.orderCode,
    amount: o.amount?.toFixed ? o.amount.toFixed(2) : Number(o.amount).toFixed(2),
    amountInr: Number(o.amount),
  };
}

// ---------- WISHLIST ----------
router.get(
  "/wishlist",
  authenticate,
  asyncHandler(async (req, res) => {
    const items = await prisma.wishlistItem.findMany({
      where: { userId: req.user.id },
      include: {
        listing: {
          include: {
            owner: { select: SAFE_USER_SELECT },
            conditionReports: true,
          },
        },
      },
    });
    return sendSuccess(res, 200, "Wishlist retrieved", {
      items: items
        .filter((i) => i.listing)
        .map((i) => ({
          id: i.id,
          listingId: i.listingId,
          listing: {
            ...i.listing,
            price: i.listing.price.toFixed(2),
          },
        })),
      listingIds: items.map((i) => i.listingId),
    });
  })
);

router.post(
  "/wishlist",
  authenticate,
  asyncHandler(async (req, res) => {
    const { listingId } = req.body || {};
    if (!listingId) throw new ApiError(422, "listingId is required", "VALIDATION_ERROR");

    const existing = await prisma.wishlistItem.findUnique({
      where: { userId_listingId: { userId: req.user.id, listingId } },
    });
    if (existing) {
      return sendSuccess(res, 200, "Already in wishlist", { item: existing });
    }
    const item = await prisma.wishlistItem.create({
      data: { userId: req.user.id, listingId },
    });
    return sendSuccess(res, 201, "Added to wishlist", { item });
  })
);

router.delete(
  "/wishlist/:listingId",
  authenticate,
  asyncHandler(async (req, res) => {
    await prisma.wishlistItem.deleteMany({
      where: { userId: req.user.id, listingId: req.params.listingId },
    });
    return sendSuccess(res, 200, "Removed from wishlist", { listingId: req.params.listingId });
  })
);

// ---------- ADDRESSES ----------
router.get(
  "/addresses",
  authenticate,
  asyncHandler(async (req, res) => {
    const addresses = await prisma.address.findMany({
      where: { userId: req.user.id },
      orderBy: { createdAt: "desc" },
    });
    return sendSuccess(res, 200, "Addresses retrieved", { addresses });
  })
);

router.post(
  "/addresses",
  authenticate,
  asyncHandler(async (req, res) => {
    const { label, recipientName, line1, city, state, pinCode, lat = 12.9716, lng = 77.5946 } =
      req.body || {};
    if (!line1 || !city || !pinCode || !/^[1-9][0-9]{5}$/.test(String(pinCode).trim())) {
      throw new ApiError(422, "Valid address line1, city, and 6-digit PIN code are required", "VALIDATION_ERROR");
    }
    const address = await prisma.address.create({
      data: {
        userId: req.user.id,
        label: label?.trim() || `${city.trim()} (${pinCode.trim()})`,
        recipientName: recipientName?.trim() || req.user.name,
        line1: line1.trim(),
        city: city.trim(),
        state: state?.trim() || "India",
        pinCode: String(pinCode).trim(),
        lat: Number(lat),
        lng: Number(lng),
        serviceable: true,
      },
    });
    return sendSuccess(res, 201, "Address saved", { address });
  })
);

router.delete(
  "/addresses/:id",
  authenticate,
  asyncHandler(async (req, res) => {
    const existing = await prisma.address.findUnique({ where: { id: req.params.id } });
    if (!existing || existing.userId !== req.user.id) {
      throw new ApiError(404, "Address not found", "NOT_FOUND");
    }
    await prisma.address.delete({ where: { id: req.params.id } });
    return sendSuccess(res, 200, "Address deleted", { id: req.params.id });
  })
);

// ---------- ORDERS & DELIVERY OTP ----------
router.get(
  "/orders",
  authenticate,
  asyncHandler(async (req, res) => {
    const roleFilter = req.query.scope;
    let where = {};
    if (req.user.role === "ADMIN" && roleFilter === "all") {
      where = {};
    } else if (roleFilter === "seller") {
      where = { sellerId: req.user.id };
    } else {
      where = {
        OR: [{ buyerId: req.user.id }, { sellerId: req.user.id }],
      };
    }

    const orders = await prisma.order.findMany({
      where,
      orderBy: { createdAt: "desc" },
    });
    return sendSuccess(res, 200, "Orders retrieved", {
      orders: orders.map(serializeOrder),
    });
  })
);

router.post(
  "/orders",
  authenticate,
  asyncHandler(async (req, res) => {
    const { listingId, deliveryAddress, packageName, kind = "PRODUCT" } = req.body || {};
    if (!listingId) {
      throw new ApiError(422, "listingId is required", "VALIDATION_ERROR");
    }

    const listing = await prisma.listing.findUnique({
      where: { id: listingId },
      include: { owner: { select: SAFE_USER_SELECT }, conditionReports: true },
    });
    if (!listing) {
      throw new ApiError(404, "Listing not found", "NOT_FOUND");
    }

    const orderCode = `SK-ORD-${Math.floor(4500 + Math.random() * 5400)}`;
    const deliveryOtpDemo = kind === "SERVICE" ? null : "4829";
    const latestReport =
      Array.isArray(listing.conditionReports) && listing.conditionReports.length > 0
        ? listing.conditionReports[listing.conditionReports.length - 1]
        : null;

    const chainRes = await blockchainService.recordOrderCreatedOnChain({
      orderCode,
      kind,
      listingId: listing.id,
      reportId: latestReport?.reportCode || "",
      buyerId: req.user.id,
      sellerId: listing.ownerId,
    });

    const milestones = [
      {
        id: "m1",
        title: "Demo Order Placed (Sandbox Checkout)",
        timestamp: new Date().toLocaleString("en-IN"),
        registryEvent: chainRes.txHash
          ? `TransactionRegistry::ORDER_CREATED (${chainRes.txHash.slice(0, 12)}...)`
          : "TransactionRegistry::ORDER_CREATED (Off-chain demo)",
        completed: true,
      },
      {
        id: "m2",
        title: "Seller Confirmation & Dispatch",
        timestamp: "Pending",
        registryEvent: "TransactionRegistry::SELLER_CONFIRMED",
        completed: false,
      },
      {
        id: "m3",
        title: deliveryOtpDemo
          ? `Buyer Delivery OTP Handover (Demo OTP: ${deliveryOtpDemo})`
          : "Milestone Deliverable Approval",
        timestamp: "Pending",
        registryEvent: "TransactionRegistry::DELIVERY_OTP_CONFIRMED",
        completed: false,
      },
    ];

    const created = await prisma.order.create({
      data: {
        orderCode,
        kind,
        listingId: listing.id,
        listingTitle: listing.title,
        packageName: packageName || null,
        buyerId: req.user.id,
        sellerId: listing.ownerId,
        sellerName: listing.owner?.name || "Seller",
        amount: listing.price,
        status: "PLACED",
        deliveryAddress: deliveryAddress || null,
        deliveryOtpDemo,
        deliveryConfirmed: false,
        reportId: latestReport?.reportCode || null,
        milestones,
        txHash: chainRes.txHash || null,
        contractAddress: chainRes.contractAddress || null,
        inspectionWindowEndsAt: new Date(Date.now() + 48 * 3600_000),
      },
    });

    return sendSuccess(res, 201, "Order placed in demo sandbox", {
      order: serializeOrder(created),
      blockchain: chainRes,
    });
  })
);

router.get(
  "/orders/:id",
  authenticate,
  asyncHandler(async (req, res) => {
    const ref = req.params.id;
    let order = await prisma.order.findUnique({ where: { orderCode: ref } });
    if (!order) {
      order = await prisma.order.findUnique({ where: { id: ref } });
    }
    if (!order) {
      throw new ApiError(404, "Order not found", "NOT_FOUND");
    }
    if (
      order.buyerId !== req.user.id &&
      order.sellerId !== req.user.id &&
      req.user.role !== "ADMIN"
    ) {
      throw new ApiError(403, "Forbidden", "AUTHORIZATION_ERROR");
    }
    return sendSuccess(res, 200, "Order retrieved", { order: serializeOrder(order) });
  })
);

router.patch(
  "/orders/:id/status",
  authenticate,
  asyncHandler(async (req, res) => {
    const { status } = req.body || {};
    const valid = ["SELLER_CONFIRMED", "IN_TRANSIT", "DELIVERED"];
    if (!valid.includes(status)) {
      throw new ApiError(422, `Status must be one of ${valid.join(", ")}`, "VALIDATION_ERROR");
    }

    const ref = req.params.id;
    let order = await prisma.order.findUnique({ where: { orderCode: ref } });
    if (!order) order = await prisma.order.findUnique({ where: { id: ref } });
    if (!order) throw new ApiError(404, "Order not found", "NOT_FOUND");

    if (order.sellerId !== req.user.id && req.user.role !== "ADMIN") {
      throw new ApiError(403, "Only seller or admin can advance dispatch status", "AUTHORIZATION_ERROR");
    }

    const chainRes = await blockchainService.advanceOrderOnChain(order.orderCode, status);

    const milestones = Array.isArray(order.milestones) ? [...order.milestones] : [];
    milestones.push({
      id: `m-${Date.now()}`,
      title:
        status === "SELLER_CONFIRMED"
          ? "Seller Confirmed Order"
          : status === "IN_TRANSIT"
          ? "Package Dispatched / In Transit"
          : "Out for Delivery / Delivered",
      timestamp: new Date().toLocaleString("en-IN"),
      registryEvent: chainRes.txHash
        ? `TransactionRegistry::${status} (${chainRes.txHash.slice(0, 12)}...)`
        : `TransactionRegistry::${status}`,
      completed: true,
    });

    const updated = await prisma.order.update({
      where: { id: order.id },
      data: {
        status,
        milestones,
        txHash: chainRes.txHash || order.txHash,
      },
    });

    return sendSuccess(res, 200, "Order status updated", {
      order: serializeOrder(updated),
      blockchain: chainRes,
    });
  })
);

router.post(
  "/orders/:id/confirm-delivery",
  authenticate,
  asyncHandler(async (req, res) => {
    const { otp } = req.body || {};
    const ref = req.params.id;
    let order = await prisma.order.findUnique({ where: { orderCode: ref } });
    if (!order) order = await prisma.order.findUnique({ where: { id: ref } });
    if (!order) throw new ApiError(404, "Order not found", "NOT_FOUND");

    if (order.buyerId !== req.user.id && req.user.role !== "ADMIN") {
      throw new ApiError(403, "Only the buyer can confirm delivery handover", "AUTHORIZATION_ERROR");
    }

    const expectedOtp = order.deliveryOtpDemo || "4829";
    if (!otp || String(otp).trim() !== expectedOtp) {
      throw new ApiError(
        400,
        `OTP mismatch. Demo delivery OTP for this order is ${expectedOtp}.`,
        "VALIDATION_ERROR"
      );
    }

    const chainRes = await blockchainService.advanceOrderOnChain(
      order.orderCode,
      "COMPLETED",
      `handover:${order.orderCode}:${expectedOtp}`
    );

    const milestones = (Array.isArray(order.milestones) ? order.milestones : []).map((m) => ({
      ...m,
      completed: true,
      timestamp: m.completed ? m.timestamp : new Date().toLocaleString("en-IN"),
    }));

    const updated = await prisma.order.update({
      where: { id: order.id },
      data: {
        status: "COMPLETED",
        deliveryConfirmed: true,
        milestones,
        txHash: chainRes.txHash || order.txHash,
      },
    });

    return sendSuccess(res, 200, "Delivery handover confirmed in DEMO sandbox", {
      order: serializeOrder(updated),
      blockchain: chainRes,
    });
  })
);

// ---------- DISPUTES ----------
router.get(
  "/disputes",
  authenticate,
  asyncHandler(async (req, res) => {
    const where = req.user.role === "ADMIN" ? {} : { openedById: req.user.id };
    const disputes = await prisma.dispute.findMany({
      where,
      orderBy: { createdAt: "desc" },
    });
    return sendSuccess(res, 200, "Disputes retrieved", { disputes });
  })
);

router.post(
  "/disputes",
  authenticate,
  asyncHandler(async (req, res) => {
    const { orderId, reason, explanation, evidenceItems = [] } = req.body || {};
    if (!orderId || !reason || !explanation || String(explanation).trim().length < 15) {
      throw new ApiError(
        422,
        "orderId, reason, and explanation (min 15 characters) are required",
        "VALIDATION_ERROR"
      );
    }

    let order = await prisma.order.findUnique({ where: { orderCode: orderId } });
    if (!order) order = await prisma.order.findUnique({ where: { id: orderId } });
    if (!order) throw new ApiError(404, "Order not found", "NOT_FOUND");

    if (order.buyerId !== req.user.id && req.user.role !== "ADMIN") {
      throw new ApiError(403, "Only the buyer can open a dispute on this order", "AUTHORIZATION_ERROR");
    }

    const disputeCode = `SK-DSP-${Math.floor(400 + Math.random() * 599)}`;
    const chainRes = await blockchainService.openDisputeOnChain({
      disputeCode,
      orderCode: order.orderCode,
      reportId: order.reportId,
      openedById: req.user.id,
      reason,
      explanation,
    });

    const dispute = await prisma.dispute.create({
      data: {
        disputeCode,
        orderId: order.id,
        listingId: order.listingId,
        listingTitle: order.listingTitle,
        reportId: order.reportId || null,
        openedById: req.user.id,
        openedByName: `${req.user.name} (${req.user.handle || req.user.email})`,
        reason,
        explanation: explanation.trim(),
        evidenceItems: Array.isArray(evidenceItems) && evidenceItems.length > 0 ? evidenceItems : ["buyer-evidence.jpg"],
        status: "OPEN",
        reviewerNote: "Queued for human reviewer assessment. AI and blockchain do not auto-decide disputes.",
        disputeHash: chainRes.disputeHash,
        txHash: chainRes.txHash || null,
      },
    });

    await prisma.order.update({
      where: { id: order.id },
      data: { status: "DISPUTED" },
    });

    return sendSuccess(res, 201, "Dispute opened for human review", {
      dispute,
      blockchain: chainRes,
    });
  })
);

module.exports = router;
