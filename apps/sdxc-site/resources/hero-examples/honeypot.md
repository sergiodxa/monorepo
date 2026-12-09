```tsx {% title="app/initializers/router.tsx" %}
import { Honeypot } from "@sdxc/honeypot";
import { honeypot } from "@sdxc/honeypot/middleware";
import { HoneypotFields } from "@sdxc/honeypot/ui";
import { unwrap } from "@sdxc/result";
import { env } from "cloudflare:workers";
import { render } from "remix/middleware/render";
import { createRouter } from "remix/router";

const TRAP = new Honeypot({ secret: env.HONEYPOT_SECRET, minSeconds: 3 });

export const router = createRouter({ middleware: [render(), honeypot(TRAP)] });

router.get("/contact", async (ctx) => {
	let fields = unwrap(await ctx.honeypot.issue());
	return ctx.render(
		<form method="post">
			<HoneypotFields {...fields} />
			<textarea name="message" />
			<button type="submit">Send</button>
		</form>,
	);
});
```
