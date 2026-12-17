import assert from "node:assert/strict";
import test from "node:test";
import { DEFAULT_CODE_SETTINGS, formatGeneratedCode } from "./settingsModule.js";

test("formats checkout order numbers from the saved order code settings", () => {
  const settings = {
    shopPrefix: "FH",
    separator: "/",
    codes: {
      tackOrder: { prefix: "WEB", digits: 5 },
    },
  };

  assert.equal(formatGeneratedCode(settings, "tackOrder", 42), "FH/WEB/00042");
});

test("uses default order code settings when the saved values are invalid", () => {
  const settings = {
    shopPrefix: "FH",
    separator: ".",
    codes: {
      tackOrder: { prefix: "", digits: 0 },
    },
  };

  assert.equal(
    formatGeneratedCode(settings, "tackOrder", 42),
    `FH-${DEFAULT_CODE_SETTINGS.codes.tackOrder.prefix}-0042`,
  );
});
