```typescript {% title="app/services/og-image.ts" %}
import type { Font } from "@sdxc/font";

import { png } from "@sdxc/png";
import { Canvas, color, Path } from "@sdxc/raster";

export async function renderCard(title: string, font: Font): Promise<Response> {
	let canvas = new Canvas(1200, 630);
	canvas.fillRect(0, 0, 1200, 630, color("#0b0c10"));
	canvas.fillPath(Path.roundedRect(80, 80, 1040, 470, 32), color("oklch(0.52 0.17 275)"));
	canvas.text(title, {
		font,
		size: 76,
		minSize: 52,
		maxLines: 2,
		maxWidth: 880,
		x: 600,
		y: 300,
		align: "center",
		paint: color("#f4f4f6"),
	});
	return new Response(await png.encode(canvas.toImage()), {
		headers: { "content-type": "image/png" },
	});
}
```
