import { useEffect, useMemo, useState } from "react";
import { Link } from "react-router-dom";
import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { blogPosts } from "@/data/blogPosts";
import { blogApi, type BlogPostRecord, isApiConfigured } from "@/lib/api";
import { INTEGRATIONS } from "@/lib/siteConfig";
import { ArrowRight, PenLine } from "lucide-react";

type DisplayPost = {
  id: string;
  slug: string;
  title: string;
  excerpt: string;
  heroImage: string;
  date: string;
  readTime: string;
  tags: string[];
  author: string;
  role: string;
};

const estimateReadTime = (content?: string | null) => {
  if (!content) return "3 min read";
  const words = content.trim().split(/\s+/).length;
  const minutes = Math.max(1, Math.ceil(words / 180));
  return `${minutes} min read`;
};

const formatDate = (value?: string | null) => {
  if (!value) return "Just now";
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "Just now";
  return date.toLocaleDateString(undefined, { year: "numeric", month: "short", day: "2-digit" });
};

const toDisplayPost = (post: BlogPostRecord): DisplayPost => ({
  id: post.id,
  slug: post.slug,
  title: post.title,
  excerpt: post.excerpt ?? post.content?.split(/\n\s*\n/)[0]?.slice(0, 160) ?? "",
  heroImage: post.cover_image ?? "/petOWKlogo.png",
  date: formatDate(post.updated_at ?? post.created_at),
  readTime: estimateReadTime(post.content),
  tags: post.tags ?? [],
  author: post.author_name ?? "PetOWK Team",
  role: post.author_role ?? "Veterinary insights",
});

const Blog = () => {
  const [posts, setPosts] = useState<DisplayPost[]>(blogPosts as DisplayPost[]);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (!isApiConfigured || !INTEGRATIONS.blog) return;
    const load = async () => {
      setLoading(true);
      try {
        const data = await blogApi.list(false, 20);
        if (data.length) {
          setPosts(data.map(toDisplayPost));
        } else {
          setPosts([]);
        }
      } catch {
        setPosts(blogPosts as DisplayPost[]);
      } finally {
        setLoading(false);
      }
    };
    load();
  }, []);

  const displayPosts = useMemo(() => posts, [posts]);

  return (
    <div className="space-y-12 bg-muted/20 px-4 py-12 lg:px-8">
      <section className="mx-auto max-w-5xl rounded-[2.5rem] border border-border/60 bg-[var(--card-gradient)] p-10 shadow-lg">
        <p className="text-xs font-semibold uppercase tracking-[0.4em] text-primary">
          {INTEGRATIONS.blog ? "Insights" : "Sample Journal (Demo Content)"}
        </p>
        <h1 className="mt-4 text-4xl font-bold text-foreground lg:text-5xl">PetOWK Journal</h1>
        <p className="mt-3 max-w-3xl text-lg text-muted-foreground">
          {INTEGRATIONS.blog
            ? "Educational notes and care workflows paired with PetOWK planning tools."
            : "Bundled demonstration articles for previewing the journal layout. Articles are sample content for educational reference only."}
        </p>
        <div className="mt-6 flex flex-wrap gap-4">
          <Button asChild className="rounded-full">
            <Link to="/wellness/diet-plan">
              Explore wellness tools
              <ArrowRight className="ml-2 h-4 w-4" />
            </Link>
          </Button>
          <Button asChild variant="outline" className="rounded-full">
            <Link to="/contact">Subscribe to updates</Link>
          </Button>
        </div>
      </section>

      <section className="mx-auto max-w-6xl">
        <div className="grid gap-8 md:grid-cols-2">
          {displayPosts.length === 0 && !loading && (
            <Card className="col-span-full border-border/60 bg-background/80 p-8 text-center text-muted-foreground">
              No published articles yet. Check back soon.
            </Card>
          )}
          {displayPosts.map((post) => (
            <Card key={post.id} className="overflow-hidden border-border/70 bg-background/90 shadow-xl">
              <Link to={`/blog/${post.slug}`}>
                <img src={post.heroImage} alt={post.title} className="h-60 w-full object-cover" />
              </Link>
              <div className="space-y-4 p-6">
                <div className="flex items-center gap-3 text-xs uppercase tracking-[0.3em] text-muted-foreground">
                  <PenLine className="h-4 w-4 text-primary" />
                  <span>{post.readTime}</span>
                  <span>-</span>
                  <span>{post.date}</span>
                </div>
                <Link to={`/blog/${post.slug}`} className="block text-2xl font-semibold text-foreground">
                  {post.title}
                </Link>
                <p className="text-sm text-muted-foreground">{post.excerpt}</p>
                {post.tags.length > 0 && (
                  <div className="flex flex-wrap gap-2">
                    {post.tags.map((tag) => (
                      <Badge key={tag} variant="secondary" className="rounded-full">
                        {tag}
                      </Badge>
                    ))}
                  </div>
                )}
                <div className="flex items-center justify-between pt-3">
                  <div>
                    <p className="text-sm font-semibold text-foreground">{post.author}</p>
                    <p className="text-xs text-muted-foreground">{post.role}</p>
                  </div>
                  <Button asChild variant="ghost">
                    <Link to={`/blog/${post.slug}`}>
                      Read article <ArrowRight className="ml-2 h-4 w-4" />
                    </Link>
                  </Button>
                </div>
              </div>
            </Card>
          ))}
        </div>
      </section>
    </div>
  );
};

export default Blog;
