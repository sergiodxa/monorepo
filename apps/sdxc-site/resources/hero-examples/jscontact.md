```typescript {% title="app/http/controllers/contacts/import.ts" %}
import { fromVCard, parseVCard } from "@sdxc/jscontact/vcard";
import { isFailure } from "@sdxc/result";

import { saveContact } from "~/app/models/contacts";

export async function importContacts(request: Request) {
	let file = (await request.formData()).get("vcf");
	if (!(file instanceof File)) return new Response("No file", { status: 400 });

	let vcards = parseVCard(await file.text());
	if (isFailure(vcards)) {
		return new Response(vcards.error.message, { status: 422 });
	}

	for (let card of vcards.data.map(fromVCard)) {
		await saveContact({ name: card.name?.full ?? "Unnamed", card });
	}
	return Response.json({ imported: vcards.data.length });
}
```
