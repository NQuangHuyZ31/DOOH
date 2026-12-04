export interface DocsTableSpec {
	headers: string[];
	rows: string[][];
}

export interface DocsCallout {
	type: 'info' | 'warning' | 'success';
	title: string;
	body: string;
}

export interface DocsSection {
	id?: string;
	heading: string;
	paragraphs?: string[];
	steps?: string[];
	bullets?: string[];
	checklist?: string[];
	codeBlock?: { label: string; code: string };
	callout?: DocsCallout;
	image?: { src: string; caption: string };
	table?: DocsTableSpec;
}

export interface DocsArticle {
	slug: string;
	categoryId: string;
	title: string;
	summary: string;
	roles: string[];
	readMinutes: number;
	sections: DocsSection[];
}

export interface DocsCategory {
	id: string;
	title: string;
	shortTitle: string;
	description: string;
	articles: DocsArticle[];
}
