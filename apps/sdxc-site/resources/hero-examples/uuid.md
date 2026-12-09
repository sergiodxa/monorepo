```typescript {% title="app/models/invoices.ts" %}
import type { UUID } from "@sdxc/uuid";

import { isUUID } from "@sdxc/uuid";
import { generateUUID } from "@sdxc/uuid/v7";

export async function createInvoice(db: D1Database, total: number) {
	let id: UUID = generateUUID();
	await db.prepare("INSERT INTO invoices (id, total) VALUES (?, ?)").bind(id, total).run();
	return id;
}

export async function findInvoice(db: D1Database, id: string) {
	if (!isUUID(id)) return null;
	return db.prepare("SELECT * FROM invoices WHERE id = ?").bind(id).first();
}
```
