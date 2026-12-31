/**
 * The alert in the tones people meet, with an action, and with more text than one line holds.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Stories } from "@sdxc/stories";

import { CircleAlertIcon, CircleCheckIcon } from "@sdxc/icons";

import { Alert } from "./alert.js";
import { Button } from "./button.js";

export default {
	success: () => (
		<Alert color="success">
			<Alert.Icon>
				<CircleCheckIcon />
			</Alert.Icon>
			<Alert.Content>
				<Alert.Title>Domain verified</Alert.Title>
			</Alert.Content>
		</Alert>
	),
	dangerWithAction: () => (
		<Alert color="danger" live="assertive">
			<Alert.Icon>
				<CircleAlertIcon />
			</Alert.Icon>
			<Alert.Content>
				<Alert.Title>We could not charge your card</Alert.Title>
				<Alert.Description>
					Visa ending 4242 was declined on 14 September. Invoices stay open for seven days before
					the workspace drops to the free plan.
				</Alert.Description>
			</Alert.Content>
			<Alert.Action>
				<Button color="danger" size="sm">
					Update card
				</Button>
			</Alert.Action>
		</Alert>
	),
} satisfies Stories;
