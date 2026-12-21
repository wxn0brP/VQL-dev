import { setQuery } from "#features/editor";
import { setCollectionTypes } from "#features/editor/types";
import { $store } from "#store";
import { UiComponent } from "@wxn0brp/flanker-ui";
import "./queryHistory.scss";
import { defaultFetchUrl } from "#init";

const HISTORY_KEY = "vql-query-history/" + getKeyByConfig();
const BOOKMARK_KEY = "vql-query-bookmarks";

try {
	$store.bookmarks.set(JSON.parse(localStorage.getItem(BOOKMARK_KEY) || "[]"));
} catch {}
$store.bookmarks.subscribe(bookmarks =>
	localStorage.setItem(BOOKMARK_KEY, JSON.stringify(bookmarks)),
);

function getKeyByConfig() {
	if (defaultFetchUrl.toLowerCase() === "web") return "web";
	const sp = new URLSearchParams(window.location.search);
	if (sp.has("ml")) return defaultFetchUrl + "/?ml=" + sp.get("ml");
	return defaultFetchUrl;
}

class QueryHistoryView implements UiComponent {
	element: HTMLDivElement;
	filter = "";

	mount() {
		this.element = document.querySelector("#query-history");
		const search = document.createElement("input");
		search.className = "query-history-search";
		search.placeholder = "Filter queries";
		search.addEventListener("input", () => {
			this.filter = search.value.toLowerCase();
			this.render();
		});
		this.element.before(search);
		this.render();

		this.element.addEventListener("dblclick", e => {
			const target = e.target as HTMLElement;
			const item = target.closest<HTMLElement>(".query-history-item");
			if (!item) return;
			const name = prompt("Bookmark name", "Query");
			if (!name) return;
			$store.bookmarks.set([
				...$store.bookmarks.get(),
				{
					id: crypto.randomUUID(),
					name,
					query: "q = " + item.getAttribute("data-query") + ";;",
				},
			]);
		});

		this.element.addEventListener("click", e => {
			const target = e.target as HTMLElement;
			if (target.matches(".query-history-item")) {
				e.stopPropagation();
				setQuery("q = " + target.getAttribute("data-query") + ";;");
				setCollectionTypes();
				return;
			}
			const remove = target.closest<HTMLElement>(".qh-bookmark-del");
			if (remove) {
				$store.bookmarks.set(
					$store.bookmarks
						.get()
						.filter(entry => entry.id !== remove.dataset.id),
				);
				return;
			}
			const bookmark = target.closest<HTMLElement>(".qh-bookmark");
			if (bookmark) {
				const item = $store.bookmarks
					.get()
					.find(entry => entry.id === bookmark.dataset.id);
				if (item) setQuery(item.query);
			}
		});

		$store.bookmarks.subscribe(() => this.render());
		$store.history.subscribe(() => this.render());
		$store.history.set(JSON.parse(localStorage.getItem(HISTORY_KEY) || "[]"));
		$store.history.subscribe(val =>
			localStorage.setItem(HISTORY_KEY, JSON.stringify(val)),
		);
	}

	render() {
		this.element.innerHTML = "";
		for (const bookmark of $store.bookmarks.get()) {
			const item = document.createElement("div");
			item.className = "qh-bookmark";
			item.dataset.id = bookmark.id;
			item.textContent = bookmark.name;
			const remove = document.createElement("button");
			remove.className = "qh-bookmark-del";
			remove.dataset.id = bookmark.id;
			remove.textContent = "x";
			item.appendChild(remove);
			this.element.appendChild(item);
		}
		const history = $store.history.get().toReversed();
		for (const query of history) {
			let textContent = transformHistoryEntry(query, 2);
			if (textContent.startsWith('"') && textContent.endsWith('"'))
				textContent = textContent.slice(1, -1);
			if (this.filter && !textContent.toLowerCase().includes(this.filter))
				continue;
			const item = document.createElement("pre");
			item.classList.add("query-history-item");
			item.setAttribute("data-query", transformHistoryEntry(query, 4));
			item.textContent = textContent;
			this.element.appendChild(item);
		}
	}
}

export function transformHistoryEntry(query: string, padding: number) {
	query = JSON.stringify(JSON.parse(query), null, padding);
	query = query.replace(/"([a-zA-Z_$][a-zA-Z0-9_$]*)":/g, "$1:");
	return query;
}

export const queryHistoryView = new QueryHistoryView();
