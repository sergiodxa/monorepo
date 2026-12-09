```typescript {% title="app/services/sending-domains.ts" %}
import { checkEmailAuth } from "@sdxc/email-auth";

export async function auditSendingDomain(domain: string) {
	let report = await checkEmailAuth(domain, { dkimSelectors: ["s1", "s2"] });

	let fixes = report.results
		.filter((result) => result.verdict !== "pass")
		.map((result) => ({
			policy: result.policy,
			publishAt: result.name,
			problem: result.problems[0] ?? result.summary,
		}));

	return { domain, ready: report.ok, fixes };
}
```
