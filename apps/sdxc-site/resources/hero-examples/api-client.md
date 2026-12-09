```typescript {% title="app/services/catalog.ts" %}
import { APIClient } from "@sdxc/api-client";
import { env } from "cloudflare:workers";

class Catalog extends APIClient {
	constructor(private token: string) {
		super(new URL("https://api.example.com/v1/"));
	}

	protected override async before(request: Request): Promise<Request> {
		request.headers.set("Authorization", `Bearer ${this.token}`);
		return request;
	}

	async product(id: string): Promise<Response> {
		return await this.get(`products/${id}`);
	}
}

export const catalog = new Catalog(env.CATALOG_TOKEN);
```
