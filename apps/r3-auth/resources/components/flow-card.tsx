/**
 * The card a signed-out step puts its fields in. It is raised off the tinted page, the same
 * surface the account and admin cards use, so a field inside it reads as ready to fill in.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */
import type { Handle, RemixNode } from "remix/component";

import { bg } from "@sdxc/u/color";
import { Card } from "@sdxc/ui";

/** Renders the raised card; its parts are the {@link Card} ones. */
export function FlowCard(handle: Handle<{ children: RemixNode }>) {
	return () => <Card mix={[bg("var(--ui-surface-raised, Canvas)")]}>{handle.props.children}</Card>;
}
