# ApiClay Postman Collection and Environment: REST API, URL Extraction, 18 MCP Tools, and Client Apps

Import the official Postman Collection v2.1 and Environment to test ApiClay's unified REST API gateway, single and batch URL extraction, all 18 hosted MCP JSON-RPC tools, ApiClay `/v1/` REST endpoints (Catalog, Account Status, Pricing, Monitors, Websets, Import, Publish APIs, Automations), and the browser-safe Client Apps pass flow.

## Overview

Developers evaluating ApiClay often want working HTTP requests with real headers, JSON-RPC payloads, response examples, and automated assertions before writing integration code. This package includes a ready-to-import Postman v2.1 collection ([`apiclay.postman_collection.json`](apiclay.postman_collection.json)) and a placeholder-only environment ([`apiclay.postman_environment.json`](apiclay.postman_environment.json)).

- **One API key across every API:** Authenticate once with `Authorization: Bearer {{apiclay_api_key}}` at the collection level.
- **Zero-cost verification and discovery:** Verify your key with MCP `ping`, search APIs via `GET /v1/catalog/search` or `apiclay_search_apis`, check live balance via `GET /v1/account/status`, and inspect proxy rates via `GET /v1/pricing/catalog` at 0 credit cost.
- **All 18 hosted MCP tools:** Dedicated JSON-RPC 2.0 requests with `MCP-Protocol-Version: 2025-06-18` for Search, Describe, Call, all 5 Client App tools, 4 Monitor tools, 3 Webset tools, URL Extraction, Spec Import, and API Listing Create.
- **Full ApiClay `/v1/` REST coverage:** Ready-to-run folders for Catalog, Account Status, Pricing Catalog, Monitors CRUD + Run + Deliveries, Websets CRUD + Rows + Export + Pause/Resume/Cancel, Spec Import, Publish APIs, and Automations.

## Key Features

The collection is organized into nine request folders (60 requests total), each with saved example responses and Postman test scripts (`pm.test`):

1. **Auth, OAuth 2.1 Discovery & Docs**: Verify your buyer key via free MCP `ping` (`POST /v1/mcp`), fetch `GET https://apiclay.com/llms.txt`, and inspect live OAuth 2.1 discovery endpoints (`GET https://api.apiclay.com/.well-known/oauth-protected-resource` per RFC 9728 and `GET https://apiclay.com/.well-known/oauth-authorization-server` per RFC 8414, advertising `token_endpoint_auth_methods_supported: ["none", "client_secret_post"]`, Authorization Code + PKCE `S256`, and Client ID Metadata Document support).
2. **Discover & MCP (JSON-RPC 2.0 - All 18 Tools)**: Run `initialize` (`protocolVersion: "2025-06-18"`), `tools/list`, and all 18 hosted ApiClay MCP tools: `apiclay_search_apis`, `apiclay_describe_api`, `apiclay_call_api`, `apiclay_client_apps_list`, `apiclay_client_app_create`, `apiclay_client_app_add`, `apiclay_client_app_update`, `apiclay_client_app_call`, `apiclay_monitor_list`, `apiclay_monitor_create`, `apiclay_monitor_update`, `apiclay_monitor_delete`, `apiclay_webset_create`, `apiclay_webset_status`, `apiclay_webset_results`, `apiclay_extract_url`, `apiclay_import_spec`, and `apiclay_api_create`.
3. **Call Any Vendor Route**: Execute `GET` and `POST` requests against `https://api.apiclay.com/v1/api/{{vendor}}/{{route_path}}`, Live-DOM HTML-to-Markdown conversion (`X-ApiClay-Html: markdown`, `X-ApiClay-Render: auto`), optional `X-Request-ID` idempotency and `X-ApiClay-Async: true` background execution, plus `GET /v1/api/apiclay/runs/{{run_id}}` polling.
4. **URL Extraction (GET + Batch POST)**: Extract one URL via `GET /v1/api/apiclay/extract?url={{target_url}}` with `X-Proxy-Config`, or up to 20 URLs in one `POST /v1/api/apiclay/extract` call streaming `application/x-ndjson` lines (`index`, `url`, `status`, `content_type`, `result`, `charged`).
5. **Client Apps Pass Flow**: Walk through nonce generation (`nonce` and `expires_in: 300`), device registration (auto-saves `{{client_app_pass}}` and `{{client_app_device_id}}`), calling a permitted route with the 7-day pass, and refreshing the pass via `/v1/client-apps/swap`.
6. **Catalog, Account & Pricing**: Browser-safe `GET /v1/catalog/search`, `GET /v1/catalog/{{vendor}}`, `GET /v1/account/status`, and `GET /v1/pricing/catalog`.
7. **Monitors**: Full monitor lifecycle (`GET/POST /v1/monitors`, `GET/PUT/DELETE /v1/monitors/{{monitor_id}}`, `POST /v1/monitors/{{monitor_id}}/run`, `GET /v1/monitors/{{monitor_id}}/deliveries`).
8. **Websets**: Full bulk job lifecycle (`GET/POST /v1/websets`, `GET/DELETE /v1/websets/{{webset_id}}`, paginated `GET /v1/websets/{{webset_id}}/rows`, `export.jsonl`, `export.csv`, and `pause`/`resume`/`cancel`).
9. **Import, Publish APIs & Automations**: Parse pasted cURL, Postman, OpenAPI, HAR, or Recorder specs via `POST /v1/import`, publish listings via `POST /v1/apis`, and list/create automations and runs via `/v1/automations` and `/v1/automations/runs`.

