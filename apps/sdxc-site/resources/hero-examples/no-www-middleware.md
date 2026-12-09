```typescript {% title="app/initializers/router.ts" %}
import { log } from "@sdxc/logger/middleware";
import { noWWW } from "@sdxc/no-www-middleware";
import { formData } from "remix/middleware/form-data";
import { createRouter } from "remix/router";

import { logger } from "~/app/initializers/logger";

export function createWebRouter() {
	return createRouter({
		middleware: [noWWW(), log(logger), formData()],
	});
}

// GET https://www.example.com/posts?page=2
// -> 308, Location: https://example.com/posts?page=2
```
