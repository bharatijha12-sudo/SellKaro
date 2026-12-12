const { Prisma, UserRole, ListingStatus, ServiceStatus } = require("@prisma/client");
const { prisma } = require("../config/database");
const ApiError = require("../utils/ApiError");

const PUBLIC_USER_SELECT = {
  id: true,
  name: true,
  role: true,
  handle: true,
  city: true,
  credentialId: true,
  credentialStatus: true,
};

function toDecimal(value) {
  return new Prisma.Decimal(Number(value).toFixed(2));
}

function serializeListing(listing) {
  if (!listing) return null;
  const reports = Array.isArray(listing.conditionReports) ? listing.conditionReports : [];
  const latestReport = reports.length > 0 ? reports[reports.length - 1] : null;
  const { conditionReports, ...rest } = listing;
  return {
    ...rest,
    price: listing.price.toFixed(2),
    latestReport: latestReport
      ? {
          reportCode: latestReport.reportCode,
          status: latestReport.status,
          reportHash: latestReport.reportHash,
          txHash: latestReport.txHash || null,
          anchoredAt: latestReport.anchoredAt || latestReport.createdAt,
        }
      : null,
  };
}

function serializeService(service) {
  if (!service) return null;
  return {
    ...service,
    price: service.price.toFixed(2),
    milestones: Array.isArray(service.milestones)
      ? service.milestones.map((m) => ({
          ...m,
          amount: m.amount.toFixed(2),
        }))
      : [],
  };
}

function buildSortOrder(sortBy) {
  switch (sortBy) {
    case "oldest":
      return { createdAt: "asc" };
    case "price_asc":
      return { price: "asc" };
    case "price_desc":
      return { price: "desc" };
    case "newest":
    default:
      return { createdAt: "desc" };
  }
}

function buildPriceFilter(minPrice, maxPrice) {
  if (minPrice === undefined && maxPrice === undefined) {
    return undefined;
  }
  const filter = {};
  if (minPrice !== undefined) filter.gte = toDecimal(minPrice);
  if (maxPrice !== undefined) filter.lte = toDecimal(maxPrice);
  return filter;
}

function applyVisibilityFilter({
  where,
  query,
  currentUser,
  ownerField,
  requestedOwnerId,
  activeStatus,
  removedStatus = null,
}) {
  if (query.mine) {
    if (!currentUser) {
      throw new ApiError(401, "Authentication required to view your items", "AUTHENTICATION_ERROR");
    }
    where[ownerField] = currentUser.id;
    if (query.status) {
      if (removedStatus && query.status === removedStatus && currentUser.role !== UserRole.ADMIN) {
        throw new ApiError(403, "You do not have permission to view removed items", "AUTHORIZATION_ERROR");
      }
      where.status = query.status;
    } else if (removedStatus) {
      where.status = { not: removedStatus };
    }
    return;
  }

  if (currentUser?.role === UserRole.ADMIN) {
    if (requestedOwnerId) where[ownerField] = requestedOwnerId;
    if (query.status) {
      where.status = query.status;
    } else if (removedStatus) {
      where.status = { not: removedStatus };
    }
    return;
  }

  const isViewingOwnById =
    Boolean(requestedOwnerId) && Boolean(currentUser) && requestedOwnerId === currentUser.id;

  if (query.status && query.status !== activeStatus) {
    if (isViewingOwnById && (!removedStatus || query.status !== removedStatus)) {
      where[ownerField] = requestedOwnerId;
      where.status = query.status;
      return;
    }
    throw new ApiError(
      403,
      "You do not have permission to filter non-active listings",
      "AUTHORIZATION_ERROR"
    );
  }

  if (requestedOwnerId) {
    where[ownerField] = requestedOwnerId;
  }
  where.status = activeStatus;
}

function assertOwnershipOrAdmin(ownerId, currentUser, resourceLabel) {
  if (ownerId !== currentUser.id && currentUser.role !== UserRole.ADMIN) {
    throw new ApiError(
      403,
      `You do not have permission to modify this ${resourceLabel}`,
      "AUTHORIZATION_ERROR"
    );
  }
}

async function createListing(userId, payload) {
  const listing = await prisma.listing.create({
    data: {
      title: payload.title,
      description: payload.description,
      price: toDecimal(payload.price),
      type: payload.type,
      status: payload.status,
      category: payload.category ?? null,
      location: payload.location ?? null,
      images: payload.images !== undefined ? payload.images : Prisma.DbNull,
      condition: payload.condition ?? null,
      brand: payload.brand ?? null,
      model: payload.model ?? null,
      variant: payload.variant ?? null,
      batteryHealth: payload.batteryHealth ?? null,
      knownDefects: payload.knownDefects !== undefined ? payload.knownDefects : Prisma.DbNull,
      accessories: payload.accessories !== undefined ? payload.accessories : Prisma.DbNull,
      specs: payload.specs !== undefined ? payload.specs : Prisma.DbNull,
      sellerChecklist: payload.sellerChecklist !== undefined ? payload.sellerChecklist : Prisma.DbNull,
      ownerId: userId,
    },
    include: {
      owner: { select: PUBLIC_USER_SELECT },
      conditionReports: true,
    },
  });

  return serializeListing(listing);
}

