"use strict";

const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");

const DIR = path.resolve(__dirname, "..");
const COLLECTION_RAW = fs.readFileSync(
  path.join(DIR, "apiclay.postman_collection.json"),
  "utf8"
);
const ENV_RAW = fs.readFileSync(
  path.join(DIR, "apiclay.postman_environment.json"),
  "utf8"
);

const COLLECTION = JSON.parse(COLLECTION_RAW);
const ENVIRONMENT = JSON.parse(ENV_RAW);

function flattenRequests(items, acc = []) {
  for (const item of items || []) {
    if (Array.isArray(item.item)) {
      flattenRequests(item.item, acc);
    } else if (item.request) {
      acc.push(item);
    }
  }
  return acc;
}

test("Collection conforms to Postman v2.1.0 schema, has 9 folders, bearer auth, LICENSE, and PRIVACY.md", () => {
  assert.equal(
    COLLECTION.info.schema,
    "https://schema.getpostman.com/json/collection/v2.1.0/collection.json"
  );
  assert.ok(COLLECTION.info._postman_id);
  assert.ok(COLLECTION.info.name);
  assert.ok(COLLECTION.info.description);
  assert.equal(COLLECTION.auth.type, "bearer");
  assert.equal(COLLECTION.auth.bearer[0].value, "{{apiclay_api_key}}");
  assert.equal(COLLECTION.item.length, 9);
  assert.equal(fs.existsSync(path.join(DIR, "LICENSE")), true);
  assert.equal(fs.existsSync(path.join(DIR, "PRIVACY.md")), true);
  assert.match(COLLECTION.info.description, /ApiClay Team/);
  assert.match(COLLECTION.info.description, /hello@apiclay\.com/);
});

test("Every request has valid HTTP method, URL, description, saved example response, and valid test scripts", () => {
  const requests = flattenRequests(COLLECTION.item);
  assert.ok(requests.length >= 60, `Expected at least 60 requests, got ${requests.length}`);

  const validMethods = new Set(["GET", "POST", "PUT", "PATCH", "DELETE", "HEAD", "OPTIONS"]);
  for (const item of requests) {
    assert.ok(item.name, "Request must have a name");
    assert.ok(validMethods.has(item.request.method), `Invalid method in ${item.name}`);
    assert.ok(item.request.description && item.request.description.length > 10, `Missing description in ${item.name}`);
    assert.ok(item.request.url && typeof item.request.url.raw === "string", `Missing url.raw in ${item.name}`);
    assert.ok(Array.isArray(item.request.url.host) && item.request.url.host.length > 0, `Missing url.host in ${item.name}`);
    assert.ok(Array.isArray(item.request.url.path) && item.request.url.path.length > 0, `Missing url.path in ${item.name}`);
    assert.ok(Array.isArray(item.response) && item.response.length >= 1, `Missing saved example response in ${item.name}`);

    for (const ev of item.event || []) {
      assert.ok(Array.isArray(ev.script.exec), `Invalid script in ${item.name}`);
      const code = ev.script.exec.join("\n");
      assert.doesNotThrow(() => new Function("pm", code), `Syntax error in test script for ${item.name}`);
    }
  }
});

