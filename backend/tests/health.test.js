const { describe, it, before, after } = require("node:test");
const assert = require("node:assert/strict");
const http = require("node:http");

const app = require("../src/app");
const { disconnectDatabase } = require("../src/config/database");

let server;
let baseUrl;

async function requestJson(path, options = {}) {
  const response = await fetch(`${baseUrl}${path}`, options);
  const body = await response.json();
  return { status: response.status, body };
}

describe("Health and 404 endpoints", () => {
  before(async () => {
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
    if (server) {
      await new Promise((resolve) => server.close(resolve));
    }
    await disconnectDatabase();
  });

  it("GET /health returns 200 and database connected", async () => {
    const { status, body } = await requestJson("/health");
    assert.equal(status, 200);
    assert.equal(body.success, true);
    assert.equal(body.data.server, "ok");
    assert.equal(body.data.database, "connected");
    assert.ok(body.data.timestamp);
  });

  it("GET /api/health returns 200 and database connected", async () => {
    const { status, body } = await requestJson("/api/health");
    assert.equal(status, 200);
    assert.equal(body.success, true);
    assert.equal(body.data.server, "ok");
    assert.equal(body.data.database, "connected");
  });

  it("GET /non-existent returns standardized 404 response", async () => {
    const { status, body } = await requestJson("/non-existent");
    assert.equal(status, 404);
    assert.equal(body.success, false);
    assert.equal(body.error.code, "NOT_FOUND");
  });
});
