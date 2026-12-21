import { UiComponent } from "@wxn0brp/flanker-ui";
import { editor } from "./editor/create";
import { commandPaletteView } from "./commandPalette/commandPalette.view";
import { adapterBodyView } from "./adapterBody/adapterBody.view";
import { adaptersListView } from "./adaptersList/adaptersList.view";
import { adapterMetaView } from "./adapterBody/adapterMeta.view";
import { adapterResultView } from "./adapterBody/adapterResult.view";
import { queryHistoryView } from "./queryHistory/queryHistory.view";
import { queryInspectorView } from "./queryInspector/queryInspector.view";
import { queryTabsView } from "./queryTabs/queryTabs.view";
import { serverConfigView } from "./serverConfig/serverConfig.view";
import { initTypeUpload } from "./editor/typeUpload";

const components: UiComponent[] = [
	serverConfigView,
	adaptersListView,
	adapterBodyView,
	adapterMetaView,
	adapterResultView,
	queryHistoryView,
	queryTabsView,
	queryInspectorView,
	commandPaletteView,
];

components.forEach(component => component.mount());
initTypeUpload(editor);
