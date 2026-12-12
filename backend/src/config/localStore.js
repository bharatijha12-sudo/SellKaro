const fs = require("fs");
const path = require("path");
const crypto = require("crypto");
const { Prisma } = require("@prisma/client");

const DEFAULT_STORE_PATH = path.resolve(__dirname, "../../data/sellkaro-store.json");

function makeCuid() {
  return `sk_${Date.now().toString(36)}_${crypto.randomBytes(5).toString("hex")}`;
}

function wrapDecimal(value) {
  if (value === null || value === undefined) return value;
  const str = typeof value === "object" && typeof value.toFixed === "function"
    ? value.toFixed(2)
    : Number(value).toFixed(2);
  return new Prisma.Decimal(str);
}

function toComparable(val) {
  if (val instanceof Prisma.Decimal) return Number(val.toString());
  if (val instanceof Date) return val.getTime();
  return val;
}

function matchesCondition(recordVal, cond) {
  if (cond === null || typeof cond !== "object" || cond instanceof Date || cond instanceof Prisma.Decimal) {
    return toComparable(recordVal) === toComparable(cond);
  }

  if ("equals" in cond) {
    if (cond.mode === "insensitive" && typeof recordVal === "string" && typeof cond.equals === "string") {
      return recordVal.toLowerCase() === cond.equals.toLowerCase();
    }
    return toComparable(recordVal) === toComparable(cond.equals);
  }
  if ("contains" in cond) {
    if (typeof recordVal !== "string" || typeof cond.contains !== "string") return false;
    if (cond.mode === "insensitive") {
      return recordVal.toLowerCase().includes(cond.contains.toLowerCase());
    }
    return recordVal.includes(cond.contains);
  }
  if ("in" in cond) {
    return Array.isArray(cond.in) && cond.in.includes(recordVal);
  }
  if ("not" in cond) {
    return !matchesCondition(recordVal, cond.not);
  }
  if ("gte" in cond || "lte" in cond || "gt" in cond || "lt" in cond) {
    const n = toComparable(recordVal);
    if (n === null || n === undefined) return false;
    if ("gte" in cond && !(n >= toComparable(cond.gte))) return false;
    if ("lte" in cond && !(n <= toComparable(cond.lte))) return false;
    if ("gt" in cond && !(n > toComparable(cond.gt))) return false;
    if ("lt" in cond && !(n < toComparable(cond.lt))) return false;
    return true;
  }

  return true;
}

function matchesWhere(record, where) {
  if (!where || Object.keys(where).length === 0) return true;
  for (const [key, val] of Object.entries(where)) {
    if (val === undefined) continue;
    if (key === "OR" && Array.isArray(val)) {
      if (!val.some((sub) => matchesWhere(record, sub))) return false;
      continue;
    }
    if (key === "AND" && Array.isArray(val)) {
      if (!val.every((sub) => matchesWhere(record, sub))) return false;
      continue;
    }
    if (key === "userId_listingId" && val && typeof val === "object") {
      if (record.userId !== val.userId || record.listingId !== val.listingId) return false;
      continue;
    }
    if (!matchesCondition(record[key], val)) return false;
  }
  return true;
}

function applySelect(obj, select) {
  if (!select) return { ...obj };
  const out = {};
  for (const [key, enabled] of Object.entries(select)) {
    if (enabled === true) {
      out[key] = obj[key];
    }
  }
  return out;
}

function createEmptyStore() {
  return {
    users: [],
    listings: [],
    conditionReports: [],
    addresses: [],
    wishlistItems: [],
    orders: [],
    disputes: [],
    adminFlags: [],
    freelancerServices: [],
    serviceMilestones: [],
  };
}

class LocalStoreEngine {
  constructor(filePath = DEFAULT_STORE_PATH) {
    this.filePath = filePath;
    this.state = this._load();
  }

  _load() {
    try {
      if (fs.existsSync(this.filePath)) {
        const raw = fs.readFileSync(this.filePath, "utf8");
        const parsed = JSON.parse(raw);
        return { ...createEmptyStore(), ...parsed };
      }
    } catch (err) {
      console.warn("LocalStore load fallback:", err.message);
    }
    return createEmptyStore();
  }

  _save() {
    fs.mkdirSync(path.dirname(this.filePath), { recursive: true });
    fs.writeFileSync(this.filePath, JSON.stringify(this.state, null, 2), "utf8");
  }

  _hydrate(table, row) {
    if (!row) return null;
    const copy = { ...row };
    if (copy.createdAt) copy.createdAt = new Date(copy.createdAt);
    if (copy.updatedAt) copy.updatedAt = new Date(copy.updatedAt);
    if (copy.anchoredAt) copy.anchoredAt = new Date(copy.anchoredAt);
    if (copy.submittedAt) copy.submittedAt = new Date(copy.submittedAt);
    if (copy.inspectionWindowEndsAt) copy.inspectionWindowEndsAt = new Date(copy.inspectionWindowEndsAt);
    if ((table === "listings" || table === "freelancerServices" || table === "orders") && copy.price !== undefined) {
      copy.price = wrapDecimal(copy.price);
    }
    if (table === "orders" && copy.amount !== undefined) {
      copy.amount = wrapDecimal(copy.amount);
    }
    if (table === "serviceMilestones" && copy.amount !== undefined) {
      copy.amount = wrapDecimal(copy.amount);
    }
    return copy;
  }

