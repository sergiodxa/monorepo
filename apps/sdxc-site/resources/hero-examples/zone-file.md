```typescript {% title="app/services/dns-import.ts" %}
import { isFailure } from "@sdxc/result";
import { formatRecordData, parse } from "@sdxc/zone-file";

export function importZone(text: string, domain: string) {
	let zone = parse(text, { origin: domain });
	if (isFailure(zone)) return { records: [], errors: [zone.error.message] };

	return {
		records: zone.data.records.map((record) => ({
			name: record.name,
			type: record.type,
			ttl: record.ttl,
			content: formatRecordData(record),
		})),
		errors: zone.data.rejected.map((entry) => `${entry.line}: ${entry.message}`),
	};
}
```
