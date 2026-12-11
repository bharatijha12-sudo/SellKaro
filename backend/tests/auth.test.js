const { describe, it, before, after } = require("node:test");
const assert = require("node:assert/strict");
const http = require("node:http");
const express = require("express");
const jwt = require("jsonwebtoken");
const { UserRole } = require("@prisma/client");

const app = require("../src/app");
const env = require("../src/config/env");
const { prisma, disconnectDatabase } = require("../src/config/database");
const { authenticate, authorizeRoles } = require("../src/middleware/auth.middleware");
const adminMiddleware = require("../src/middleware/admin.middleware");
const errorMiddleware = require("../src/middleware/error.middleware");

let server;
let baseUrl;
const createdEmails = [];

function makeTestEmail(prefix) {
  const email = `${prefix}.${Date.now()}.${Math.floor(Math.random() * 10000)}@sellkaro.test`;
  createdEmails.push(email);
  return email;
}

async function requestJson(path, options = {}) {
  const response = await fetch(`${baseUrl}${path}`, {
    headers: {
      "Content-Type": "application/json",
      ...(options.headers || {}),
    },
    ...options,
  });
  const body = await response.json();
  return { status: response.status, body };
}

describe("Phase 2 Authentication & Role Authorization", () => {
  const testPassword = "StrongPassword!123";
  let userEmail;
  let userToken;
  let adminEmail;
  let adminToken;
  let inactiveEmail;

  before(async () => {
    userEmail = makeTestEmail("auth.user");
    adminEmail = makeTestEmail("auth.admin");
    inactiveEmail = makeTestEmail("auth.inactive");

    await new Promise((resolve) => {
      server = http.createServer(app);
      server.listen(0, "127.0.0.1", () => {
        const { port } = server.address();
        baseUrl = `http://127.0.0.1:${port}`;
        resolve();
      });
    });
  });

  after(async () => {
    if (createdEmails.length > 0) {
      await prisma.user.deleteMany({
        where: { email: { in: createdEmails } },
      });
    }
    if (server) {
      await new Promise((resolve) => server.close(resolve));
    }
    await disconnectDatabase();
  });

  it("rejects invalid registration input with 422 VALIDATION_ERROR", async () => {
    const { status, body } = await requestJson("/api/auth/register", {
      method: "POST",
      body: JSON.stringify({
        name: "A",
        email: "not-an-email",
        password: "short",
      }),
    });

    assert.equal(status, 422);
    assert.equal(body.success, false);
    assert.equal(body.error.code, "VALIDATION_ERROR");
    assert.ok(Array.isArray(body.error.details));
    assert.ok(body.error.details.length >= 3);
  });

  it("registers a new user, hashes password in PostgreSQL, ignores client role, and returns JWT", async () => {
    const { status, body } = await requestJson("/api/auth/register", {
      method: "POST",
      body: JSON.stringify({
        name: "Test Buyer",
        email: userEmail,
        password: testPassword,
        phone: "9876543210",
        role: "ADMIN",
      }),
    });

    assert.equal(status, 201);
    assert.equal(body.success, true);
    assert.ok(body.data.token);
    assert.equal(body.data.user.email, userEmail);
    assert.equal(body.data.user.role, UserRole.USER);
    assert.equal(body.data.user.passwordHash, undefined);

    userToken = body.data.token;

    const dbUser = await prisma.user.findUnique({ where: { email: userEmail } });
    assert.ok(dbUser);
    assert.notEqual(dbUser.passwordHash, testPassword);
    assert.ok(dbUser.passwordHash.startsWith("$2"));
  });

  it("rejects duplicate email registration with 409 CONFLICT", async () => {
    const { status, body } = await requestJson("/api/auth/register", {
      method: "POST",
      body: JSON.stringify({
        name: "Duplicate User",
        email: userEmail.toUpperCase(),
        password: testPassword,
      }),
    });

    assert.equal(status, 409);
    assert.equal(body.success, false);
    assert.equal(body.error.code, "CONFLICT");
  });

  it("logs in a registered user and returns JWT without passwordHash", async () => {
    const { status, body } = await requestJson("/api/auth/login", {
      method: "POST",
      body: JSON.stringify({
        email: userEmail,
        password: testPassword,
      }),
    });

    assert.equal(status, 200);
    assert.equal(body.success, true);
    assert.ok(body.data.token);
    assert.equal(body.data.user.email, userEmail);
    assert.equal(body.data.user.passwordHash, undefined);
  });

  it("rejects wrong password and non-existent email with identical 401 response", async () => {
    const wrongPass = await requestJson("/api/auth/login", {
      method: "POST",
      body: JSON.stringify({
        email: userEmail,
        password: "WrongPassword!999",
      }),
    });

    const unknownEmail = await requestJson("/api/auth/login", {
      method: "POST",
      body: JSON.stringify({
        email: "nobody.here@sellkaro.test",
        password: testPassword,
      }),
    });

    assert.equal(wrongPass.status, 401);
    assert.equal(unknownEmail.status, 401);
    assert.equal(wrongPass.body.success, false);
    assert.equal(unknownEmail.body.success, false);
    assert.equal(wrongPass.body.error.code, "AUTHENTICATION_ERROR");
    assert.equal(unknownEmail.body.error.code, "AUTHENTICATION_ERROR");
    assert.equal(wrongPass.body.message, unknownEmail.body.message);
  });

  it("protects GET /api/auth/me against missing, malformed, and expired JWTs", async () => {
    const noAuth = await requestJson("/api/auth/me");
    assert.equal(noAuth.status, 401);
    assert.equal(noAuth.body.error.code, "AUTHENTICATION_ERROR");

    const invalidAuth = await requestJson("/api/auth/me", {
      headers: { Authorization: "Bearer invalid.jwt.token" },
    });
    assert.equal(invalidAuth.status, 401);
    assert.equal(invalidAuth.body.error.code, "AUTHENTICATION_ERROR");

    const expiredToken = jwt.sign({ sub: "fake-id", role: UserRole.USER }, env.jwtSecret, {
      expiresIn: "-1s",
    });
    const expiredAuth = await requestJson("/api/auth/me", {
      headers: { Authorization: `Bearer ${expiredToken}` },
    });
    assert.equal(expiredAuth.status, 401);
    assert.equal(expiredAuth.body.error.code, "AUTHENTICATION_ERROR");
  });

  it("returns authenticated user profile on GET /api/auth/me with valid JWT", async () => {
    const { status, body } = await requestJson("/api/auth/me", {
      headers: { Authorization: `Bearer ${userToken}` },
    });

    assert.equal(status, 200);
    assert.equal(body.success, true);
    assert.equal(body.data.user.email, userEmail);
    assert.equal(body.data.user.role, UserRole.USER);
    assert.equal(body.data.user.passwordHash, undefined);
  });

  it("enforces role-based authorization using UserRole enum", async () => {
    await requestJson("/api/auth/register", {
      method: "POST",
      body: JSON.stringify({
        name: "Test Admin",
        email: adminEmail,
        password: testPassword,
      }),
    });

    await prisma.user.update({
      where: { email: adminEmail },
      data: { role: UserRole.ADMIN },
    });

    const adminLogin = await requestJson("/api/auth/login", {
      method: "POST",
      body: JSON.stringify({
        email: adminEmail,
        password: testPassword,
      }),
    });
    adminToken = adminLogin.body.data.token;

    const rbacApp = express();
    rbacApp.get("/admin-only", authenticate, adminMiddleware, (req, res) => {
      res.status(200).json({ success: true, role: req.user.role });
    });
    rbacApp.get(
      "/any-role",
      authenticate,
      authorizeRoles(UserRole.USER, UserRole.ADMIN),
      (req, res) => {
        res.status(200).json({ success: true, role: req.user.role });
      }
    );
    rbacApp.use(errorMiddleware);

    const rbacServer = await new Promise((resolve) => {
      const s = http.createServer(rbacApp);
      s.listen(0, "127.0.0.1", () => resolve(s));
    });

    try {
      const rbacPort = rbacServer.address().port;
      const rbacBase = `http://127.0.0.1:${rbacPort}`;

      const userDenied = await fetch(`${rbacBase}/admin-only`, {
        headers: { Authorization: `Bearer ${userToken}` },
      });
      assert.equal(userDenied.status, 403);
      const userDeniedBody = await userDenied.json();
      assert.equal(userDeniedBody.error.code, "AUTHORIZATION_ERROR");

      const adminAllowed = await fetch(`${rbacBase}/admin-only`, {
        headers: { Authorization: `Bearer ${adminToken}` },
      });
      assert.equal(adminAllowed.status, 200);

      const userAllowed = await fetch(`${rbacBase}/any-role`, {
        headers: { Authorization: `Bearer ${userToken}` },
      });
      assert.equal(userAllowed.status, 200);
    } finally {
      await new Promise((resolve) => rbacServer.close(resolve));
    }
  });

  it("blocks inactive users from login and protected routes", async () => {
    const reg = await requestJson("/api/auth/register", {
      method: "POST",
      body: JSON.stringify({
        name: "Inactive User",
        email: inactiveEmail,
        password: testPassword,
      }),
    });
    const inactiveToken = reg.body.data.token;

    await prisma.user.update({
      where: { email: inactiveEmail },
      data: { isActive: false },
    });

    const loginRes = await requestJson("/api/auth/login", {
      method: "POST",
      body: JSON.stringify({
        email: inactiveEmail,
        password: testPassword,
      }),
    });
    assert.equal(loginRes.status, 403);
    assert.equal(loginRes.body.error.code, "AUTHORIZATION_ERROR");

    const meRes = await requestJson("/api/auth/me", {
      headers: { Authorization: `Bearer ${inactiveToken}` },
    });
    assert.equal(meRes.status, 403);
    assert.equal(meRes.body.error.code, "AUTHORIZATION_ERROR");
  });
});
