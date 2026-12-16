import test from "node:test";
import assert from "node:assert/strict";

test("receipt settings accepts logo payloads larger than the default JSON limit", async (t) => {
  const previousNodeEnv = process.env.NODE_ENV;
  process.env.NODE_ENV = "test";
  const { app } = await import("../../index.js");
  if (previousNodeEnv === undefined) delete process.env.NODE_ENV;
  else process.env.NODE_ENV = previousNodeEnv;

  const server = app.listen(0);
  t.after(async () => {
    await new Promise((resolve, reject) => {
      server.close((error) => error ? reject(error) : resolve());
    });
  });
  await new Promise((resolve) => server.once("listening", resolve));

  const response = await fetch(`http://127.0.0.1:${server.address().port}/api/receipt-settings`, {
    method: "PUT",
    headers: { "content-type": "application/json" },
    body: JSON.stringify({ logoUrl: `data:image/png;base64,${"a".repeat(150_000)}` }),
  });

  assert.equal(response.status, 401);
});
