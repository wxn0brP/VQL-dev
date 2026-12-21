import { $store, QueryInfo } from "#store";
import { UiComponent } from "@wxn0brp/flanker-ui";
import "./queryInspector.scss";

class QueryInspectorView implements UiComponent {
	element: HTMLDivElement;

	mount() {
		this.element = document.querySelector("#query-inspector");
		$store.lastQuery.subscribe(info => this.render(info));
	}

	render(info: QueryInfo | null) {
		if (!info) {
			this.element.innerHTML = "";
			return;
		}
		this.element.innerHTML = `
<details class="qi-box"${info.error ? " open" : ""}>
	<summary>Query inspector - ${info.time} ms${info.error ? " - error" : ""}</summary>
	<div class="qi-grid">
		<div><h3>Request</h3><pre>${escapeText(info.request)}</pre></div>
		<div><h3>Response</h3><pre>${escapeText(info.error ?? info.response)}</pre></div>
	</div>
</details>
`;
	}
}

function escapeText(value: any) {
	const text =
		typeof value === "string" ? value : (JSON.stringify(value, null, 2) ?? "");
	return text
		.replaceAll("&", "&amp;")
		.replaceAll("<", "&lt;")
		.replaceAll(">", "&gt;");
}

export const queryInspectorView = new QueryInspectorView();
