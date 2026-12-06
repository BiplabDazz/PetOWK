import { useEffect, useMemo, useState } from "react";
import { useParams, Link, useNavigate, useSearchParams } from "react-router-dom";
import { blogPosts, type BlogPost as StaticBlogPost } from "@/data/blogPosts";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { blogApi, type BlogPostRecord, isApiConfigured } from "@/lib/api";
import { renderMarkdownToHtml } from "@/lib/markdown";
import { INTEGRATIONS, SITE_CONFIG } from "@/lib/siteConfig";
import { ArrowLeft, Share2 } from "lucide-react";

type DisplayPost = {
  id: string;
  slug: string;
  title: string;
  heroImage: string;
  date: string;
  readTime: string;
  author: string;
  role: string;
  tags: string[];
  content: string;
  contentHtml: string;
  isDemo: boolean;
};

const estimateReadTime = (content?: string | null) => {
  if (!content) return "3 min read";
  const words = content.trim().split(/\s+/).length;
  const minutes = Math.max(1, Math.ceil(words / 180));
  return `${minutes} min read`;
};

const formatDate = (value?: string | null) => {
  if (!value) return "Sample";
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return value;
  return date.toLocaleDateString(undefined, { year: "numeric", month: "short", day: "2-digit" });
};

const normalizeContent = (content?: string | string[] | null) => {
  if (!content) return "";
  if (Array.isArray(content)) return content.join("\n\n");
  return content;
};

const fromApiPost = (post: BlogPostRecord): DisplayPost => {
  const contentMarkdown = normalizeContent(post.content);
  return {
    id: post.id,
    slug: post.slug,
    title: post.title,
    heroImage: post.cover_image ?? "/petOWKlogo.png",
    date: formatDate(post.updated_at ?? post.created_at),
    readTime: estimateReadTime(contentMarkdown),
    author: post.author_name ?? "PetOWK Contributor",
    role: post.author_role ?? "Educational reference",
    tags: post.tags ?? [],
    content: contentMarkdown,
    contentHtml: renderMarkdownToHtml(contentMarkdown),
    isDemo: false,
  };
};

const fromStaticPost = (post: StaticBlogPost): DisplayPost => {
  const contentMarkdown = normalizeContent(post.content);
  return {
    id: post.id,
    slug: post.slug,
    title: post.title,
    heroImage: post.heroImage ?? "/petOWKlogo.png",
    date: post.date,
    readTime: post.readTime || estimateReadTime(contentMarkdown),
    author: post.author,
    role: post.role,
    tags: post.tags ?? [],
    content: contentMarkdown,
    contentHtml: renderMarkdownToHtml(contentMarkdown),
    isDemo: Boolean(post.isDemo ?? true),
  };
};

const BlogPost = () => {
  const { slug } = useParams<{ slug: string }>();
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();
  const [post, setPost] = useState<DisplayPost | null>(null);

  useEffect(() => {
    const load = async () => {
      if (!slug) return;
      if (!isApiConfigured || !INTEGRATIONS.blog) {
        const fallback = blogPosts.find((entry) => entry.slug === slug);
        setPost(fallback ? fromStaticPost(fallback) : null);
        return;
      }
      try {
        const preview = searchParams.get("preview") === "1";
        const data = await blogApi.get(slug, preview);
        setPost(fromApiPost(data));
      } catch {
        const fallback = blogPosts.find((entry) => entry.slug === slug);
        setPost(fallback ? fromStaticPost(fallback) : null);
      }
    };
    load();
  }, [searchParams, slug]);

  const resolvedPost = useMemo(() => post, [post]);

  if (!resolvedPost) {
    return (
      <div className="flex min-h-[60vh] flex-col items-center justify-center space-y-4 bg-muted/20 px-4 text-center">
        <p className="text-sm uppercase tracking-[0.4em] text-muted-foreground">PetOWK Journal</p>
        <h1 className="text-3xl font-bold text-foreground">Article not found</h1>
        <p className="max-w-md text-sm text-muted-foreground">
          The story you are looking for has been archived. Browse our latest research and rituals instead.
        </p>
        <Button onClick={() => navigate("/blog")}>Back to blog</Button>
      </div>
    );
  }

  return (
    <article className="bg-muted/10 pb-16">
      <header className="relative h-[420px] w-full overflow-hidden">
        <img src={resolvedPost.heroImage} alt={resolvedPost.title} className="h-full w-full object-cover" />
        <div className="absolute inset-0 bg-gradient-to-b from-black/60 to-black/20" />
        <div className="absolute inset-x-0 bottom-8 mx-auto max-w-4xl space-y-4 px-4 text-white">
          <Button asChild variant="secondary" className="rounded-full bg-white/20 text-white/90">
            <Link to="/blog">
              <ArrowLeft className="mr-2 h-4 w-4" /> All articles
            </Link>
          </Button>
          <p className="text-xs uppercase tracking-[0.4em] text-white/80">
            {resolvedPost.isDemo ? "PetOWK Journal · Sample Demo Article" : "PetOWK Journal"}
          </p>
          <h1 className="text-4xl font-bold leading-tight lg:text-5xl">{resolvedPost.title}</h1>
          <div className="flex flex-wrap items-center gap-3 text-sm text-white/80">
            <span>{resolvedPost.date}</span>
            <span>-</span>
            <span>{resolvedPost.readTime}</span>
            <span>-</span>
            <span>
              {resolvedPost.author} · {resolvedPost.role}
            </span>
          </div>
          {resolvedPost.tags.length > 0 && (
            <div className="flex flex-wrap gap-2">
              {resolvedPost.tags.map((tag) => (
                <Badge key={tag} variant="secondary" className="rounded-full bg-white/10 text-white">
                  {tag}
                </Badge>
              ))}
            </div>
          )}
        </div>
      </header>

      <div className="mx-auto mt-10 max-w-3xl space-y-6 px-4 text-lg text-muted-foreground">
        <div
          className="prose prose-neutral max-w-none"
          dangerouslySetInnerHTML={{ __html: resolvedPost.contentHtml }}
        />
        <div className="mt-10 flex flex-wrap items-center gap-3 border-t border-border/60 pt-6 text-sm">
          <AvatarBlock name={resolvedPost.author} role={resolvedPost.role} />
          <Button asChild variant="outline" size="sm" className="rounded-full">
            <a href={`mailto:${SITE_CONFIG.contactEmail}?subject=PetOWK%20Journal%20Share`}>
              <Share2 className="mr-2 h-4 w-4" /> Share insights
            </a>
          </Button>
        </div>
      </div>
    </article>
  );
};

const AvatarBlock = ({ name, role }: { name: string; role: string }) => {
  const initials = name
    .split(" ")
    .map((n) => n[0])
    .join("")
    .slice(0, 2)
    .toUpperCase();
  return (
    <div className="flex items-center gap-3">
      <div className="flex h-10 w-10 items-center justify-center rounded-full bg-primary/10 text-primary font-semibold">
        {initials}
      </div>
      <div>
        <p className="font-semibold text-foreground">{name}</p>
        <p className="text-xs text-muted-foreground">{role}</p>
      </div>
    </div>
  );
};

export default BlogPost;
