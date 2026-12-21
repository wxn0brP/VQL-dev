import { UiComponent } from "@wxn0brp/flanker-ui";
import "./server-config.scss";

type Mode = "web" | "http";

interface Profile {
	name: string;
	mode: Mode;
	portOrUrl: string;
	endpoint: string;
	manual: boolean;
	adapters: string;
	headers: Record<string, string> | null;
	body: Record<string, string> | null;
}

const PROFILE_KEY = "vql-dev-server-profiles";

function loadProfiles(): Profile[] {
	try {
		return JSON.parse(localStorage.getItem(PROFILE_KEY) || "[]");
	} catch {
		return [];
	}
}

function hasRequiredParams(): boolean {
	const p = new URLSearchParams(
		location.hash.slice(1) || window.location.search,
	);
	return (
		p.has("server") || p.has("url") || p.has("s") || p.has("p") || p.has("port")
	);
}

function buildKvRow(listEl: HTMLElement): HTMLDivElement {
	const row = document.createElement("div");
	row.className = "kv-row";

	const key = document.createElement("input");
	key.type = "text";
	key.placeholder = "Key";
	key.className = "kv-key";
	key.autocomplete = "off";
	key.spellcheck = false;

	const sep = document.createElement("span");
	sep.textContent = ":";
	sep.className = "kv-sep";

	const value = document.createElement("input");
	value.type = "text";
	value.placeholder = "Value";
	value.className = "kv-value";
	value.autocomplete = "off";
	value.spellcheck = false;

	const del = document.createElement("button");
	del.type = "button";
	del.textContent = "×";
	del.className = "kv-del";
	del.addEventListener("click", () => row.remove());

	row.append(key, sep, value, del);
	listEl.appendChild(row);
	key.focus();
	return row;
}

function collectKv(listEl: HTMLElement): Record<string, string> | null {
	const rows = listEl.querySelectorAll<HTMLDivElement>(".kv-row");
	if (!rows.length) return null;
	const result: Record<string, string> = {};
	rows.forEach(row => {
		const k = (row.querySelector(".kv-key") as HTMLInputElement).value.trim();
		const v = (row.querySelector(".kv-value") as HTMLInputElement).value.trim();
		if (k) result[k] = v;
	});
	return Object.keys(result).length ? result : null;
}

class ServerConfigView implements UiComponent {
	element: HTMLDivElement;
	form: HTMLFormElement;

	mount() {
		this.element = document.qs("#server-config-overlay");
		this.form = this.element.qs("#server-config-form");

		this.element.addEventListener("click", e => {
			if (e.target === this.element) this.close();
		});

		this.element.qs("#server-config-cancel").on("click", () => this.close());

		this.form.addEventListener("submit", e => {
			e.preventDefault();
			this._apply();
		});

		this.form
			.querySelectorAll<HTMLInputElement>(`input[name="mode"]`)
			.forEach(radio => {
				radio.addEventListener("change", () =>
					this._onModeChange(radio.value as Mode),
				);
			});

		const manualToggle = this.form.qi(`#http-manual-toggle`);
		manualToggle?.addEventListener("change", () => {
			const section = this.form.qs("#http-manual-section");
			section.hidden = !manualToggle.checked;
		});

		this.form
			.querySelectorAll<HTMLButtonElement>(".kv-add-btn")
			.forEach(btn => {
				btn.addEventListener("click", () => {
					const target = btn.dataset.target;
					const listEl = this.form.qs(`#kv-${target}`);
					buildKvRow(listEl);
				});
			});

		const profiles = document.createElement("div");
		profiles.className = "server-config-profiles";
		profiles.innerHTML = `
			<select id="profile-select"><option value="">Profile...</option></select>
			<button type="button" id="profile-save">Save</button>
			<button type="button" id="profile-delete">Delete</button>
		`;
		this.form.insertBefore(
			profiles,
			this.form.querySelector(".server-config-actions"),
		);
		this.renderProfiles();
		this.form
			.qs<HTMLSelectElement>("#profile-select")
			.addEventListener("change", event => {
				const name = (event.target as HTMLSelectElement).value;
				if (name) this.loadProfile(name);
			});
		this.form
			.qs("#profile-save")
			.addEventListener("click", () => this.saveProfile());
		this.form.qs("#profile-delete").addEventListener("click", () => {
			const name = this.form.qs<HTMLSelectElement>("#profile-select").value;
			if (!name) return;
			localStorage.setItem(
				PROFILE_KEY,
				JSON.stringify(loadProfiles().filter(profile => profile.name !== name)),
			);
			this.renderProfiles();
		});

		if (!hasRequiredParams()) this.open();
	}

