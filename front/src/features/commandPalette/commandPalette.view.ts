import {
	VQL_parse,
	VQL_reset,
	VQL_run,
	VQL_runSelection,
} from "#features/editor";
import { editor } from "#features/editor/create";
import { addTab } from "#features/queryTabs/queryTabs.view";
import { SNIPPETS, insertSnippet } from "#features/snippets";
import { $store } from "#store";
import { UiComponent } from "@wxn0brp/flanker-ui";
import "./commandPalette.scss";

interface Command {
	title: string;
	hint: string;
	run: () => void;
}

class CommandPaletteView implements UiComponent {
	element: HTMLDivElement;
	input: HTMLInputElement;
	list: HTMLDivElement;
	filtered: Command[] = [];
	index = 0;

	mount() {
		this.element = document.createElement("div");
		this.element.id = "command-palette";
		this.element.innerHTML =
			'<input class="cp-input" placeholder="Command..." autocomplete="off"><div class="cp-list"></div>';
		document.body.appendChild(this.element);
		this.input = this.element.querySelector<HTMLInputElement>(".cp-input")!;
		this.list = this.element.querySelector<HTMLDivElement>(".cp-list")!;

		document.addEventListener("keydown", event => {
			if ((event.ctrlKey || event.metaKey) && event.key.toLowerCase() === "p") {
				event.preventDefault();
				this.open();
			}
		});
		this.input.addEventListener("input", () => this.render());
		this.input.addEventListener("keydown", event => {
			if (event.key === "ArrowDown") {
				event.preventDefault();
				this.index = (this.index + 1) % Math.max(this.filtered.length, 1);
				this.render();
			} else if (event.key === "ArrowUp") {
				event.preventDefault();
				this.index =
					(this.index - 1 + Math.max(this.filtered.length, 1)) %
					Math.max(this.filtered.length, 1);
				this.render();
			} else if (event.key === "Enter") {
				event.preventDefault();
				this.filtered[this.index]?.run();
				this.close();
			} else if (event.key === "Escape") {
				this.close();
			}
		});
		this.list.addEventListener("mousedown", event => {
			const item = (event.target as HTMLElement).closest<HTMLElement>(
				".cp-item",
			);
			if (!item) return;
			event.preventDefault();
			this.filtered[Number(item.dataset.index)]?.run();
			this.close();
		});
		this.element.addEventListener("mousedown", event => {
			if (event.target === this.element) this.close();
		});
	}

	open() {
		this.element.classList.add("active");
		this.input.value = "";
		this.render();
		this.input.focus();
	}

	close() {
		this.element.classList.remove("active");
	}

	buildCommands(): Command[] {
		const commands: Command[] = [
			{
				title: "Run query",
				hint: "Ctrl+Enter",
				run: () => void VQL_run(),
			},
			{
				title: "Run selection",
				hint: "editor",
				run: () => void VQL_runSelection(),
			},
			{
				title: "Format query",
				hint: "Ctrl+K",
				run: () => editor.format(),
			},
			{
				title: "Parse query",
				hint: "editor",
				run: VQL_parse,
			},
			{
				title: "Reset query",
				hint: "editor",
				run: () => VQL_reset(),
			},
			{
				title: "New tab",
				hint: "tabs",
				run: addTab,
			},
			{
				title: "Bookmark current query",
				hint: "bookmarks",
				run: () => {
					const name = prompt("Bookmark name", "Query");
					if (!name) return;
					$store.bookmarks.set([
						...$store.bookmarks.get(),
						{
							id: crypto.randomUUID(),
							name,
							query: editor.getValue(),
						},
					]);
				},
			},
		];
		for (const snippet of SNIPPETS)
			commands.push({
				title: `Snippet: ${snippet.name}`,
				hint: "snippet",
				run: () => insertSnippet(snippet),
			});
		for (const adapter of $store.adapters.get())
			commands.push({
				title: `Adapter: ${adapter.logic_id}`,
				hint: "adapter",
				run: () => $store.selectedAdapter.set(adapter.logic_id),
			});
		for (const bookmark of $store.bookmarks.get())
			commands.push({
				title: `Bookmark: ${bookmark.name}`,
				hint: "bookmark",
				run: () => editor.setValue(bookmark.query),
			});
		return commands;
	}

	render() {
		const query = this.input.value.toLowerCase();
		this.filtered = this.buildCommands().filter(item =>
			item.title.toLowerCase().includes(query),
		);
		this.index = Math.min(this.index, Math.max(this.filtered.length - 1, 0));
		this.list.innerHTML = this.filtered
			.map(
				(item, index) =>
					`<div class="cp-item${index === this.index ? " active" : ""}" data-index="${index}">${item.title}<span>${item.hint}</span></div>`,
			)
			.join("");
	}
}

export const commandPaletteView = new CommandPaletteView();
