```typescript {% title="app/initializers/router.ts" %}
import { trailingSlash } from "@sdxc/trailing-slash-middleware";
import { createRouter } from "remix/router";

export const webRouter = createRouter({ middleware: [trailingSlash()] });

webRouter.get("/posts", () => new Response("All posts"));

// GET /posts/?page=2 -> 308, Location: /posts?page=2
// GET /posts///      -> 308, Location: /posts
// GET /posts         -> "All posts"
```
