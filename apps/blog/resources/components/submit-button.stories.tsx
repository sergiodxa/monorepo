/**
 * The button that sends a form, before it is pressed and in Spanish, where its words run longer.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Stories } from "@sdxc/stories";

import { SubmitButton } from "~/resources/components/submit-button";

export default {
	english: () => <SubmitButton label="Send message" pendingLabel="Sending…" />,
	spanish: () => <SubmitButton label="Enviar invitación" pendingLabel="Enviando…" />,
} satisfies Stories;