test("Collection covers ALL 18 MCP tools, /v1/ REST endpoints, accurate OAuth/Batch/Nonce examples, and Client Apps", () => {
  const requests = flattenRequests(COLLECTION.item);
  const rawUrls = requests.map((r) => `${r.request.method} ${r.request.url.raw}`);

  // Verify ALL 18 MCP tools have dedicated JSON-RPC requests & MCP-Protocol-Version header
  const mcpToolCalls = new Set();
  for (const r of requests) {
    if (r.request.url.raw === "{{base_url}}/v1/mcp" && r.request.body?.raw) {
      assert.ok(
        (r.request.header || []).some(
          (h) => h.key === "MCP-Protocol-Version" && h.value === "2025-06-18"
        ),
        `Missing MCP-Protocol-Version header on ${r.name}`
      );
      const payload = JSON.parse(r.request.body.raw);
      if (payload.method === "tools/call" && payload.params?.name) {
        mcpToolCalls.add(payload.params.name);
        if (payload.params.name === "apiclay_client_app_call") {
          assert.equal(payload.params.arguments.headers, undefined, "apiclay_client_app_call must not pass headers");
        }
        if (payload.params.name === "apiclay_api_create") {
          assert.ok(payload.params.arguments.status === "public" || payload.params.arguments.status === "private");
          assert.equal(typeof payload.params.arguments.is_active, "boolean");
        }
      }
    } else {
      assert.equal(
        (r.request.header || []).some((h) => h.key === "MCP-Protocol-Version"),
        false,
        `Non-MCP request should not send MCP-Protocol-Version: ${r.name}`
      );
    }
  }

  const expectedMcpTools = [
    "apiclay_search_apis",
    "apiclay_describe_api",
    "apiclay_call_api",
    "apiclay_client_apps_list",
    "apiclay_client_app_create",
    "apiclay_client_app_add",
    "apiclay_client_app_update",
    "apiclay_client_app_call",
    "apiclay_monitor_list",
    "apiclay_monitor_create",
    "apiclay_monitor_update",
    "apiclay_monitor_delete",
    "apiclay_webset_create",
    "apiclay_webset_status",
    "apiclay_webset_results",
    "apiclay_extract_url",
    "apiclay_import_spec",
    "apiclay_api_create",
  ];
  assert.equal(mcpToolCalls.size, 18, `Expected exactly 18 MCP tools, found ${mcpToolCalls.size}`);
  for (const toolName of expectedMcpTools) {
    assert.equal(mcpToolCalls.has(toolName), true, `Missing MCP tool request: ${toolName}`);
  }

  // OAuth 2.1 RFC 8414 saved example includes both "none" and "client_secret_post"
  const oauthAs = requests.find(
    (r) => r.request.url.raw === "{{site_url}}/.well-known/oauth-authorization-server"
  );
  assert.ok(oauthAs, "Missing RFC 8414 OAuth authorization server metadata request");
  const oauthAsExample = JSON.parse(oauthAs.response[0].body);
  assert.deepEqual(oauthAsExample.token_endpoint_auth_methods_supported, ["none", "client_secret_post"]);

  // Batch Extract POST saved example uses exact extractLine fields (content_type, result, charged - not ok/content)
  const extractPost = requests.find(
    (r) => r.request.method === "POST" && r.request.url.raw.endsWith("/v1/api/apiclay/extract")
  );
  assert.ok(extractPost, "Missing POST /v1/api/apiclay/extract");
  const extractPostBody = JSON.parse(extractPost.request.body.raw);
  assert.ok(Array.isArray(extractPostBody.urls) && extractPostBody.urls.length >= 2);
  const firstBatchLine = JSON.parse(extractPost.response[0].body.trim().split("\n")[0]);
  assert.equal(firstBatchLine.content_type, "text/markdown; charset=utf-8");
  assert.equal(typeof firstBatchLine.result, "string");
  assert.equal(firstBatchLine.charged, true);
  assert.equal(firstBatchLine.ok, undefined);
  assert.equal(firstBatchLine.content, undefined);

  // Nonce saved example includes expires_in: 300
  const nonceReq = requests.find((r) => r.request.url.raw === "{{base_url}}/v1/client-apps/nonce");
  assert.ok(nonceReq, "Missing POST /v1/client-apps/nonce");
  const nonceExample = JSON.parse(nonceReq.response[0].body);
  assert.equal(nonceExample.expires_in, 300);

  // Extract GET sends ONLY url query param + X-Proxy-Config header
  const extractGet = requests.find(
    (r) => r.request.method === "GET" && r.request.url.raw.includes("/v1/api/apiclay/extract")
  );
  assert.ok(extractGet, "Missing GET /v1/api/apiclay/extract");
  assert.deepEqual(
    extractGet.request.url.query.map((q) => q.key),
    ["url"],
    "Extract GET must only send the 'url' query parameter"
  );
  assert.ok(
    extractGet.request.header.some((h) => h.key === "X-Proxy-Config" && !h.disabled),
    "Extract GET must send X-Proxy-Config"
  );

  // Websets rows query does NOT pass unsupported `status` query param
  const websetRowsReq = requests.find(
    (r) => r.request.method === "GET" && r.request.url.raw.includes("/v1/websets/{{webset_id}}/rows")
  );
  assert.ok(websetRowsReq, "Missing GET /v1/websets/{{webset_id}}/rows");
  assert.equal(
    (websetRowsReq.request.url.query || []).some((q) => q.key === "status"),
    false,
    "Websets /rows must not send unsupported status query param"
  );
  const websetRowsSample = JSON.parse(websetRowsReq.response[0].body);
  assert.equal(websetRowsSample.rows[0].status, "ok");

  // Websets list & detail saved examples match live status="done" & counts={total,done,ok,failed,skipped}
  const websetDetailReq = requests.find(
    (r) => r.request.method === "GET" && r.request.url.raw === "{{base_url}}/v1/websets/{{webset_id}}"
  );
  const websetDetailSample = JSON.parse(websetDetailReq.response[0].body);
  assert.equal(websetDetailSample.webset.status, "done");
  assert.equal(websetDetailSample.webset.counts.ok, 2);
  assert.equal(websetDetailSample.webset.counts.skipped, 0);
  assert.equal(websetDetailSample.webset.counts.succeeded, undefined);

  // Webset pause/resume/cancel saved examples wrap response in { webset: {...} }
  for (const act of ["pause", "resume", "cancel"]) {
    const ctrlReq = requests.find(
      (r) => r.request.method === "POST" && r.request.url.raw === `{{base_url}}/v1/websets/{{webset_id}}/${act}`
    );
    const ctrlSample = JSON.parse(ctrlReq.response[0].body);
    assert.ok(ctrlSample.webset && ctrlSample.webset.webset_id, `Webset ${act} example must wrap under webset`);
  }

  // Create Automation uses required `name` field (not `title`) and wraps saved response in { automation_id, automation }
  const createAutoReq = requests.find(
    (r) => r.request.method === "POST" && r.request.url.raw === "{{base_url}}/v1/automations"
  );
  const createAutoBody = JSON.parse(createAutoReq.request.body.raw);
  assert.equal(createAutoBody.name, "Daily Task Submit");
  assert.equal(createAutoBody.title, undefined);
  const createAutoSample = JSON.parse(createAutoReq.response[0].body);
  assert.ok(createAutoSample.automation && createAutoSample.automation.name === "Daily Task Submit");

  // Monitor run wraps in { run, monitor }; Monitor delete returns { deleted: true } only
  const runMonReq = requests.find(
    (r) => r.request.method === "POST" && r.request.url.raw === "{{base_url}}/v1/monitors/{{monitor_id}}/run"
  );
  const runMonSample = JSON.parse(runMonReq.response[0].body);
  assert.ok(runMonSample.run && runMonSample.monitor);

  const delMonReq = requests.find(
    (r) => r.request.method === "DELETE" && r.request.url.raw === "{{base_url}}/v1/monitors/{{monitor_id}}"
  );
  assert.deepEqual(JSON.parse(delMonReq.response[0].body), { deleted: true });

  // POST /v1/apis saved response matches live { message, company_id, username, warnings }
  const createApiReq = requests.find(
    (r) => r.request.method === "POST" && r.request.url.raw === "{{base_url}}/v1/apis"
  );
  const createApiSample = JSON.parse(createApiReq.response[0].body);
  assert.ok(createApiSample.company_id && Array.isArray(createApiSample.warnings));
  assert.equal(createApiSample.status, undefined);

  // Async run example includes done: true and status: "succeeded"
  const asyncRunReq = requests.find(
    (r) => r.request.method === "GET" && r.request.url.raw === "{{base_url}}/v1/api/apiclay/runs/{{run_id}}"
  );
  const asyncRunSample = JSON.parse(asyncRunReq.response[0].body);
  assert.equal(asyncRunSample.done, true);
  assert.equal(asyncRunSample.status, "succeeded");

  // Account status includes optional disabled days & start_date query params
  const acctReq = requests.find(
    (r) => r.request.method === "GET" && r.request.url.raw.startsWith("{{base_url}}/v1/account/status")
  );
  const acctQueryKeys = (acctReq.request.url.query || []).map((q) => q.key);
  assert.ok(acctQueryKeys.includes("days"));
  assert.ok(acctQueryKeys.includes("start_date"));

  // Secret webhook_secret and client_app_pass are NOT in collection-level plain variables (live in environment as type: secret)
  assert.equal(
    (COLLECTION.variable || []).some((v) => v.key === "webhook_secret"),
    false,
    "webhook_secret must live in environment JSON as type=secret, not collection variables"
  );
  assert.equal(
    (COLLECTION.variable || []).some((v) => v.key === "client_app_pass"),
    false,
    "client_app_pass must live in environment JSON as type=secret, not collection variables"
  );
  assert.equal(
    COLLECTION_RAW.includes("pm.collectionVariables.set('client_app_pass'"),
    false,
    "Test scripts must store client_app_pass in pm.environment, never pm.collectionVariables"
  );
  assert.ok(
    COLLECTION_RAW.includes("pm.environment.set('client_app_pass'"),
    "Client App device/swap test scripts must store client_app_pass via pm.environment.set"
  );

  // Resume Webset includes optional max_cost_credits example body
  const resumeWebsetReq = requests.find(
    (r) => r.request.method === "POST" && r.request.url.raw === "{{base_url}}/v1/websets/{{webset_id}}/resume"
  );
  assert.ok(resumeWebsetReq, "Missing POST /v1/websets/{{webset_id}}/resume");
  const resumeWebsetBody = JSON.parse(resumeWebsetReq.request.body.raw);
  assert.equal(typeof resumeWebsetBody.max_cost_credits, "number");

  // Call API HTML/Live-DOM & Extract Single URL include disabled example control headers
  const expectedDisabledHeaders = ["X-ApiClay-Eval", "X-ApiClay-Intercept-Url", "X-ApiClay-Browser", "X-ApiClay-Extract"];
  const callHtmlReq = requests.find(
    (r) => r.request.method === "GET" && (r.request.header || []).some((h) => h.key === "X-ApiClay-Html") && r.request.url.raw.includes("/v1/api/{{vendor}}/")
  );
  assert.ok(callHtmlReq, "Missing Call API HTML/Live-DOM request");
  for (const hName of expectedDisabledHeaders) {
    assert.ok(
      (callHtmlReq.request.header || []).some((h) => h.key === hName && h.disabled === true),
      `Call API HTML request missing disabled example header ${hName}`
    );
    assert.ok(
      (extractGet.request.header || []).some((h) => h.key === hName && h.disabled === true),
      `Extract Single URL request missing disabled example header ${hName}`
    );
  }

  // Verify ALL /v1/ REST endpoints + gateway + async runs + Client Apps endpoints exist
  const requiredEndpoints = [
    "GET {{base_url}}/.well-known/oauth-protected-resource",
    "GET {{site_url}}/.well-known/oauth-authorization-server",
    "GET {{base_url}}/v1/api/{{vendor}}/{{route_path}}?q={{sample_query}}",
    "POST {{base_url}}/v1/api/{{vendor}}/{{route_path}}",
    "GET {{base_url}}/v1/api/apiclay/runs/{{run_id}}",
    "DELETE {{base_url}}/v1/api/apiclay/runs/{{run_id}}",
    "POST {{base_url}}/v1/api/apiclay/runs/{{run_id}}/approve",
    "POST {{base_url}}/v1/client-apps/nonce",
    "POST {{base_url}}/v1/client-apps/device",
    "POST {{base_url}}/v1/client-apps/swap",
    "GET {{base_url}}/v1/catalog/search?q={{sample_query}}&limit=10",
    "GET {{base_url}}/v1/catalog/{{vendor}}",
    "GET {{base_url}}/v1/account/status?tz=UTC&include_analytics=1",
    "GET {{base_url}}/v1/pricing/catalog",
    "GET {{base_url}}/v1/monitors",
    "POST {{base_url}}/v1/monitors",
    "GET {{base_url}}/v1/monitors/{{monitor_id}}",
    "PUT {{base_url}}/v1/monitors/{{monitor_id}}",
    "POST {{base_url}}/v1/monitors/{{monitor_id}}/run",
    "GET {{base_url}}/v1/monitors/{{monitor_id}}/deliveries",
    "DELETE {{base_url}}/v1/monitors/{{monitor_id}}",
    "GET {{base_url}}/v1/websets",
    "POST {{base_url}}/v1/websets",
    "GET {{base_url}}/v1/websets/{{webset_id}}",
    "GET {{base_url}}/v1/websets/{{webset_id}}/rows?offset=0&limit=50",
    "GET {{base_url}}/v1/websets/{{webset_id}}/export.jsonl",
    "GET {{base_url}}/v1/websets/{{webset_id}}/export.csv",
    "POST {{base_url}}/v1/websets/{{webset_id}}/pause",
    "POST {{base_url}}/v1/websets/{{webset_id}}/resume",
    "POST {{base_url}}/v1/websets/{{webset_id}}/cancel",
    "DELETE {{base_url}}/v1/websets/{{webset_id}}",
    "POST {{base_url}}/v1/import",
    "POST {{base_url}}/v1/apis",
    "GET {{base_url}}/v1/automations",
    "POST {{base_url}}/v1/automations",
    "GET {{base_url}}/v1/automations/runs?limit=20",
  ];
  for (const endpoint of requiredEndpoints) {
    assert.equal(rawUrls.includes(endpoint), true, `Missing required endpoint: ${endpoint}`);
  }
});

