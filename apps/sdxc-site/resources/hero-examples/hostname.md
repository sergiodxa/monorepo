```typescript {% title="app/services/custom-domains.ts" %}
import { HostnameClient } from "@sdxc/hostname";
import { env } from "cloudflare:workers";

const HOSTNAMES = new HostnameClient({
	apiToken: env.CF_API_TOKEN,
	zoneId: env.CF_ZONE_ID,
	metadataKey: "account_id",
});

export async function connectDomain(domain: string, accountId: string) {
	let hostname = await HOSTNAMES.create(domain, accountId);
	let record = HostnameClient.getValidationTxtRecord(hostname);
	return { id: hostname.id, txtName: record?.name, txtValue: record?.value };
}

export async function domainStatus(id: string) {
	let hostname = await HOSTNAMES.status(id);
	if (HostnameClient.isActive(hostname)) return "Live";
	return HostnameClient.getStatusMessage(hostname);
}
```
