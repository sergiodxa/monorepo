```typescript {% title="app/services/custom-domains.ts" %}
import { checkCname, resolve, verifyTxtRecord } from "@sdxc/doh";
import { isFailure } from "@sdxc/result";

export async function checkCustomDomain(domain: string, token: string) {
	let [owned, pointed] = await Promise.all([
		verifyTxtRecord(`_verify.${domain}`, token),
		checkCname(domain, "domains.example-hosting.com"),
	]);
	if (isFailure(owned) || isFailure(pointed)) return { status: "dns-error" };
	if (!owned.data) return { status: "waiting-for-txt" };
	if (!pointed.data) return { status: "waiting-for-cname" };

	let answer = await resolve(domain, "A");
	if (isFailure(answer)) return { status: "dns-error" };
	let addresses = answer.data.records.map((record) => record.address);
	return { status: "verified", addresses, ttl: answer.data.ttl };
}
```
