```typescript {% title="app/http/controllers/soundtrack.ts" %}
import { encodeWav, renderSong } from "@sdxc/synth";
import { createAction } from "remix/router";

import routes from "~/routes/web";

export default createAction(routes.soundtrack, () => {
	let samples = renderSong(
		{ seed: 7, style: "lofi", key: "A2", mode: "dorian", duration: 150 },
		{ sampleRate: 22_050 },
	);
	return new Response(encodeWav(samples, 22_050), {
		headers: { "Content-Type": "audio/wav" },
	});
});
```
