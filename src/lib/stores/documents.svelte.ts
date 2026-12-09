import type { JSONContent } from '@tiptap/core';
import { storage } from '#lib/storage/index.ts';
import type { DocMeta, DocRecord } from '#lib/types.ts';
import { uid } from '#lib/utils/id.ts';
import { WELCOME_MARKDOWN } from './welcome';

export type NewDocInput = Partial<Omit<DocRecord, 'id' | 'createdAt' | 'updatedAt'>>;

function blankDoc(input: NewDocInput = {}): DocRecord {
	const now = Date.now();
	return {
		id: uid('d'),
		title: '',
		icon: '',
		cover: null,
		parentId: null,
		favorite: false,
		trashedAt: null,
		createdAt: now,
		updatedAt: now,
		font: 'sans',
		fullWidth: false,
		smallText: false,
		content: null,
		pendingMarkdown: null,
		...input
	};
}

class DocumentsStore {
	all = $state<DocMeta[]>([]);
	ready = $state(false);

	active = $derived(this.all.filter((d) => !d.trashedAt));
	trashed = $derived(
		this.all.filter((d) => d.trashedAt).sort((a, b) => (b.trashedAt ?? 0) - (a.trashedAt ?? 0))
	);
	favorites = $derived(this.active.filter((d) => d.favorite));
	recent = $derived([...this.active].sort((a, b) => b.updatedAt - a.updatedAt).slice(0, 8));

	#initPromise: Promise<void> | null = null;

	init() {
		this.#initPromise ??= (async () => {
			this.all = await storage.listDocuments();
			if (this.all.length === 0 && !localStorage.getItem('yo:seeded')) {
				localStorage.setItem('yo:seeded', '1');
				await this.create({
					title: 'Welcome to YourOffice',
					icon: '👋',
					cover: 'linear-gradient(135deg, #667eea 0%, #764ba2 100%)',
					pendingMarkdown: WELCOME_MARKDOWN
				});
			}
			this.ready = true;
		})();
		return this.#initPromise;
	}

	get(id: string | null | undefined): DocMeta | undefined {
		return id ? this.all.find((d) => d.id === id) : undefined;
	}

	children(parentId: string | null): DocMeta[] {
		return this.active
			.filter((d) => {
				if (parentId !== null) return d.parentId === parentId;
				// Root level, including orphans whose parent no longer exists or is trashed.
				const parent = this.get(d.parentId);
				return !parent || !!parent.trashedAt;
			})
			.sort((a, b) => a.createdAt - b.createdAt);
	}

	/** Ancestors from root to the parent of `id`. */
	breadcrumbs(id: string): DocMeta[] {
		const trail: DocMeta[] = [];
		let cur = this.get(this.get(id)?.parentId);
		const seen = new Set<string>();
		while (cur && !seen.has(cur.id)) {
			seen.add(cur.id);
			trail.unshift(cur);
			cur = this.get(cur.parentId);
		}
		return trail;
	}

	descendants(id: string): DocMeta[] {
		const out: DocMeta[] = [];
		const walk = (pid: string) => {
			for (const d of this.all.filter((x) => x.parentId === pid)) {
				out.push(d);
				walk(d.id);
			}
		};
		walk(id);
		return out;
	}

	displayTitle(doc: Pick<DocMeta, 'title'> | undefined) {
		return doc?.title?.trim() || 'Untitled';
	}

	#upsertMeta(doc: DocRecord) {
		const { content: _c, pendingMarkdown: _p, ...meta } = doc;
		const i = this.all.findIndex((d) => d.id === doc.id);
		if (i === -1) this.all.push(meta);
		else this.all[i] = meta;
	}

	async load(id: string): Promise<DocRecord | null> {
		return storage.getDocument(id);
	}

	async create(input: NewDocInput = {}): Promise<DocRecord> {
		const doc = blankDoc(input);
		await storage.saveDocument(doc);
		this.#upsertMeta(doc);
		return doc;
	}

	/** Read-modify-write against storage so metadata and content edits never clobber each other. */
	async update(id: string, patch: Partial<DocRecord>, touch = true): Promise<DocRecord | null> {
		const doc = await storage.getDocument(id);
		if (!doc) return null;
		const next: DocRecord = { ...doc, ...patch, id, updatedAt: touch ? Date.now() : doc.updatedAt };
		await storage.saveDocument(next);
		this.#upsertMeta(next);
		return next;
	}

	saveContent(id: string, content: JSONContent) {
		return this.update(id, { content, pendingMarkdown: null });
	}

	async duplicate(id: string): Promise<DocRecord | null> {
		const doc = await storage.getDocument(id);
		if (!doc) return null;
		const { id: _id, createdAt: _c, updatedAt: _u, ...rest } = doc;
		return this.create({ ...rest, title: `${this.displayTitle(doc)} (copy)`, favorite: false });
	}

	async trash(id: string) {
		const now = Date.now();
		for (const d of [this.get(id), ...this.descendants(id)]) {
			if (d && !d.trashedAt) await this.update(d.id, { trashedAt: now }, false);
		}
	}

	async restore(id: string) {
		const doc = this.get(id);
		if (!doc) return;
		const stamp = doc.trashedAt;
		// Restore the parent chain if it is trashed, otherwise move to the root.
		const parent = this.get(doc.parentId);
		await this.update(id, { trashedAt: null, parentId: parent ? parent.id : null }, false);
		if (parent?.trashedAt) await this.restore(parent.id);
		for (const d of this.descendants(id)) {
			if (d.trashedAt === stamp) await this.update(d.id, { trashedAt: null }, false);
		}
	}

	async deleteForever(id: string) {
		for (const d of [...this.descendants(id), this.get(id)]) {
			if (!d) continue;
			await storage.deleteDocument(d.id);
			this.all = this.all.filter((x) => x.id !== d.id);
		}
	}

	async emptyTrash() {
		for (const d of this.trashed) await this.deleteForever(d.id);
	}

	async move(id: string, parentId: string | null) {
		if (id === parentId || (parentId && this.descendants(id).some((d) => d.id === parentId)))
			return;
		await this.update(id, { parentId }, false);
	}
}

export const documents = new DocumentsStore();
export { blankDoc };
