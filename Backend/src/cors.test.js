import test from "node:test";
import assert from "node:assert/strict";

test("CORS allows preflight requests from production and Vite origins", async (t) => {
  const previousNodeEnv = process.env.NODE_ENV;
  process.env.NODE_ENV = "test";
  const { app } = await import("../index.js");
  if (previousNodeEnv === undefined) delete process.env.NODE_ENV;
  else process.env.NODE_ENV = previousNodeEnv;

  const server = app.listen(0);
  t.after(async () => {
    await new Promise((resolve, reject) => {
      server.close((error) => error ? reject(error) : resolve());
    });
  });
  await new Promise((resolve) => server.once("listening", resolve));

  for (const origin of ["http://localhost:5174", "https://qdress.qtechx.com"]) {
    const response = await fetch(`http://127.0.0.1:${server.address().port}/api/products/public`, {
      method: "OPTIONS",
      headers: {
        Origin: origin,
        "Access-Control-Request-Method": "GET",
        "Access-Control-Request-Headers": "authorization",
      },
    });

    assert.equal(response.status, 204);
    assert.equal(response.headers.get("access-control-allow-origin"), origin);
    assert.match(response.headers.get("access-control-allow-headers"), /authorization/i);
  }
});
