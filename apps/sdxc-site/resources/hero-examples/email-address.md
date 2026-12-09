```typescript {% title="app/services/signups.ts" %}
import { parseEmailAddress } from "@sdxc/email-address";
import { checkDisposable } from "@sdxc/email-address/disposable";
import { checkMailServer } from "@sdxc/email-address/mail-server";
import { suggestDomain } from "@sdxc/email-address/typo";
import { isFailure, success } from "@sdxc/result";

export async function checkSignupEmail(input: string) {
	let parsed = parseEmailAddress(input);
	if (isFailure(parsed)) return parsed;

	let allowed = checkDisposable(parsed.data);
	if (isFailure(allowed)) return allowed;

	let servers = await checkMailServer(parsed.data.domain);
	if (isFailure(servers)) return servers;

	return success({
		address: parsed.data.address,
		didYouMean: suggestDomain(parsed.data)?.address,
	});
}
```