async function listListings(query, currentUser) {
  const where = {};

  applyVisibilityFilter({
    where,
    query,
    currentUser,
    ownerField: "ownerId",
    requestedOwnerId: query.ownerId,
    activeStatus: ListingStatus.ACTIVE,
    removedStatus: ListingStatus.REMOVED,
  });

  if (query.type) where.type = query.type;
  if (query.category) where.category = { equals: query.category, mode: "insensitive" };
  if (query.location) where.location = { contains: query.location, mode: "insensitive" };
  if (query.condition) where.condition = query.condition;

  const priceFilter = buildPriceFilter(query.minPrice, query.maxPrice);
  if (priceFilter) where.price = priceFilter;

  const searchTerm = query.q || query.search;
  if (searchTerm) {
    where.OR = [
      { title: { contains: searchTerm, mode: "insensitive" } },
      { description: { contains: searchTerm, mode: "insensitive" } },
      { category: { contains: searchTerm, mode: "insensitive" } },
      { brand: { contains: searchTerm, mode: "insensitive" } },
      { model: { contains: searchTerm, mode: "insensitive" } },
      { location: { contains: searchTerm, mode: "insensitive" } },
    ];
  }

  const page = query.page;
  const limit = query.limit;
  const skip = (page - 1) * limit;

  const [items, total] = await Promise.all([
    prisma.listing.findMany({
      where,
      skip,
      take: limit,
      orderBy: buildSortOrder(query.sortBy),
      include: {
        owner: { select: PUBLIC_USER_SELECT },
        conditionReports: true,
      },
    }),
    prisma.listing.count({ where }),
  ]);

  return {
    items: items.map(serializeListing),
    pagination: {
      page,
      limit,
      total,
      totalPages: Math.ceil(total / limit) || 0,
    },
  };
}

async function getListingById(id, currentUser, requiredType = null) {
  const listing = await prisma.listing.findUnique({
    where: { id },
    include: {
      owner: { select: PUBLIC_USER_SELECT },
      conditionReports: true,
    },
  });

  if (!listing || (requiredType && listing.type !== requiredType)) {
    throw new ApiError(404, "Listing not found", "NOT_FOUND");
  }

  const isAdmin = currentUser?.role === UserRole.ADMIN;
  const isOwner = Boolean(currentUser) && listing.ownerId === currentUser.id;

  if (listing.status === ListingStatus.REMOVED && !isAdmin) {
    throw new ApiError(404, "Listing not found", "NOT_FOUND");
  }

  if (listing.status !== ListingStatus.ACTIVE && !isOwner && !isAdmin) {
    throw new ApiError(404, "Listing not found", "NOT_FOUND");
  }

  return serializeListing(listing);
}

async function updateListing(id, currentUser, payload) {
  const existing = await prisma.listing.findUnique({ where: { id } });

  if (!existing || existing.status === ListingStatus.REMOVED) {
    throw new ApiError(404, "Listing not found", "NOT_FOUND");
  }

  assertOwnershipOrAdmin(existing.ownerId, currentUser, "listing");

  const data = {};
  if (payload.title !== undefined) data.title = payload.title;
  if (payload.description !== undefined) data.description = payload.description;
  if (payload.price !== undefined) data.price = toDecimal(payload.price);
  if (payload.type !== undefined) data.type = payload.type;
  if (payload.status !== undefined) data.status = payload.status;
  if (payload.category !== undefined) data.category = payload.category;
  if (payload.location !== undefined) data.location = payload.location;
  if (payload.images !== undefined) {
    data.images = payload.images === null ? Prisma.DbNull : payload.images;
  }
  if (payload.condition !== undefined) data.condition = payload.condition;
  if (payload.brand !== undefined) data.brand = payload.brand;
  if (payload.model !== undefined) data.model = payload.model;
  if (payload.variant !== undefined) data.variant = payload.variant;
  if (payload.batteryHealth !== undefined) data.batteryHealth = payload.batteryHealth;
  if (payload.knownDefects !== undefined) {
    data.knownDefects = payload.knownDefects === null ? Prisma.DbNull : payload.knownDefects;
  }
  if (payload.accessories !== undefined) {
    data.accessories = payload.accessories === null ? Prisma.DbNull : payload.accessories;
  }
  if (payload.specs !== undefined) {
    data.specs = payload.specs === null ? Prisma.DbNull : payload.specs;
  }
  if (payload.sellerChecklist !== undefined) {
    data.sellerChecklist = payload.sellerChecklist === null ? Prisma.DbNull : payload.sellerChecklist;
  }

  const updated = await prisma.listing.update({
    where: { id },
    data,
    include: {
      owner: { select: PUBLIC_USER_SELECT },
      conditionReports: true,
    },
  });

  return serializeListing(updated);
}

