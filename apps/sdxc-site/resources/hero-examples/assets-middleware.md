```tsx {% title="app/initializers/router.tsx" %}
import { createAssetResolver } from "@pitlane/assets";
import manifest from "@pitlane/assets/manifest";
import { assets } from "@sdxc/assets-middleware";
import { render } from "remix/middleware/render";
import { createRouter } from "remix/router";

import { Document } from "~/resources/layouts/document";

const resolver = createAssetResolver(manifest);

export const webRouter = createRouter({
	middleware: [
		assets(resolver, {
			stylesheets: "resources/layouts/document.tsx",
			script: "bootstrap/browser.ts",
		}),
		render({ assets: resolver }),
	],
});

webRouter.get("/", (ctx) => ctx.render(<Document assets={ctx.assets} />));
```
