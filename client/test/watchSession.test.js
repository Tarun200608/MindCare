import test from "node:test";
import assert from "node:assert/strict";
import { watchSession } from "../src/watchSession.js";

test("only a 401 for the current session from MindCare signs the user out", async () => {
  let expired = 0;
  const browser = {
    location: { href: "http://localhost" },
    localStorage: { getItem: () => "current" },
    dispatchEvent: event => { if (event.type === "mindcare:session-expired") expired++; },
    fetch: async (_, { status }) => new Response(null, { status }),
  };
  const restore = watchSession(browser, "https://api.example.test");
  const url = "https://api.example.test/api/connections/patient-requests";
  const send = (status, token, target=url) => browser.fetch(target, {
    status, headers: token ? { authorization: "Bearer " + token } : {},
  });
  for (const status of [200,403,502,503]) await send(status,"current");
  await send(401,"old");
  await send(401,null);
  await send(401,"current","https://other.example.test/api/data");
  assert.equal(expired,0);
  assert.equal((await send(401,"current")).status,401);
  assert.equal(expired,1);
  restore();
});
