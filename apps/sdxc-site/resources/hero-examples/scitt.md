```typescript {% title="app/services/releases/publish-sbom.ts" %}
import type { SigningKey } from "@sdxc/scitt";

import { isFailure } from "@sdxc/result";
import { attachReceipts, signStatement, TransparencyService } from "@sdxc/scitt";

const SERVICE = new TransparencyService("https://transparency.example");

export async function publishSBOM(subject: string, sbom: Uint8Array, key: SigningKey) {
	let statement = await signStatement({
		issuer: "https://vendor.example",
		subject,
		contentType: "application/spdx+json",
		payload: sbom,
		key,
	});
	if (isFailure(statement)) return statement;
	let receipt = await SERVICE.submit(statement.data);
	if (isFailure(receipt)) return receipt;
	return attachReceipts(statement.data, [receipt.data]);
}
```
