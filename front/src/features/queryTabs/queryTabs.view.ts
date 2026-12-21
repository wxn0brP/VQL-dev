import { setQuery } from "#features/editor";
import { $store, QueryTab } from "#store";
import { UiComponent } from "@wxn0brp/flanker-ui";
import { updateActiveTab } from "./tabs.store";
import "./queryTabs.scss";

export function addTab() {
	const tab: QueryTab = {
		id: crypto.randomUUID(),
		name: `Query ${$store.tabs.get().length + 1}`,
		value: `q = {\n\t\n};;`,
	};
	$store.tabs.set([
		...$store.tabs.get(),
		tab,
	]);
	$store.activeTab.set(tab.id);
	setQuery(tab.value);
}

class QueryTabsView implements UiComponent {
	element: HTMLDivElement;

	mount() {
		this.element = document.querySelector("#query-tabs");
		const render = () => this.render();
		$store.tabs.subscribe(render);
		$store.activeTab.subscribe(render);

		this.element.addEventListener("click", event => {
			const target = event.target as HTMLElement;
			if (target.closest(".qt-add")) {
				addTab();
				return;
			}
			const close = target.closest<HTMLElement>(".qt-close");
			if (close) {
				const id = close.parentElement!.dataset.id!;
				const tabs = $store.tabs.get().filter(tab => tab.id !== id);
				if (!tabs.length) return;
				$store.tabs.set(tabs);
				if ($store.activeTab.get() === id) $store.activeTab.set(tabs[0].id);
				setQuery(tabs[0].value);
				return;
			}
			const item = target.closest<HTMLElement>(".qt-tab");
			if (!item) return;
			const id = item.dataset.id!;
			if (id === $store.activeTab.get()) return;
			updateActiveTab(
				$store.tabs.get().find(t => t.id === $store.activeTab.get())?.value ??
					"",
			);
			$store.activeTab.set(id);
			setQuery($store.tabs.get().find(tab => tab.id === id)?.value ?? "");
		});

		this.element.addEventListener("dblclick", event => {
			const item = (event.target as HTMLElement).closest<HTMLElement>(
				".qt-tab",
			);
			if (!item) return;
			const id = item.dataset.id!;
			const tabs = $store.tabs.get();
			const index = tabs.findIndex(tab => tab.id === id);
			if (index === -1) return;
			const name = prompt("Tab name", tabs[index].name);
			if (!name) return;
			const next = [
				...tabs,
			];
			next[index] = {
				...next[index],
				name,
			};
			$store.tabs.set(next);
		});

		this.render();
	}

	render() {
		const tabs = $store.tabs.get();
		const active = $store.activeTab.get();
		this.element.innerHTML =
			tabs
				.map(
					tab =>
						`<div class="qt-tab${tab.id === active ? " active" : ""}" data-id="${tab.id}"><span>${tab.name}</span><button class="qt-close" title="Close">x</button></div>`,
				)
				.join("") + '<button class="qt-add" title="New tab">+</button>';
	}
}

export const queryTabsView = new QueryTabsView();
