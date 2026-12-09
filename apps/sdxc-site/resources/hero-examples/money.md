```typescript {% title="app/services/split-bill.ts" %}
import { allocate, formatAmount, parseAmount, percentOf } from "@sdxc/money";

export function splitBill(input: string, people: number, tip: number) {
	let total = parseAmount(input, "EUR");
	if (total === null) return null;

	let withTip = total + percentOf(total, tip);
	return allocate(withTip, people).map((share) => formatAmount(share, "EUR"));
}

splitBill("42.80", 3, 15); // ["€16.41", "€16.41", "€16.40"]
splitBill("42.805", 3, 15); // null: euros have two decimals
```