test("Environment schema is valid and contains zero real secrets", () => {
  assert.equal(ENVIRONMENT._postman_variable_scope, "environment");
  assert.ok(Array.isArray(ENVIRONMENT.values) && ENVIRONMENT.values.length >= 14);

  const byKey = Object.fromEntries(ENVIRONMENT.values.map((v) => [v.key, v]));
  assert.equal(byKey.base_url.value, "https://api.apiclay.com");
  assert.equal(byKey.apiclay_api_key.type, "secret");
  assert.equal(byKey.apiclay_api_key.value, "apiclay_YOUR_API_KEY");
  // An environment value hides the collection variable that the "create" requests fill in.
  const defaults = Object.fromEntries(COLLECTION.variable.map((v) => [v.key, v.value]));
  for (const key of ["client_app_id", "monitor_id", "webset_id"]) {
    assert.equal(byKey[key], undefined, `${key} must stay out of the environment`);
    assert.ok(defaults[key], `${key} needs a default in the collection`);
  }
  assert.equal(byKey.client_app_pass.type, "secret");
  assert.equal(byKey.client_app_pass.value, "");
  assert.equal(byKey.webhook_secret.type, "secret");
  assert.equal(byKey.webhook_secret.value, "REPLACE_WITH_WEBHOOK_SECRET");

  const allowedIdentifiers = new Set([
    "apiclay_YOUR_API_KEY",
    "apiclay_api_key",
    "apiclay_search_apis",
    "apiclay_describe_api",
    "apiclay_call_api",
    "apiclay_client_apps_list",
    "apiclay_client_app_create",
    "apiclay_client_app_add",
    "apiclay_client_app_update",
    "apiclay_client_app_call",
    "apiclay_monitor_list",
    "apiclay_monitor_create",
    "apiclay_monitor_update",
    "apiclay_monitor_delete",
    "apiclay_webset_create",
    "apiclay_webset_status",
    "apiclay_webset_results",
    "apiclay_extract_url",
    "apiclay_import_spec",
    "apiclay_api_create",
  ]);
  const combined = COLLECTION_RAW + "\n" + ENV_RAW;
  assert.equal(/eyJ[A-Za-z0-9_-]{10,}\.[A-Za-z0-9_-]{10,}\.[A-Za-z0-9_-]{10,}/.test(combined), false);
  const apiclayTokens = combined.match(/apiclay_[A-Za-z0-9_-]+/g) || [];
  for (const tok of apiclayTokens) {
    assert.equal(
      allowedIdentifiers.has(tok),
      true,
      `Unexpected apiclay_* token found (possible leaked secret): ${tok}`
    );
  }
});