async function deleteListing(id, currentUser) {
  const existing = await prisma.listing.findUnique({ where: { id } });

  if (!existing || existing.status === ListingStatus.REMOVED) {
    throw new ApiError(404, "Listing not found", "NOT_FOUND");
  }

  assertOwnershipOrAdmin(existing.ownerId, currentUser, "listing");

  const removed = await prisma.listing.update({
    where: { id },
    data: { status: ListingStatus.REMOVED },
    include: {
      owner: { select: PUBLIC_USER_SELECT },
      conditionReports: true,
    },
  });

  return serializeListing(removed);
}

async function createService(userId, payload) {
  const milestonesData = (payload.milestones || []).map((m) => ({
    title: m.title,
    description: m.description ?? null,
    amount: toDecimal(m.amount),
    status: m.status,
  }));

  const service = await prisma.freelancerService.create({
    data: {
      title: payload.title,
      description: payload.description,
      price: toDecimal(payload.price),
      status: payload.status,
      freelancerId: userId,
      ...(milestonesData.length > 0
        ? {
            milestones: {
              create: milestonesData,
            },
          }
        : {}),
    },
    include: {
      freelancer: { select: PUBLIC_USER_SELECT },
      milestones: { orderBy: { createdAt: "asc" } },
    },
  });

  return serializeService(service);
}

async function listServices(query, currentUser) {
  const where = {};

  applyVisibilityFilter({
    where,
    query,
    currentUser,
    ownerField: "freelancerId",
    requestedOwnerId: query.freelancerId,
    activeStatus: ServiceStatus.ACTIVE,
  });

  const priceFilter = buildPriceFilter(query.minPrice, query.maxPrice);
  if (priceFilter) where.price = priceFilter;

  const searchTerm = query.q || query.search;
  if (searchTerm) {
    where.OR = [
      { title: { contains: searchTerm, mode: "insensitive" } },
      { description: { contains: searchTerm, mode: "insensitive" } },
    ];
  }

  const page = query.page;
  const limit = query.limit;
  const skip = (page - 1) * limit;

  const [items, total] = await Promise.all([
    prisma.freelancerService.findMany({
      where,
      skip,
      take: limit,
      orderBy: buildSortOrder(query.sortBy),
      include: {
        freelancer: { select: PUBLIC_USER_SELECT },
        milestones: { orderBy: { createdAt: "asc" } },
      },
    }),
    prisma.freelancerService.count({ where }),
  ]);

  return {
    items: items.map(serializeService),
    pagination: {
      page,
      limit,
      total,
      totalPages: Math.ceil(total / limit) || 0,
    },
  };
}

async function getServiceById(id, currentUser) {
  const service = await prisma.freelancerService.findUnique({
    where: { id },
    include: {
      freelancer: { select: PUBLIC_USER_SELECT },
      milestones: { orderBy: { createdAt: "asc" } },
    },
  });

  if (!service) {
    throw new ApiError(404, "Service not found", "NOT_FOUND");
  }

  const isAdmin = currentUser?.role === UserRole.ADMIN;
  const isOwner = Boolean(currentUser) && service.freelancerId === currentUser.id;

  if (service.status === ServiceStatus.INACTIVE && !isOwner && !isAdmin) {
    throw new ApiError(404, "Service not found", "NOT_FOUND");
  }

  return serializeService(service);
}

async function updateService(id, currentUser, payload) {
  const existing = await prisma.freelancerService.findUnique({ where: { id } });

  if (!existing) {
    throw new ApiError(404, "Service not found", "NOT_FOUND");
  }

  assertOwnershipOrAdmin(existing.freelancerId, currentUser, "service");

  const data = {};
  if (payload.title !== undefined) data.title = payload.title;
  if (payload.description !== undefined) data.description = payload.description;
  if (payload.price !== undefined) data.price = toDecimal(payload.price);
  if (payload.status !== undefined) data.status = payload.status;

  const updated = await prisma.$transaction(async (tx) => {
    if (payload.milestones !== undefined) {
      await tx.serviceMilestone.deleteMany({ where: { serviceId: id } });
      if (payload.milestones.length > 0) {
        data.milestones = {
          create: payload.milestones.map((m) => ({
            title: m.title,
            description: m.description ?? null,
            amount: toDecimal(m.amount),
            status: m.status,
          })),
        };
      }
    }

    return tx.freelancerService.update({
      where: { id },
      data,
      include: {
        freelancer: { select: PUBLIC_USER_SELECT },
        milestones: { orderBy: { createdAt: "asc" } },
      },
    });
  });

  return serializeService(updated);
}

module.exports = {
  createListing,
  listListings,
  getListingById,
  updateListing,
  deleteListing,
  createService,
  listServices,
  getServiceById,
  updateService,
};
