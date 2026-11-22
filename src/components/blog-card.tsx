import { ArrowUpRight } from "lucide-react";
import Link from "next/link";
import Image from "~/components/site-image";
import { Badge } from "~/components/ui/badge";
import type { Article } from "~/lib/blog";

export type ListedArticle = Pick<
	Article,
	| "title"
	| "slug"
	| "excerpt"
	| "categories"
	| "coverImage"
	| "createdAt"
	| "readingMinutes"
> & { dateLabel: string };

export function BlogCard({ article }: { article: ListedArticle }) {
	return (
		<article className="blog-card">
			<Link
				className="blog-card-link"
				data-cuelume-navigate=""
				href={`/blog/${article.slug}/`}
			>
				<div className="blog-card-copy">
					<div className="blog-meta">
						<time dateTime={article.createdAt}>{article.dateLabel}</time>
						<span aria-hidden="true">·</span>
						<span>{article.readingMinutes} min read</span>
					</div>
					<h3>
						<span>{article.title}</span>
						<ArrowUpRight aria-hidden="true" size={18} strokeWidth={1.8} />
					</h3>
					<p>{article.excerpt}</p>
					{article.categories.length > 0 && (
						<ul aria-label="Categories" className="blog-tags">
							{article.categories.map((item) => (
								<li key={item.slug}>
									<Badge>{item.name}</Badge>
								</li>
							))}
						</ul>
					)}
				</div>
				{article.coverImage && (
					<div aria-hidden="true" className="blog-thumbnail">
						<Image
							alt={article.coverImage.alternativeText || ""}
							height={120}
							placeholder={article.coverImage.placeholder}
							src={article.coverImage.url}
							width={160}
						/>
					</div>
				)}
			</Link>
		</article>
	);
}
