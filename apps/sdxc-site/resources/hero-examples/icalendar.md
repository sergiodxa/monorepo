```typescript {% title="app/http/controllers/maintenance/feed.ts" %}
import { calendarResponse, utc } from "@sdxc/icalendar";

import { listMaintenance } from "~/app/models/maintenance";

export async function maintenanceFeed() {
	let windows = await listMaintenance();
	return calendarResponse({
		productId: "-//Acme//Status//EN",
		name: "Acme maintenance",
		refreshInterval: { hours: 1 },
		timeZones: [],
		events: windows.map((window) => ({
			uid: `${window.id}@status.acme.com`,
			dtstamp: window.updatedAt,
			start: utc(window.startsAt),
			end: utc(window.endsAt),
			summary: window.title,
			properties: [],
		})),
		components: [],
		properties: [],
	});
}
```
