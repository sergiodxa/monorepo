```typescript {% title="app/initializers/router.ts" %}
import { lazy } from "@sdxc/lazy-route";
import { createRouter } from "remix/router";

import { requireAdmin } from "~/app/http/middleware/require-admin";
import routes from "~/routes/web";

export const router = createRouter();

router.map(
	routes.home,
	lazy(() => import("~/app/http/controllers/home")),
);
router.map(
	routes.search,
	lazy(() => import("~/app/http/controllers/search")),
);
router.map(
	routes.admin,
	lazy(() => import("~/app/http/controllers/admin"), [requireAdmin]),
);
```
