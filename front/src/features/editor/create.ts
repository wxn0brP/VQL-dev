import { $store } from "#store";
import { updateActiveTab } from "#features/queryTabs/tabs.store";
import { createEditor } from "@wxn0brp/flanker-editor";
import "./editor.scss";

function analysisCode(value: string) {
	const marker = value.search(/\/\/====(?:Result|Parsed)====/);
	return marker === -1 ? value : value.slice(0, marker);
}

const initialValue =
	$store.tabs.get().find(tab => tab.id === $store.activeTab.get())?.value ?? "";

export const editor = createEditor({
	element: "#editor",
	value: initialValue,
	onChange: updateActiveTab,
	transformCode: analysisCode,
});
