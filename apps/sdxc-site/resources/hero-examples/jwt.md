```typescript {% title="app/services/session-token.ts" %}
import { JWK, JWT } from "@sdxc/jwt";
import { createR2KeyStorage } from "@sdxc/jwt/r2";
import { env } from "cloudflare:workers";

export class SessionToken extends JWT {
	get email() {
		return this.parser.string("email");
	}
}

export async function issueSessionToken(user: { id: string; email: string }) {
	let keys = await JWK.signingKeys(createR2KeyStorage(env.KEYS));
	let token = new SessionToken({
		iss: "https://acme.com",
		sub: user.id,
		email: user.email,
		iat: "0s",
		exp: "1h",
	});
	return token.sign(JWK.Algorithm.ES256, keys);
}
```
