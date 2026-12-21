import { createStore } from "@wxn0brp/flanker-ui";
import { AdaptersList_Entry } from "./features/adaptersList/types";

type SortDirection = "asc" | "desc" | "original";

export interface QueryTab {
	id: string;
	name: string;
	value: string;
}

export interface Bookmark {
	id: string;
	name: string;
	query: string;
}

export interface QueryInfo {
	request: any;
	response: any;
	time: number;
	error?: string;
}

export const $store = createStore({
	selectedAdapter: null as string,
	selectedCollection: null as string,
	adapters: [] as AdaptersList_Entry[],
	history: [] as string[],
	tableSort: {
		column: null,
		direction: "original" as SortDirection,
	},
	tabs: [] as QueryTab[],
	activeTab: "" as string,
	bookmarks: [] as Bookmark[],
	tablePage: 0,
	hiddenColumns: [] as string[],
	lastQuery: null as QueryInfo | null,
});
