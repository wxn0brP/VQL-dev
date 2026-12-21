import { $store } from "#store";
import type { Editor } from "@wxn0brp/flanker-editor";
import {
	fetchCollectionSamples,
	generatedTypes,
	inferCollectionTypes,
	regenerateTypes,
} from "./types";

const STORAGE_KEY = "vql-dev-editor-types";

interface SavedType {
	name: string;
	content: string;
}

function escapeHtml(value: string) {
	return value
		.replaceAll("&", "&amp;")
		.replaceAll("<", "&lt;")
		.replaceAll(">", "&gt;")
		.replaceAll('"', "&quot;");
}

function loadTypes(): SavedType[] {
	try {
		return JSON.parse(localStorage.getItem(STORAGE_KEY) ?? "[]");
	} catch {
		return [];
	}
}

function saveTypes(types: SavedType[]) {
	localStorage.setItem(STORAGE_KEY, JSON.stringify(types));
}

function safeName(name: string) {
	return name.replace(/[^a-zA-Z0-9_.-]/g, "_");
}

function typePath(name: string) {
	return "file:///user-types/" + safeName(name);
}

export function initTypeUpload(client: Pick<Editor, "addLib" | "removeLib">) {
	let types = loadTypes();
	for (const type of types) client.addLib(typePath(type.name), type.content);

	const button = qs<HTMLButtonElement>("#eb-types");
	const panel = document.createElement("div");
	panel.id = "editor-types";
	panel.innerHTML = `
		<div class="et-header">
			<strong>Types</strong>
			<button type="button" class="et-close">x</button>
		</div>
		<p class="et-hint">Drop .d.ts files here or choose files</p>
		<input type="file" class="et-file" accept=".d.ts,.ts" multiple>
		<div class="et-actions">
			<button type="button" class="et-generate">Generate from collection</button>
			<button type="button" class="et-regenerate">Regenerate VQL types</button>
		</div>
		<div class="et-list"></div>
		<textarea class="et-preview" readonly hidden></textarea>
	`;
	document.body.appendChild(panel);

	const list = panel.querySelector<HTMLElement>(".et-list")!;
	const input = panel.querySelector<HTMLInputElement>(".et-file")!;
	const preview = panel.querySelector<HTMLTextAreaElement>(".et-preview")!;

	function render() {
		const generated = [
			...generatedTypes,
		].map(([name, content]) => ({
			name: `VQL/${name}.d.ts`,
			content,
			generated: true,
		}));
		const uploaded = types.map(type => ({
			name: type.name,
			content: type.content,
			generated: false,
		}));
		const all = [
			...generated,
			...uploaded,
		];
		list.innerHTML = all.length
			? all
					.map(
						type =>
							`<div class="et-item"><button type="button" class="et-view" data-name="${escapeHtml(type.name)}">${escapeHtml(type.name)}</button>${type.generated ? "" : `<button type="button" class="et-remove" data-name="${escapeHtml(type.name)}">x</button>`}</div>`,
					)
					.join("")
			: '<div class="et-empty">No types uploaded</div>';
	}

	function register(name: string, content: string) {
		name = safeName(name);
		types = types.filter(type => type.name !== name);
		types.push({
			name,
			content,
		});
		client.addLib(typePath(name), content);
		saveTypes(types);
		render();
	}

	async function addFiles(files: FileList | File[]) {
		for (const file of Array.from(files))
			register(file.name, await file.text());
	}

	button.addEventListener("click", () => panel.classList.toggle("open"));
	panel
		.querySelector<HTMLButtonElement>(".et-close")!
		.addEventListener("click", () => panel.classList.remove("open"));
	input.addEventListener("change", () => {
		void addFiles(input.files ?? []);
		input.value = "";
	});
	panel
		.querySelector<HTMLButtonElement>(".et-regenerate")!
		.addEventListener("click", () => void regenerateTypes());
	panel
		.querySelector<HTMLButtonElement>(".et-generate")!
		.addEventListener("click", async () => {
			const db = $store.selectedAdapter.get();
			const collection = $store.selectedCollection.get();
			if (!db || !collection) {
				alert("Choose an adapter and collection first.");
				return;
			}
			try {
				const documents = await fetchCollectionSamples(db, collection);
				const name = `${db}_${collection}.d.ts`;
				register(name, inferCollectionTypes(db, collection, documents));
			} catch (error: any) {
				alert("Failed to generate types: " + error.message);
			}
		});
	list.addEventListener("click", event => {
		const target = event.target as HTMLElement;
		const view = target.closest<HTMLButtonElement>(".et-view");
		if (view) {
			const name = view.dataset.name!;
			const generated = generatedTypes.get(
				name.replace(/^VQL\//, "").replace(/\.d\.ts$/, ""),
			);
			const content =
				generated ?? types.find(type => type.name === name)?.content ?? "";
			preview.value = content;
			preview.hidden = false;
			return;
		}
		const remove = target.closest<HTMLButtonElement>(".et-remove");
		if (!remove) return;
		const name = remove.dataset.name!;
		client.removeLib(typePath(name));
		types = types.filter(type => type.name !== name);
		saveTypes(types);
		render();
	});

	const editorElement = qs("#editor");
	editorElement.addEventListener("dragover", event => {
		event.preventDefault();
		editorElement.classList.add("drag-over");
	});
	editorElement.addEventListener("dragleave", () =>
		editorElement.classList.remove("drag-over"),
	);
	editorElement.addEventListener("drop", event => {
		event.preventDefault();
		editorElement.classList.remove("drag-over");
		if (event.dataTransfer?.files.length)
			void addFiles(event.dataTransfer.files);
	});

	render();
}
