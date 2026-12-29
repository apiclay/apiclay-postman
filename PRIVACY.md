# Privacy Notice: ApiClay Postman Collection and Environment

**Author:** ApiClay Team  
**Support and Privacy Contact:** [hello@apiclay.com](mailto:hello@apiclay.com) | [https://apiclay.com/contact](https://apiclay.com/contact)  
**Full Privacy Policy:** [https://apiclay.com/privacy](https://apiclay.com/privacy)

## Data Processed by This Collection

This Postman Collection (`apiclay.postman_collection.json`) and Environment (`apiclay.postman_environment.json`) contain static request definitions and placeholder variables only. No analytics, telemetry, or third-party tracking scripts are included.

When you execute requests inside Postman or Newman against `https://api.apiclay.com` or `https://apiclay.com`, only the request parameters, headers, and payloads you configure are transmitted to ApiClay.

## Upstream API, Webset, Monitor, and MCP Forwarding

- **Gateway and MCP Route Calls:** Calling `/v1/api/<vendor>/<path>`, `apiclay_call_api`, or `apiclay_client_app_call` forwards your request parameters to the chosen upstream API provider through ApiClay's gateway. ApiClay strips your `Authorization` header and never forwards your buyer API key upstream.
- **Webpage Extraction (`/v1/api/apiclay/extract`) and Websets (`/v1/websets`):** Target URLs and row payloads are fetched and processed via ApiClay using your configured `X-Proxy-Config` or `proxy` object. If you supply your own proxy credentials, ApiClay uses them only for that request (never saving them to your ApiClay proxy list), and they may remain encrypted inside a background Webset job record until that Webset is deleted.
- **Catalog, Account, Pricing, Monitors, Import, APIs, Automations, and Discovery:** Requests to `/llms.txt`, `/.well-known/oauth-protected-resource`, `/.well-known/oauth-authorization-server`, `/v1/catalog/*`, `/v1/account/status`, `/v1/pricing/catalog`, `/v1/monitors/*`, `/v1/import`, `/v1/apis`, `/v1/automations/*`, and read-only MCP tools communicate with ApiClay (with monitor webhooks delivered only to the `https://` URL you configure).

## Credential Hygiene and OAuth 2.1 Note

- **Buyer API Key in Postman:** This collection authenticates requests using your personal ApiClay Buyer API key (`Authorization: Bearer {{apiclay_api_key}}`), except Client App registration requests which use public `app_*` IDs. `apiclay_api_key`, `client_app_pass`, and `webhook_secret` are marked `"type": "secret"` with placeholders or empty values only. Never place live credentials in Postman's **Initial Value** column in shared workspaces.
- **OAuth 2.1 Discovery Endpoints:** Folder 1 includes read-only inspection requests for ApiClay's RFC 9728 (`https://api.apiclay.com/.well-known/oauth-protected-resource`) and RFC 8414 (`https://apiclay.com/.well-known/oauth-authorization-server`) OAuth 2.1 metadata, which serve supported MCP clients (such as ChatGPT, Cursor, Claude, Claude Code, and VS Code). All buyer API keys and OAuth-issued keys can be revoked at [https://apiclay.com/dashboard/keys](https://apiclay.com/dashboard/keys).

## Contact

For privacy requests, deletion inquiries, or security reports, email [hello@apiclay.com](mailto:hello@apiclay.com) or visit [https://apiclay.com/contact](https://apiclay.com/contact).
