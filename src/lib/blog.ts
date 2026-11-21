import "server-only";
import type { BlocksContent } from "@strapi/blocks-react-renderer";
import { cache } from "react";
import { loadPublishedArticles } from "~/lib/strapi";

export type Article = {
	title: string;
	slug: string;
	excerpt: string;
	content: BlocksContent;
	createdAt: string;
	publishedAt: string;
	updatedAt: string;
	coverImage: {
		url: string;
		placeholder?: string;
		alternativeText?: string | null;
		width?: number | null;
		height?: number | null;
	} | null;
	categories: { name: string; slug: string }[];
	readingMinutes: number;
	plainText: string;
};

export const getArticles = cache(loadPublishedArticles);

export function articleUrl(slug: string) {
	return `https://deiondz.com/blog/${slug}/`;
}

export function formatDate(date: string) {
	return new Intl.DateTimeFormat("en-IN", {
		day: "numeric",
		month: "short",
		year: "numeric",
		timeZone: "Asia/Kolkata",
	}).format(new Date(date));
}
