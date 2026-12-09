```tsx {% title="resources/components/checkout-flow.tsx" %}
import type { Handle } from "remix/component";

import { Diagram } from "@sdxc/diagram/ui";

const FLOW = `sequenceDiagram
	Browser->>+API: POST /checkout
	API->>+Stripe: Create a payment intent
	Stripe-->>-API: client_secret
	API-->>-Browser: 201 Created`;

export function CheckoutFlow(handle: Handle) {
	return () => (
		<figure>
			<Diagram source={FLOW} alt="How a checkout reaches Stripe" />
			<figcaption>Every checkout makes one call to Stripe.</figcaption>
		</figure>
	);
}
```
