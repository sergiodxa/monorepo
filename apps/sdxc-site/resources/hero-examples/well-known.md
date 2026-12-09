```typescript {% title="app/initializers/router.ts" %}
import { serve, wellKnown } from "@sdxc/well-known/middleware";
import { define, protectedResourceMetadata } from "@sdxc/well-known/oauth-protected-resource";
import { createRouter } from "remix/router";

const RESOURCE = define({
	resource: new URL("https://api.example.com"),
	authorizationServers: [new URL("https://auth.example.com")],
	scopesSupported: ["read", "write"],
});

export const apiRouter = createRouter({
	middleware: [
		wellKnown({
			"oauth-protected-resource": serve(protectedResourceMetadata, () => RESOURCE),
		}),
	],
});
// GET /.well-known/oauth-protected-resource -> 200 application/json, with ETag
```
