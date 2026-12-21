import { $store, QueryTab } from "#store";

const TABS_KEY = "vql-dev-query-tabs";

interface SavedTabs {
	tabs: QueryTab[];
	activeTab: string;
}

function loadTabs(): SavedTabs {
	try {
		const saved = JSON.parse(localStorage.getItem(TABS_KEY) || "null");
		if (saved?.tabs?.length) {
			for (const tab of saved.tabs)
				if (!tab.value?.trim()) tab.value = "q = {\n\t\n};;";
			if (!saved.tabs.some((tab: QueryTab) => tab.id === saved.activeTab))
				saved.activeTab = saved.tabs[0].id;
			return saved;
		}
	} catch {}
	const tab: QueryTab = {
		id: crypto.randomUUID(),
		name: "Query 1",
		value: "q = {\n\t\n};;",
	};
	return {
		tabs: [
			tab,
		],
		activeTab: tab.id,
	};
}

const initial = loadTabs();
$store.tabs.set(initial.tabs);
$store.activeTab.set(initial.activeTab);

let saveTimer: ReturnType<typeof setTimeout>;

export function persistTabs() {
	clearTimeout(saveTimer);
	saveTimer = setTimeout(() => {
		localStorage.setItem(
			TABS_KEY,
			JSON.stringify({
				tabs: $store.tabs.get(),
				activeTab: $store.activeTab.get(),
			}),
		);
	}, 250);
}

export function updateActiveTab(value: string) {
	const tabs = $store.tabs.get();
	const id = $store.activeTab.get();
	const index = tabs.findIndex(tab => tab.id === id);
	if (index === -1 || tabs[index].value === value) return;
	const next = [
		...tabs,
	];
	next[index] = {
		...next[index],
		value,
	};
	$store.tabs.set(next);
	persistTabs();
}