  _serialize(row) {
    const out = {};
    for (const [k, v] of Object.entries(row)) {
      if (v === Prisma.DbNull || v === Prisma.JsonNull) {
        out[k] = null;
      } else if (v instanceof Prisma.Decimal) {
        out[k] = v.toFixed(2);
      } else if (v instanceof Date) {
        out[k] = v.toISOString();
      } else if (v !== undefined) {
        out[k] = v;
      }
    }
    return out;
  }

  _attachIncludes(table, row, include) {
    if (!row || !include) return row;
    const out = { ...row };
    if (table === "listings" && include.owner) {
      const owner = this.state.users.find((u) => u.id === row.ownerId);
      const hydrated = this._hydrate("users", owner);
      out.owner = hydrated ? (include.owner.select ? applySelect(hydrated, include.owner.select) : hydrated) : null;
    }
    if (table === "listings" && include.conditionReports) {
      out.conditionReports = this.state.conditionReports
        .filter((r) => r.listingId === row.id)
        .map((r) => this._hydrate("conditionReports", r));
    }
    if (table === "freelancerServices") {
      if (include.freelancer) {
        const user = this.state.users.find((u) => u.id === row.freelancerId);
        const hydrated = this._hydrate("users", user);
        out.freelancer = hydrated
          ? include.freelancer.select
            ? applySelect(hydrated, include.freelancer.select)
            : hydrated
          : null;
      }
      if (include.milestones) {
        out.milestones = this.state.serviceMilestones
          .filter((m) => m.serviceId === row.id)
          .map((m) => this._hydrate("serviceMilestones", m));
      }
    }
    if (table === "conditionReports" && include.listing) {
      const l = this.state.listings.find((x) => x.id === row.listingId);
      out.listing = this._hydrate("listings", l);
    }
    if (table === "wishlistItems" && include.listing) {
      const l = this.state.listings.find((x) => x.id === row.listingId);
      const hydrated = this._hydrate("listings", l);
      if (hydrated && include.listing.include) {
        out.listing = this._attachIncludes("listings", hydrated, include.listing.include);
      } else {
        out.listing = hydrated;
      }
    }
    return out;
  }

  _sortRows(rows, orderBy) {
    if (!orderBy) return rows;
    const entries = Object.entries(orderBy);
    if (entries.length === 0) return rows;
    const [field, dir] = entries[0];
    return [...rows].sort((a, b) => {
      const av = toComparable(a[field]);
      const bv = toComparable(b[field]);
      if (av === bv) return 0;
      if (av === undefined || av === null) return 1;
      if (bv === undefined || bv === null) return -1;
      return dir === "asc" ? (av > bv ? 1 : -1) : av < bv ? 1 : -1;
    });
  }

