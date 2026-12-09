```typescript {% title="app/initializers/router.ts" %}
import { createLogger } from "@sdxc/logger";
import { log } from "@sdxc/logger/middleware";
import { inject } from "@sdxc/trace-context";
import { trace } from "@sdxc/trace-context/middleware";
import { createRouter } from "remix/router";

const LOGGER = createLogger({ service: "api" });

export const apiRouter = createRouter({ middleware: [log(LOGGER), trace()] });

apiRouter.get("/items", async (ctx) => {
	let headers = new Headers({ Accept: "application/json" });
	inject(headers);
	let response = await fetch("https://inventory.example.com/items", { headers });
	let items = await response.json();
	return Response.json({ traceId: ctx.trace.traceId, items });
});
```
