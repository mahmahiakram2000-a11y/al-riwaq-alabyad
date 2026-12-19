import assert from "node:assert/strict";
import test from "node:test";
import { readCloudflareR2RuntimeConfig } from "./cloudflare-r2-runtime-config.js";

const complete = {
  R2_ACCOUNT_ID: "0123456789abcdef0123456789abcdef",
  R2_PRIVATE_BUCKET: "riwaq-private-images",
  R2_ACCESS_KEY_ID: "test-access-key",
  R2_SECRET_ACCESS_KEY: "test-secret-key",
};

test("keeps private storage unconfigured when no R2 variables are present", () => {
  assert.equal(readCloudflareR2RuntimeConfig({}), null);
});

test("accepts a complete non-empty server configuration", () => {
  assert.deepEqual(readCloudflareR2RuntimeConfig(complete), {
    accountId: complete.R2_ACCOUNT_ID,
    bucket: complete.R2_PRIVATE_BUCKET,
    accessKeyId: complete.R2_ACCESS_KEY_ID,
    secretAccessKey: complete.R2_SECRET_ACCESS_KEY,
  });
});

test("fails closed for partial or malformed configuration", () => {
  assert.throws(() => readCloudflareR2RuntimeConfig({ R2_ACCOUNT_ID: complete.R2_ACCOUNT_ID }), /incomplete/);
  assert.throws(() => readCloudflareR2RuntimeConfig({ ...complete, R2_ACCESS_KEY_ID: " " }), /invalid/);
  assert.throws(() => readCloudflareR2RuntimeConfig({ ...complete, R2_ACCOUNT_ID: "bad" }), /invalid/);\n  assert.throws(() => readCloudflareR2RuntimeConfig({ ...complete, R2_PRIVATE_BUCKET: "Invalid_Bucket" }), /invalid/);
});
