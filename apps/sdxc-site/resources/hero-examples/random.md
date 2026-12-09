```typescript {% title="app/services/daily-puzzle.ts" %}
import { createRandom } from "@sdxc/random";

const WORDS = ["crane", "slate", "pious", "lunar", "fjord"];

export function dailyPuzzle(date: string) {
	let random = createRandom(`puzzle:${date}`);

	return {
		word: random.pick(WORDS),
		bonus: random.int(10, 50),
		hints: random.shuffle(["vowels", "first-letter", "last-letter"]),
	};
}

dailyPuzzle("2026-12-08"); // the same puzzle for every player, every run
```
