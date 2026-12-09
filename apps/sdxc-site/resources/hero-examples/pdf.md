```typescript {% title="app/services/invoices/render-pdf.ts" %}
import { PDF } from "@sdxc/pdf";
import { isFailure } from "@sdxc/result";

export function renderInvoice(number: string, total: string, ttf: Uint8Array) {
	let pdf = new PDF({ size: "a4", title: `Invoice ${number}`, lang: "en" });
	let font = pdf.font(ttf);
	if (isFailure(font)) return new Response(font.error.message, { status: 500 });

	let style = { font: font.data, size: 24, y: 60 };
	let page = pdf.page();
	page.rect({ x: 40, y: 40, width: 515, height: 4, fill: "#1d4ed8" });
	page.text(`Invoice ${number}`, { ...style, x: 40 });
	page.text(total, { ...style, x: 555, align: "right" });

	return new Response(pdf.stream(), {
		headers: { "content-type": "application/pdf" },
	});
}
```
