```typescript {% title="app/http/controllers/reports/show.ts" %}
import { Policies, vary } from "@sdxc/http/cache";
import { respond } from "@sdxc/http/negotiate";
import { csv, json } from "@sdxc/http/response";
import { notFound } from "@sdxc/http/response/json";

import { findReport, toCsv } from "~/app/models/reports";

export async function showReport(request: Request, id: string) {
	let report = await findReport(id);
	if (!report) return notFound({ error: "Report not found" });

	let response = respond(request, {
		json: () => json(report),
		csv: () => csv(toCsv(report)),
		default: () => json(report),
	});

	vary(response.headers, "Accept");
	response.headers.set("Cache-Control", Policies.revalidate().toString());
	return response;
}
```
