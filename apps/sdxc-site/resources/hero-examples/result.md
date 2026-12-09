```typescript {% title="app/services/divide.ts" %}
import type { Result } from "@sdxc/result";

import { failure, isFailure, success } from "@sdxc/result";

function divide(a: number, b: number): Result<number, Error> {
	if (b === 0) return failure(new Error("Division by zero"));
	return success(a / b);
}

let result = divide(10, 0);
if (isFailure(result)) console.error(result.error.message);
else console.log(result.data);
```
