import { ArrowLeft } from "lucide-react";
import type { Metadata } from "next";
import { draftMode } from "next/headers";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ArticleBody } from "~/components/article-body";
import { ArticleReactions } from "~/components/article-reactions";
import { ArticleReadingProgress } from "~/components/article-reading-progress";
import { BlogCard, type ListedArticle } from "~/components/blog-card";
import { BlogList } from "~/components/blog-list";
import { BlogSubscription } from "~/components/blog-subscription";
import { ShareArticle } from "~/components/share-article";
import Image from "~/components/site-image";
import { Badge } from "~/components/ui/badge";
import { type Article, articleUrl, formatDate } from "~/lib/blog";
import { getBlogPageArticles } from "~/lib/blog-preview";

type Props = { params: Promise<{ slug?: string[] }> };
const morePostsCount = 3;

function toListed({
	content: _content,
	plainText: _plainText,
	updatedAt: _updatedAt,
	publishedAt: _publishedAt,
	...article
}: Article): ListedArticle {
	return { ...article, dateLabel: formatDate(article.createdAt) };
}
export const dynamic = "force-dynamic";

export async function generateMetadata({ params }: Props): Promise<Metadata> {
	if ((await draftMode()).isEnabled) {
		return {
			title: "Article preview | Deion D'Souza",
			robots: { index: false, follow: false },
		};
	}
	const { slug } = await params;
	if (!slug?.length) {
		return {
			title: "Blog | Deion D'Souza",
			description: "Articles and notes by Deion D'Souza.",
			alternates: {
				canonical: "/blog/",
				types: { "application/rss+xml": "/blog/feed.xml" },
			},
			openGraph: {
				title: "Blog | Deion D'Souza",
				description: "Articles and notes by Deion D'Souza.",
				url: "/blog/",
				type: "website",
			},
			twitter: {
				title: "Blog | Deion D'Souza",
				description: "Articles and notes by Deion D'Souza.",
			},
		};
	}
	const article = (await getBlogPageArticles()).find(
		(item) => item.slug === slug[0],
	);
	if (slug.length !== 1 || !article) notFound();
	const images = article.coverImage
		? [
				{
					url: article.coverImage.url,
					alt: article.coverImage.alternativeText || article.title,
				},
			]
		: [{ url: "/og-image-1200x630.jpg" }];
	return {
		title: `${article.title} | Deion D'Souza`,
		description: article.excerpt,
		alternates: {
			canonical: articleUrl(article.slug),
			types: { "application/rss+xml": "/blog/feed.xml" },
		},
		openGraph: {
			title: article.title,
			description: article.excerpt,
			type: "article",
			url: articleUrl(article.slug),
			publishedTime: article.createdAt,
			modifiedTime: article.updatedAt,
			authors: ["Deion D'Souza"],
			images,
		},
		twitter: {
			card: "summary_large_image",
			title: article.title,
			description: article.excerpt,
			images,
		},
	};
}

export default async function BlogPage({ params }: Props) {
	const { slug } = await params;
	const preview = (await draftMode()).isEnabled;
	const articles = await getBlogPageArticles();
	if (!slug?.length) {
		const listed = articles.map(toListed);
		return (
			<>
				<header className="blog-heading profile-header">
					<Image
						alt="Deion D'Souza"
						className="profile-avatar"
						height={80}
						priority
						src="/deiondz-pfp.png"
						width={80}
					/>
					<div>
						<h1>Blog</h1>
						<p className="tagline">Notes on design, engineering, and growth.</p>
						<div className="profile-links">
							<Link data-cuelume-navigate="" href="/">
								By Deion D&apos;Souza
							</Link>
						</div>
					</div>
				</header>
				{!preview && <BlogSubscription />}
				<BlogList articles={listed} />
			</>
		);
	}
	const article = articles.find((item) => item.slug === slug[0]);
	if (slug.length !== 1 || !article) notFound();
	// Articles are already sorted newest first by creation date.
	const morePosts = articles
		.filter((item) => item.slug !== article.slug)
		.slice(0, morePostsCount)
		.map(toListed);
	const structuredData = {
		"@context": "https://schema.org",
		"@type": "BlogPosting",
		headline: article.title,
		description: article.excerpt,
		datePublished: article.createdAt,
		dateModified: article.updatedAt,
		mainEntityOfPage: articleUrl(article.slug),
		author: {
			"@type": "Person",
			name: "Deion D'Souza",
			url: "https://deiondz.com/",
		},
		...(article.coverImage ? { image: article.coverImage.url } : {}),
	};
	return (
		<>
			<script // biome-ignore lint/security/noDangerouslySetInnerHtml: serialized JSON-LD escapes HTML delimiters
				dangerouslySetInnerHTML={{
					__html: JSON.stringify(structuredData).replace(/</g, "\\u003c"),
				}}
				type="application/ld+json"
			/>
			<article>
				<header className="article-heading">
					<Link className="article-back" data-cuelume-navigate="" href="/blog/">
						<ArrowLeft aria-hidden="true" size={16} strokeWidth={1.8} />
						All posts
					</Link>
					{article.categories.length > 0 && (
						<ul aria-label="Categories" className="blog-tags">
							{article.categories.map((item) => (
								<li key={item.slug}>
									<Badge>{item.name}</Badge>
								</li>
							))}
						</ul>
					)}
					<h1>{article.title}</h1>
					<div className="blog-meta">
						<time dateTime={article.createdAt}>
							{formatDate(article.createdAt)}
						</time>
						<span aria-hidden="true">·</span>
						<span>{article.readingMinutes} min read</span>
					</div>
					{article.excerpt && (
						<p className="article-excerpt">{article.excerpt}</p>
					)}
				</header>
				{article.coverImage && (
					<Image
						alt={article.coverImage.alternativeText || ""}
						className="article-cover"
						fit="cover"
						height={720}
						placeholder={article.coverImage.placeholder}
						priority
						src={article.coverImage.url}
						width={1280}
					/>
				)}
				<ArticleReadingProgress
					words={article.plainText.trim().split(/\s+/).filter(Boolean).length}
				>
					<ArticleBody content={article.content} />
				</ArticleReadingProgress>
				<ShareArticle title={article.title} url={articleUrl(article.slug)} />
				{!preview && <BlogSubscription />}
				{!preview && <ArticleReactions slug={article.slug} />}
			</article>
			{morePosts.length > 0 && (
				<section aria-labelledby="more-posts-heading" className="more-posts">
					<div className="more-posts-heading">
						<h2 id="more-posts-heading">More posts</h2>
						<Link data-cuelume-navigate="" href="/blog/">
							View all
						</Link>
					</div>
					<div className="blog-list">
						{morePosts.map((item) => (
							<BlogCard article={item} key={item.slug} />
						))}
					</div>
				</section>
			)}
		</>
	);
}
