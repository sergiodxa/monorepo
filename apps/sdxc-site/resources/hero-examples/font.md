```typescript {% title="app/services/og-title.ts" %}
import { parseFont } from "@sdxc/font";
import { isFailure, success } from "@sdxc/result";

export async function layoutTitle(title: string, maxWidth: number) {
	let response = await fetch("https://example.com/fonts/Inter-Bold.ttf");
	let parsed = parseFont(await response.arrayBuffer());
	if (isFailure(parsed)) return parsed;
	let font = parsed.data;

	let size = 72;
	while (size > 32 && font.measure(title, size) > maxWidth) size -= 4;

	let line = font.layout(title, size, { tracking: -1 });
	let paths = line.glyphs.map(({ glyph, x }) => {
		return font.path(glyph, size, 64 + x, 200);
	});
	return success({ size, width: line.width, paths });
}
```
