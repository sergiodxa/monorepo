```typescript {% title="bootstrap/worker.ts" %}
import { createD1DatabaseAdapter } from "@sdxc/data-table-d1";
import { column as c, Database, table } from "remix/data-table";

const users = table({
	name: "users",
	columns: {
		id: c.integer().primaryKey(),
		email: c.varchar(255),
		settings: c.json(),
		active: c.boolean(),
	},
});

export default {
	async fetch(request, env) {
		let db = new Database(createD1DatabaseAdapter(env.DB));
		let active = await db.findMany(users, { where: { active: true } });
		return Response.json(active);
	},
} satisfies ExportedHandler<Env>;
```
