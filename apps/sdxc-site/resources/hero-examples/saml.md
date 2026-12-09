```typescript {% title="app/services/sso/verify-sign-in.ts" %}
import type { Certificate, ReplayStore } from "@sdxc/saml";

import { isFailure } from "@sdxc/result";
import { verifyResponse } from "@sdxc/saml";

export async function verifySignIn(
	xml: string,
	requestId: string,
	certificates: Certificate[],
	replay: ReplayStore,
) {
	let result = await verifyResponse(xml, {
		certificates,
		replay,
		inResponseTo: requestId,
		decryptionKey: null,
		audience: "https://app.example.com/saml/metadata",
		destination: "https://app.example.com/saml/acs",
		recipient: "https://app.example.com/saml/acs",
		clock: { now: new Date(), skew: "60 seconds" },
	});
	if (isFailure(result)) return null;
	return result.data.attribute("email");
}
```
