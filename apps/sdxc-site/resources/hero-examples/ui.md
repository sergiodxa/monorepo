```tsx {% title="resources/components/invite-card.tsx" %}
import type { Handle } from "remix/component";

import { hstack } from "@sdxc/u";
import { Badge, Button, Card, TextField } from "@sdxc/ui";

export function InviteCard(handle: Handle<{ seatsLeft: number }>) {
	return () => (
		<Card>
			<Card.Header>
				<Card.Title>Invite your team</Card.Title>
				<Badge color="success">{handle.props.seatsLeft} seats left</Badge>
			</Card.Header>
			<Card.Content>
				<form method="post" mix={hstack({ gap: 2, align: "end" })}>
					<TextField type="email" name="email" required>
						<TextField.Label>Email address</TextField.Label>
					</TextField>
					<Button type="submit">Send invite</Button>
				</form>
			</Card.Content>
		</Card>
	);
}
```