	renderProfiles() {
		const select = this.form.qs<HTMLSelectElement>("#profile-select");
		const current = select.value;
		select.innerHTML =
			'<option value="">Profile...</option>' +
			loadProfiles()
				.map(
					profile => `<option value="${profile.name}">${profile.name}</option>`,
				)
				.join("");
		select.value = current;
	}

	saveProfile() {
		const name = prompt("Profile name", "Server");
		if (!name) return;
		const profiles = loadProfiles().filter(profile => profile.name !== name);
		profiles.push({
			name,
			mode:
				(this.form.qi(`input[name="mode"]:checked`)?.value as Mode) ?? "web",
			portOrUrl: this.form.qi("#http-port").value.trim(),
			endpoint: this.form.qi("#http-endpoint").value.trim(),
			manual: this.form.qi("#http-manual-toggle").checked,
			adapters: this.form.qi("#http-adapters").value.trim(),
			headers: collectKv(this.form.qs("#kv-headers")),
			body: collectKv(this.form.qs("#kv-body")),
		});
		localStorage.setItem(PROFILE_KEY, JSON.stringify(profiles));
		this.renderProfiles();
		this.form.qs<HTMLSelectElement>("#profile-select").value = name;
	}

	loadProfile(name: string) {
		const profile = loadProfiles().find(item => item.name === name);
		if (!profile) return;
		const radio = this.form.qi<HTMLInputElement>(
			`input[name="mode"][value="${profile.mode}"]`,
		);
		if (radio) {
			radio.checked = true;
			this._onModeChange(profile.mode);
		}
		this.form.qi("#http-port").value = profile.portOrUrl;
		this.form.qi("#http-endpoint").value = profile.endpoint;
		this.form.qi("#http-adapters").value = profile.adapters;
		const manual = this.form.qi<HTMLInputElement>("#http-manual-toggle");
		manual.checked = profile.manual;
		this.form.qs("#http-manual-section").hidden = !profile.manual;
		for (const [target, values] of [
			[
				"headers",
				profile.headers,
			],
			[
				"body",
				profile.body,
			],
		] as const) {
			const list = this.form.qs(`#kv-${target}`);
			list.innerHTML = "";
			for (const [key, value] of Object.entries(values ?? {})) {
				const row = buildKvRow(list);
				row.querySelector<HTMLInputElement>(".kv-key")!.value = key;
				row.querySelector<HTMLInputElement>(".kv-value")!.value = value;
			}
		}
	}

	_onModeChange(mode: Mode) {
		this.form
			.querySelectorAll<HTMLElement>(".mode-section")
			.forEach(section => {
				section.hidden = section.dataset.mode !== mode;
			});
	}

	open() {
		this.element.classList.add("active");
		const firstRadio = this.form.qi(`input[name="mode"]`);
		if (firstRadio) {
			firstRadio.checked = true;
			this._onModeChange(firstRadio.value as Mode);
		}
	}

	close() {
		this.element.classList.remove("active");
	}

	_apply() {
		const mode = this.form.qi(`input[name="mode"]:checked`)?.value as Mode;
		if (!mode) return;

		const params = new URLSearchParams();

		if (mode === "web") {
			params.set("p", "web");
		} else if (mode === "http") {
			const portOrUrl = this.form.qi("#http-port").value.trim();
			if (!portOrUrl) return;
			params.set("p", portOrUrl);

			const endpoint = this.form.qi("#http-endpoint").value.trim();
			if (endpoint && endpoint !== "/VQL") params.set("ep", endpoint);

			const manualToggle = this.form.qi("#http-manual-toggle");
			if (manualToggle.checked) {
				const adapters = this.form.qi("#http-adapters").value.trim();
				if (adapters) params.set("ml", adapters);
			}

			const headers = collectKv(this.form.qs("#kv-headers"));
			if (headers) params.set("h", btoa(JSON.stringify(headers)));

			const body = collectKv(this.form.qs("#kv-body"));
			if (body) params.set("b", btoa(JSON.stringify(body)));
		}

		window.location.href = `${window.location.pathname}#${params.toString()}`;
	}
}

const lastHash = location.hash;

window.addEventListener("hashchange", () => {
	if (location.hash !== lastHash) location.reload();
});

export const serverConfigView = new ServerConfigView();
