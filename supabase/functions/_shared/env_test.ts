import { assertEquals, assertThrows } from "@std/assert";

import { requireEnv } from "./env.ts";

Deno.test("requireEnv returns a set value", () => {
  Deno.env.set("REQUIRE_ENV_TEST", "value");
  assertEquals(requireEnv("REQUIRE_ENV_TEST"), "value");
  Deno.env.delete("REQUIRE_ENV_TEST");
});

Deno.test("requireEnv throws on a missing or blank value", () => {
  Deno.env.delete("REQUIRE_ENV_TEST");
  assertThrows(() => requireEnv("REQUIRE_ENV_TEST"), Error, "REQUIRE_ENV_TEST");
  Deno.env.set("REQUIRE_ENV_TEST", "  ");
  assertThrows(() => requireEnv("REQUIRE_ENV_TEST"), Error, "REQUIRE_ENV_TEST");
  Deno.env.delete("REQUIRE_ENV_TEST");
});
