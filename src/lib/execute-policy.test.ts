import { describe, test } from "node:test";
import { strict as assert } from "node:assert";
import {
  isRetryableWandboxHttp,
  isTransientWandboxMessage,
  wandboxCompiler,
} from "./execute-policy";

describe("remote compiler retry policy", () => {
  test("Java switches to the backup compiler after three transient failures", () => {
    assert.deepEqual([0, 1, 2].map((attempt) => wandboxCompiler("java", attempt)), [
      "openjdk-jdk-21+35",
      "openjdk-jdk-21+35",
      "openjdk-jdk-21+35",
    ]);
    assert.deepEqual([3, 4].map((attempt) => wandboxCompiler("java", attempt)), [
      "openjdk-jdk-22+36",
      "openjdk-jdk-22+36",
    ]);
  });

  test("OCI resource failures are transient even when reported as program errors", () => {
    assert.equal(
      isTransientWandboxMessage("Error: OCI runtime error: crun: clone: Resource temporarily unavailable"),
      true,
    );
    assert.equal(isTransientWandboxMessage("Main.java:3: error: ';' expected"), false);
  });

  test("only temporary HTTP responses are retried", () => {
    assert.equal(isRetryableWandboxHttp(429), true);
    assert.equal(isRetryableWandboxHttp(500), true);
    assert.equal(isRetryableWandboxHttp(503), true);
    assert.equal(isRetryableWandboxHttp(400), false);
  });
});
