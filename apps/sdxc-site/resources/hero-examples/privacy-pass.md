```typescript {% title="app/http/controllers/downloads.ts" %}
import { env } from "cloudflare:workers";
import { PrivacyPass } from "@sdxc/privacy-pass";
import { KVRedemptionStore } from "@sdxc/privacy-pass/kv";
import { isSuccess } from "@sdxc/result";

const PRIVACY_PASS = new PrivacyPass({
	issuer: "demo-pat.issuer.cloudflare.com",
	store: new KVRedemptionStore(env.CACHE, { prefix: "privacy-pass:" }),
});

export async function download(request: Request): Promise<Response> {
	let token = request.headers.get("Authorization");
	let redeemed = await PRIVACY_PASS.redeem(token);
	if (isSuccess(redeemed)) return fetch("https://cdn.example.com/app.zip");

	let challenge = await PRIVACY_PASS.challenge();
	if (!isSuccess(challenge)) return new Response(null, { status: 503 });
	return new Response("Token required", {
		status: 401,
		headers: { "WWW-Authenticate": challenge.data },
	});
}
```
