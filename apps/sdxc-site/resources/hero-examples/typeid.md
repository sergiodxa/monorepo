```typescript {% title="app/models/users.ts" %}
import type { UUID } from "@sdxc/uuid";

import { TypeID } from "@sdxc/typeid";
import { generateUUID } from "@sdxc/uuid/v7";

export function newUserId(): TypeID<"user"> {
	return TypeID.fromUUID("user", generateUUID());
}

export function toRowId(publicId: string): UUID | null {
	if (!TypeID.isValid(publicId, "user")) return null;
	return TypeID.fromString(publicId, "user").toUUID();
}

let id = newUserId();
id.toString(); // "user_01h455vb4pex5vsknk084sn02q"
toRowId(id.toString()); // "01890a5d-ac96-774b-bcce-b302099a8057"
toRowId("post_01h455vb4pex5vsknk084sn02q"); // null
```
