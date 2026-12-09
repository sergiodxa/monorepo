```typescript {% title="app/services/brand-theme.ts" %}
import { Color } from "@sdxc/color";
import { isFailure } from "@sdxc/result";

const WHITE = Color.rgb(1, 1, 1);

export function brandTheme(input: string): Record<string, string> | null {
	let parsed = Color.parse(input);
	if (isFailure(parsed)) return null;

	let brand = parsed.data;
	let link = brand.ensureContrast(WHITE, 4.5);

	return {
		"--brand": brand.toString(),
		"--brand-hover": brand.darken(0.1).toString(),
		"--brand-ring": brand.withAlpha(0.4).toString(),
		"--brand-text": brand.contrastingText().toString(),
		"--link": isFailure(link) ? "black" : link.data.toString(),
	};
}
```
