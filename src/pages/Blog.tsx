import { useEffect } from "react";
import { Link, useParams, Navigate } from "react-router-dom";
import { ArrowLeft, Clock } from "lucide-react";
import { Button } from "@/components/ui/button";
import { BLOG_POSTS, getPost } from "@/lib/blogPosts";

const SITE = "https://navadhyay.lovable.app";

function useSeo(title: string, description: string, path: string, jsonLd?: object) {
  useEffect(() => {
    const prevTitle = document.title;
    document.title = title;
    const set = (sel: string, attr: string, key: string, val: string) => {
      let el = document.head.querySelector<HTMLElement>(sel);
      if (!el) { el = document.createElement(sel.startsWith("link") ? "link" : "meta"); el.setAttribute(attr, key); document.head.appendChild(el); }
      el.setAttribute(sel.startsWith("link") ? "href" : "content", val);
    };
    set('meta[name="description"]', "name", "description", description);
    set('meta[property="og:title"]', "property", "og:title", title);
    set('meta[property="og:description"]', "property", "og:description", description);
    set('meta[property="og:url"]', "property", "og:url", SITE + path);
    set('link[rel="canonical"]', "rel", "canonical", SITE + path);
    let script: HTMLScriptElement | null = null;
    if (jsonLd) { script = document.createElement("script"); script.type = "application/ld+json"; script.text = JSON.stringify(jsonLd); document.head.appendChild(script); }
    return () => { document.title = prevTitle; script?.remove(); };
  }, [title, description, path, jsonLd]);
}

function Shell({ children }: { children: React.ReactNode }) {
  return (
    <div className="min-h-screen bg-background text-foreground">
      <header className="mx-auto flex max-w-3xl items-center justify-between px-5 py-5">
        <Link to="/" className="text-lg font-semibold">Navadhyay</Link>
        <Link to="/blog" className="text-sm text-muted-foreground hover:text-foreground">Blog</Link>
      </header>
      <main className="mx-auto max-w-3xl px-5 pb-20">{children}</main>
    </div>
  );
}

export function BlogIndex() {
  useSeo("Navadhyay Blog — PG, hostel, library aur padhai ke tips", "Students ke liye guides: PG near me, library near me, hostel vs PG, study routine aur purani books bechne ke tips.", "/blog");
  return (
    <Shell>
      <h1 className="mt-6 text-3xl font-bold sm:text-4xl">Navadhyay Blog</h1>
      <p className="mt-3 text-muted-foreground">Rehne, padhne aur bachat ke liye seedhe, kaam ke guides.</p>
      <div className="mt-10 grid gap-4">
        {BLOG_POSTS.map((p) => (
          <Link key={p.slug} to={`/blog/${p.slug}`} className="hig-card hig-press block rounded-2xl border border-border bg-card p-5">
            <p className="text-xs text-muted-foreground">{p.readMin} min read</p>
            <h2 className="mt-1 text-lg font-semibold">{p.title}</h2>
            <p className="mt-2 text-sm text-muted-foreground">{p.description}</p>
          </Link>
        ))}
      </div>
    </Shell>
  );
}

export function BlogPostPage() {
  const { slug = "" } = useParams();
  const post = getPost(slug);
  const ld = post ? { "@context": "https://schema.org", "@type": "Article", headline: post.title, description: post.description, datePublished: post.date, inLanguage: "hi-IN", author: { "@type": "Organization", name: "Navadhyay" }, mainEntityOfPage: `${SITE}/blog/${post.slug}` } : undefined;
  useSeo(post ? `${post.title} | Navadhyay` : "Navadhyay Blog", post?.description ?? "", `/blog/${slug}`, ld);
  if (!post) return <Navigate to="/blog" replace />;
  const others = BLOG_POSTS.filter((p) => p.slug !== post.slug).slice(0, 3);
  return (
    <Shell>
      <Link to="/blog" className="inline-flex items-center gap-1 text-sm text-muted-foreground hover:text-foreground"><ArrowLeft className="h-4 w-4" /> Saare articles</Link>
      <article className="mt-6">
        <h1 className="text-3xl font-bold leading-tight sm:text-4xl">{post.title}</h1>
        <p className="mt-3 flex items-center gap-1 text-sm text-muted-foreground"><Clock className="h-4 w-4" /> {post.readMin} min read</p>
        <p className="mt-6 text-lg text-muted-foreground">{post.description}</p>
        {post.sections.map((s) => (
          <section key={s.heading} className="mt-8">
            <h2 className="text-xl font-semibold">{s.heading}</h2>
            {s.body.map((b, i) => <p key={i} className="mt-3 leading-relaxed">{b}</p>)}
          </section>
        ))}
      </article>
      <div className="mt-12 rounded-2xl bg-primary/10 p-6">
        <h2 className="text-lg font-semibold">Paas mein library, PG ya hostel dhoondo</h2>
        <p className="mt-1 text-sm text-muted-foreground">Bina account ke search karo — poori details ke liye free account banao.</p>
        <Button asChild className="mt-4"><Link to="/student/explore">Search shuru karo</Link></Button>
      </div>
      <h2 className="mt-12 text-lg font-semibold">Aur padho</h2>
      <div className="mt-4 grid gap-3">
        {others.map((p) => <Link key={p.slug} to={`/blog/${p.slug}`} className="text-primary hover:underline">{p.title}</Link>)}
      </div>
    </Shell>
  );
}