## Common Use Cases

- **Interactive API exploration:** Search the ApiClay marketplace, inspect route parameters, and run live test calls in Postman before generating SDK code.
- **Debugging HTML extraction, Websets, and Monitors:** Test `X-ApiClay-Html`, `X-ApiClay-Render`, `X-Proxy-Config`, background Webset jobs (up to 10,000 rows), and scheduled change-detection monitors side by side.
- **Testing Client App origin and route rules:** Simulate web `Origin` headers, 7-day pass registration, and pass rotation before shipping your frontend app.
- **CI smoke tests with Newman:** Run the collection in automated pipelines against your private or public ApiClay endpoints.

## Quick Start and Installation

1. Open Postman and click **Import**.
2. Import [`apiclay.postman_collection.json`](apiclay.postman_collection.json) and [`apiclay.postman_environment.json`](apiclay.postman_environment.json).
3. Select **ApiClay Production (Placeholder Variables)** in Postman's environment dropdown.
4. Open the environment and set `apiclay_api_key` (**Current Value only**) to your buyer API key from [apiclay.com/dashboard/keys](https://apiclay.com/dashboard/keys).
5. Run **1. Auth, OAuth 2.1 Discovery & Docs -> Verify Buyer API Key (MCP Ping - Free)** to confirm connectivity without spending credits.

## Configuration and Examples

### Environment variables

| Variable | Default Placeholder | Purpose |
|---|---|---|
| `base_url` | `https://api.apiclay.com` | ApiClay REST API and MCP host |
| `site_url` | `https://apiclay.com` | ApiClay website host (for `/llms.txt` and RFC 8414 metadata) |
| `apiclay_api_key` | `apiclay_YOUR_API_KEY` | Buyer API key (marked `secret`) |
| `vendor` | `example_vendor` | Target vendor username |
| `route_path` | `search` | Route path after `/v1/api/<vendor>/` |
| `sample_query` | `coffee` | Sample `q` query parameter |
| `target_url` | `https://example.com` | Target webpage URL for `/extract` and Websets |
| `proxy_config` | `{"apiclay":"residential","country":"US","cap_bytes":2000000}` | `X-Proxy-Config` header JSON |
| `client_app_id` | `app_YOUR_WEB_APP_ID` | Public Client App ID for Folder 5 |
| `client_app_origin` | `https://your-app.example.com` | Exact `https://` origin configured on the Client App |
| `client_app_pass` | *(empty)* | Auto-populated 7-day device pass (marked `secret`) |
| `run_id` | `run_example01` | Async background run ID for `GET /v1/api/apiclay/runs/{{run_id}}` |
| `monitor_id` | `mon01example` | Monitor ID for Folder 7 and MCP monitor tools |
| `webset_id` | `ws01example` | Webset job ID for Folder 8 and MCP webset tools |
| `webhook_url` | `https://hooks.example.com/apiclay-monitor` | Public `https://` webhook URL for monitor alerts |
| `webhook_secret` | `REPLACE_WITH_WEBHOOK_SECRET` | Webhook HMAC signing secret (marked `secret`) |

`client_app_id`, `monitor_id` and `webset_id` are collection variables, not environment variables: the "create" requests fill them in, and the later requests then use what you created. If you add them to an environment, the environment value wins.

> **Before you press "Run collection":** a full run makes paid calls with your credits (API calls, web page extraction, monitor runs, Websets). It also creates a Client App, API listings, an automation, monitors and Websets in your account, and deletes the monitors and Websets again. Run a single request or a single folder unless you want all of that.

### Run via Newman CLI

```bash
npx newman run apiclay.postman_collection.json \
  -e apiclay.postman_environment.json \
  --env-var "apiclay_api_key=YOUR_KEY" \
  --folder "1. Auth, OAuth 2.1 Discovery & Docs"
```

## Security and Privacy

- **Zero real secrets in version control:** [`apiclay.postman_environment.json`](apiclay.postman_environment.json) contains placeholders only and marks `apiclay_api_key`, `client_app_pass`, and `webhook_secret` as `"type": "secret"`.
- **Keep live keys in Current Value:** When using shared or public Postman workspaces, enter real keys only in Postman's **Current Value** column so they are never synced to **Initial Value**.
- **Client App requests use `noauth` on registration:** Nonce and device registration requests pass only the public `X-ApiClay-App-Id` header, never your buyer API key.

## FAQ

**Does running the Auth, Catalog, Account, or Pricing folders spend credits?**
No. MCP `ping`, `initialize`, `tools/list`, `apiclay_search_apis`, `apiclay_describe_api`, `GET /v1/catalog/*`, `GET /v1/account/status`, `GET /v1/pricing/catalog`, `POST /v1/import`, and `GET /llms.txt` are free.

**Why does `GET /v1/api/apiclay/extract` reject extra query parameters?**
`GET /v1/api/apiclay/extract` accepts only the `url` query parameter. Output format (`X-ApiClay-Html`), render mode (`X-ApiClay-Render`), CSS selector (`X-ApiClay-Html-Selector`), and proxy (`X-Proxy-Config`) must be sent as HTTP headers.

**Why is the proxy object in `POST /v1/websets` different from `X-Proxy-Config`?**
For ApiClay managed proxies, `GET /v1/api/apiclay/extract` accepts `{"apiclay":"residential","country":"US","cap_bytes":2000000}`, whereas `POST /v1/websets` expects `{"visibility":"apiclay","type":"residential","country":"US","cap_bytes":2000000}`. Folder 8 includes the exact Webset schema.

**How many URLs can I extract in one `POST /v1/api/apiclay/extract` call vs a Webset?**
`POST /v1/api/apiclay/extract` streams up to 20 URLs synchronously as NDJSON. For larger jobs up to 10,000 rows (up to 6 MB JSON or CSV), use Folder 8 (`POST /v1/websets`).

## Local Development and Testing

Requires Node.js 18 or later. Validate the Postman v2.1 schema, all 18 MCP tools, all ApiClay `/v1/` REST endpoints, test script syntax, and secret hygiene with:

```bash
node --test test/validate.js
```

## Resources and License

- Author: ApiClay Team
- Support Email: [hello@apiclay.com](mailto:hello@apiclay.com)
- Website: [https://apiclay.com](https://apiclay.com)
- API Marketplace: [https://apiclay.com/discover](https://apiclay.com/discover)
- Buyer API Keys: [https://apiclay.com/dashboard/keys](https://apiclay.com/dashboard/keys)
- Client Apps Dashboard: [https://apiclay.com/dashboard/client-apps](https://apiclay.com/dashboard/client-apps)
- LLM Docs Index: [https://apiclay.com/llms.txt](https://apiclay.com/llms.txt)
- Privacy Notice: [PRIVACY.md](PRIVACY.md) and [https://apiclay.com/privacy](https://apiclay.com/privacy)
- Terms of Service: [https://apiclay.com/terms](https://apiclay.com/terms)
- Contact: [https://apiclay.com/contact](https://apiclay.com/contact)
- License: [MIT](LICENSE)
