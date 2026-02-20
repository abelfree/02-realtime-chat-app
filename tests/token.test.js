const test = require("node:test");
const assert = require("node:assert/strict");
const jwt = require("jsonwebtoken");

process.env.JWT_SECRET = "test-secret";
const { signToken } = require("../src/server");

test("signToken creates verifiable JWT", () => {
  const token = signToken("alice");
  const payload = jwt.verify(token, process.env.JWT_SECRET);
  assert.equal(payload.sub, "alice");
});