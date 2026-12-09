```typescript {% title="app/models/tenant.ts" %}
import { createSQLStorageDatabaseAdapter } from "@sdxc/data-table-sqlstorage";
import { generateUUID } from "@sdxc/uuid/v7";
import { DurableObject } from "cloudflare:workers";
import { Database } from "remix/data-table";

import { profiles, users } from "~/database/schema";

export class Tenant extends DurableObject {
	#db = new Database(createSQLStorageDatabaseAdapter(this.ctx.storage.sql));

	async register(email: string) {
		let id = generateUUID();
		await this.#db.create(users, { id, email });
		await this.#db.create(profiles, { user_id: id, email });
		return id;
	}

	async listUsers() {
		return this.#db.findMany(users, { orderBy: ["email", "asc"] });
	}
}
```
