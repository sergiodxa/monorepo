```typescript {% title="app/http/controllers/api/orders.ts" %}
import { defineProblems } from "@sdxc/problem";
import * as s from "remix/data-schema";

export const problems = defineProblems("https://docs.example.com/errors/", {
	outOfCredit: {
		slug: "out-of-credit",
		status: 403,
		title: "You do not have enough credit",
		extensions: s.object({ balance: s.number() }),
	},
});

export function placeOrder(balance: number, total: number): Response {
	if (balance < total) {
		return problems.outOfCredit({
			detail: `Your balance is ${balance}, but that costs ${total}.`,
			extensions: { balance },
		});
	}
	return Response.json({ status: "placed" }, { status: 201 });
}
```