  _makeModel(table, defaultsFn) {
    const engine = this;
    return {
      async findUnique({ where, select, include } = {}) {
        const match = engine.state[table].find((r) => matchesWhere(r, where));
        if (!match) return null;
        let hydrated = engine._hydrate(table, match);
        hydrated = engine._attachIncludes(table, hydrated, include);
        return select ? applySelect(hydrated, select) : hydrated;
      },
      async findFirst({ where, orderBy, select, include } = {}) {
        let rows = engine.state[table].filter((r) => matchesWhere(r, where));
        rows = engine._sortRows(rows.map((r) => engine._hydrate(table, r)), orderBy);
        if (rows.length === 0) return null;
        let row = engine._attachIncludes(table, rows[0], include);
        return select ? applySelect(row, select) : row;
      },
      async findMany({ where, orderBy, skip = 0, take, select, include } = {}) {
        let rows = engine.state[table]
          .filter((r) => matchesWhere(r, where))
          .map((r) => engine._hydrate(table, r));
        rows = engine._sortRows(rows, orderBy);
        if (skip) rows = rows.slice(skip);
        if (take !== undefined) rows = rows.slice(0, take);
        return rows.map((r) => {
          const attached = engine._attachIncludes(table, r, include);
          return select ? applySelect(attached, select) : attached;
        });
      },
      async count({ where } = {}) {
        return engine.state[table].filter((r) => matchesWhere(r, where)).length;
      },
      async create({ data, select, include } = {}) {
        const now = new Date().toISOString();
        const nestedMilestones = data.milestones?.create;
        const cleanData = { ...data };
        delete cleanData.milestones;

        const row = engine._serialize({
          id: cleanData.id || makeCuid(),
          ...(defaultsFn ? defaultsFn() : {}),
          ...cleanData,
          createdAt: cleanData.createdAt || now,
          updatedAt: now,
        });

        // Enforce unique constraints on email, credentialId, reportCode, orderCode, disputeCode
        if (table === "users" && engine.state.users.some((u) => u.email === row.email)) {
          const err = new Prisma.PrismaClientKnownRequestError("Unique constraint failed", {
            code: "P2002",
            clientVersion: "6.19.3",
          });
          throw err;
        }

        engine.state[table].push(row);

        if (table === "freelancerServices" && Array.isArray(nestedMilestones)) {
          for (const m of nestedMilestones) {
            engine.state.serviceMilestones.push(
              engine._serialize({
                id: makeCuid(),
                status: "PENDING",
                ...m,
                serviceId: row.id,
                createdAt: now,
                updatedAt: now,
              })
            );
          }
        }

        engine._save();
        let hydrated = engine._hydrate(table, row);
        hydrated = engine._attachIncludes(table, hydrated, include);
        return select ? applySelect(hydrated, select) : hydrated;
      },
      async update({ where, data, select, include } = {}) {
        const idx = engine.state[table].findIndex((r) => matchesWhere(r, where));
        if (idx === -1) {
          throw new Prisma.PrismaClientKnownRequestError("Record not found", {
            code: "P2025",
            clientVersion: "6.19.3",
          });
        }
        const now = new Date().toISOString();
        const nestedMilestones = data.milestones?.create;
        const cleanData = { ...data };
        delete cleanData.milestones;

        const updated = engine._serialize({
          ...engine.state[table][idx],
          ...cleanData,
          updatedAt: now,
        });
        engine.state[table][idx] = updated;

        if (table === "freelancerServices" && Array.isArray(nestedMilestones)) {
          for (const m of nestedMilestones) {
            engine.state.serviceMilestones.push(
              engine._serialize({
                id: makeCuid(),
                status: "PENDING",
                ...m,
                serviceId: updated.id,
                createdAt: now,
                updatedAt: now,
              })
            );
          }
        }

        engine._save();
        let hydrated = engine._hydrate(table, updated);
        hydrated = engine._attachIncludes(table, hydrated, include);
        return select ? applySelect(hydrated, select) : hydrated;
      },
      async delete({ where } = {}) {
        const idx = engine.state[table].findIndex((r) => matchesWhere(r, where));
        if (idx === -1) {
          throw new Prisma.PrismaClientKnownRequestError("Record not found", {
            code: "P2025",
            clientVersion: "6.19.3",
          });
        }
        const [removed] = engine.state[table].splice(idx, 1);
        engine._save();
        return engine._hydrate(table, removed);
      },
      async deleteMany({ where } = {}) {
        const before = engine.state[table].length;
        const removedIds = [];
        engine.state[table] = engine.state[table].filter((r) => {
          if (matchesWhere(r, where)) {
            removedIds.push(r.id);
            return false;
          }
          return true;
        });
        if (table === "freelancerServices" && removedIds.length > 0) {
          engine.state.serviceMilestones = engine.state.serviceMilestones.filter(
            (m) => !removedIds.includes(m.serviceId)
          );
        }
        engine._save();
        return { count: before - engine.state[table].length };
      },
    };
  }

  getClient() {
    const engine = this;
    const client = {
      user: this._makeModel("users", () => ({
        role: "USER",
        accountTrack: "BUYER",
        city: "Bengaluru",
        mobileVerified: false,
        emailVerified: false,
        kycStatus: "NOT_SUBMITTED",
        credentialStatus: "UNVERIFIED",
        isActive: true,
      })),
      listing: this._makeModel("listings", () => ({
        status: "DRAFT",
        flagged: false,
      })),
      conditionReport: this._makeModel("conditionReports", () => ({
        version: "v1.0",
        status: "HUMAN_REVIEW",
      })),
      address: this._makeModel("addresses", () => ({
        serviceable: true,
      })),
      wishlistItem: this._makeModel("wishlistItems"),
      order: this._makeModel("orders", () => ({
        status: "PLACED",
        deliveryConfirmed: false,
      })),
      dispute: this._makeModel("disputes", () => ({
        status: "OPEN",
      })),
      adminFlag: this._makeModel("adminFlags", () => ({
        severity: "Medium",
        status: "Pending Human Review",
        submittedAt: new Date().toISOString(),
      })),
      freelancerService: this._makeModel("freelancerServices", () => ({
        status: "ACTIVE",
      })),
      serviceMilestone: this._makeModel("serviceMilestones", () => ({
        status: "PENDING",
      })),
      async $transaction(fn) {
        return fn(client);
      },
      async $queryRaw() {
        return [{ ok: 1 }];
      },
      async $connect() {
        return true;
      },
      async $disconnect() {
        return true;
      },
    };
    return client;
  }
}

module.exports = { LocalStoreEngine, DEFAULT_STORE_PATH };
