import { useEffect, useMemo, useState } from "react";
import { Link, useParams, Navigate } from "@/lib/router-compat";
import { motion } from "framer-motion";
import { ArrowLeft, ArrowRight, Clock, CheckCircle2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { BLOG_CATEGORIES, BLOG_POSTS, getPost, type BlogPost } from "@/lib/blogPosts";

const SITE = "https://navadhyay.lovable.app";
const abs = (u: string) => (u.startsWith("http") ? u : SITE + u);
const fmtDate = (d: string) => new Date(d).toLocaleDateString("en-IN", { day: "numeric", month: "short", year: "numeric" });

function useSeo(opts: { title: string; description: string; path: string; image?: string; type?: string; jsonLd?: object[] }) {
  const { title, description, path, image, type = "website", jsonLd } = opts;
  const ld = JSON.stringify(jsonLd ?? []);
  useEffect(() => {
    const prevTitle = document.title;
    document.title = title;
    const set = (sel: string, attr: string, key: string, val: string) => {
      let el = document.head.querySelector<HTMLElement>(sel);
      const isLink = sel.startsWith("link");
      if (!el) { el = document.createElement(isLink ? "link" : "meta"); el.setAttribute(attr, key); document.head.appendChild(el); }
      el.setAttribute(isLink ? "href" : "content", val);
    };
    set('meta[name="description"]', "name", "description", description);
    set('meta[property="og:title"]', "property", "og:title", title);
    set('meta[property="og:description"]', "property", "og:description", description);
    set('meta[property="og:url"]', "property", "og:url", SITE + path);
    set('meta[property="og:type"]', "property", "og:type", type);
    set('meta[name="twitter:card"]', "name", "twitter:card", "summary_large_image");
    set('meta[name="twitter:title"]', "name", "twitter:title", title);
    set('meta[name="twitter:description"]', "name", "twitter:description", description);
    if (image) { set('meta[property="og:image"]', "property", "og:image", abs(image)); set('meta[name="twitter:image"]', "name", "twitter:image", abs(image)); }
    set('link[rel="canonical"]', "rel", "canonical", SITE + path);
    const scripts = (JSON.parse(ld) as object[]).map((o) => {
      const s = document.createElement("script"); s.type = "application/ld+json"; s.text = JSON.stringify(o); document.head.appendChild(s); return s;
    });
    return () => { document.title = prevTitle; scripts.forEach((s) => s.remove()); };
  }, [title, description, path, image, type, ld]);
}

function Shell({ children }: { children: React.ReactNode }) {
  return (
    <div className="min-h-screen bg-background text-foreground">
      <header className="sticky top-0 z-30 border-b border-border/60 bg-background/80 backdrop-blur-xl">
        <div className="mx-auto flex max-w-6xl items-center justify-between px-5 py-4">
          <Link to="/" className="text-lg font-bold tracking-tight">Navadhyay</Link>
          <nav className="flex items-center gap-5 text-sm">
            <Link to="/blog" className="font-medium text-foreground">Blog</Link>
            <Link to="/student/explore" className="hidden text-muted-foreground hover:text-foreground sm:inline">Explore</Link>
            <Button asChild size="sm" className="rounded-full"><Link to="/auth?role=student&mode=signup">Get started</Link></Button>
          </nav>
        </div>
      </header>
      {children}
    </div>
  );
}

const Card = ({ p, i }: { p: BlogPost; i: number }) => (
  <motion.div initial={{ opacity: 0, y: 16 }} whileInView={{ opacity: 1, y: 0 }} viewport={{ once: true }} transition={{ duration: 0.35, delay: (i % 3) * 0.06 }}>
    <Link to={`/blog/${p.slug}`} className="group flex h-full flex-col overflow-hidden rounded-3xl border border-border bg-card p-2 transition-all hover:-translate-y-1 hover:shadow-lg">
      <div className="overflow-hidden rounded-2xl">
        <img src={p.image} alt={p.imageAlt} width={1200} height={640} loading="lazy" className="aspect-[16/9] w-full object-cover transition-transform duration-500 group-hover:scale-105" />
      </div>
      <div className="flex flex-1 flex-col p-4">
        <p className="text-xs font-medium text-primary">{p.category}</p>
        <h3 className="mt-2 text-lg font-semibold leading-snug">{p.title}</h3>
        <p className="mt-2 line-clamp-2 text-sm text-muted-foreground">{p.description}</p>
        <p className="mt-auto flex items-center gap-1 pt-4 text-xs text-muted-foreground"><Clock className="h-3.5 w-3.5" />{p.readMin} min · {fmtDate(p.date)}</p>
      </div>
    </Link>
  </motion.div>
);

export function BlogIndex() {
  const [cat, setCat] = useState<string>("All");
  const [featured, ...rest] = BLOG_POSTS;
  const list = useMemo(() => (cat === "All" ? rest : BLOG_POSTS.filter((p) => p.category === cat)), [cat, rest]);
  useSeo({
    title: "Navadhyay Blog — PG, library, budget aur padhai guides for Indian students",
    description: "Indian students ke liye kaam ke guides: PG near me, library near me, monthly budget, exam routine, purani books aur skills.",
    path: "/blog",
    image: featured.image,
    jsonLd: [{ "@context": "https://schema.org", "@type": "Blog", name: "Navadhyay Blog", url: `${SITE}/blog`, inLanguage: "hi-IN",
      blogPost: BLOG_POSTS.map((p) => ({ "@type": "BlogPosting", headline: p.title, url: `${SITE}/blog/${p.slug}`, datePublished: p.date })) }],
  });
  return (
    <Shell>
      <section className="bg-foreground text-background">
        <div className="mx-auto max-w-6xl px-5 py-12 md:py-16">
          <p className="text-xs font-semibold uppercase tracking-[0.2em] text-background/60">Navadhyay Blog</p>
          <h1 className="mt-2 max-w-2xl text-3xl font-bold tracking-tight md:text-4xl">Students ke liye seedhe, kaam ke guides</h1>
          <Link to={`/blog/${featured.slug}`} className="group mt-10 grid items-center gap-8 md:grid-cols-2">
            <div className="overflow-hidden rounded-3xl">
              <img src={featured.image} alt={featured.imageAlt} width={1200} height={640} className="aspect-[16/9] w-full object-cover transition-transform duration-700 group-hover:scale-105" />
            </div>
            <div>
              <p className="text-xs font-semibold uppercase tracking-[0.18em] text-primary">{featured.category}</p>
              <h2 className="mt-3 text-3xl font-bold leading-tight tracking-tight md:text-5xl">{featured.title}</h2>
              <p className="mt-4 text-base text-background/70 md:text-lg">{featured.description}</p>
              <p className="mt-6 flex items-center gap-3 text-sm text-background/60">{fmtDate(featured.date)} · {featured.readMin} min read
                <span className="inline-flex items-center gap-1 font-medium text-background group-hover:gap-2 transition-all">Padho <ArrowRight className="h-4 w-4" /></span></p>
            </div>
          </Link>
        </div>
      </section>

      <main className="relative -mt-6 rounded-t-[2rem] bg-background">
        <div className="mx-auto max-w-6xl px-5 pb-20 pt-10">
          <div className="flex gap-2 overflow-x-auto pb-2" role="tablist" aria-label="Blog categories">
            {["All", ...BLOG_CATEGORIES].map((c) => (
              <button key={c} role="tab" aria-selected={cat === c} onClick={() => setCat(c)}
                className={`shrink-0 rounded-full border px-4 py-2 text-sm transition-colors ${cat === c ? "border-primary bg-primary text-primary-foreground" : "border-border bg-card text-muted-foreground hover:text-foreground"}`}>
                {c}
              </button>
            ))}
          </div>
          <div className="mt-8 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
            {list.map((p, i) => <Card key={p.slug} p={p} i={i} />)}
          </div>
          <div className="mt-16 rounded-3xl bg-primary p-8 text-primary-foreground md:p-12">
            <h2 className="text-2xl font-bold md:text-3xl">Paas mein library, PG ya hostel dhoondo</h2>
            <p className="mt-2 text-primary-foreground/80">Bina account ke search karo — poori details ke liye free account banao.</p>
            <Button asChild size="lg" variant="secondary" className="mt-6 rounded-full"><Link to="/student/explore">Search shuru karo <ArrowRight className="h-4 w-4" /></Link></Button>
          </div>
        </div>
      </main>
    </Shell>
  );
}

export function BlogPostPage() {
  const { slug = "" } = useParams();
  const post = getPost(slug);
  useSeo({
    title: post ? `${post.title} | Navadhyay` : "Navadhyay Blog",
    description: post?.description ?? "",
    path: `/blog/${slug}`,
    image: post?.image,
    type: "article",
    jsonLd: post ? [
      { "@context": "https://schema.org", "@type": "Article", headline: post.title, description: post.description, image: abs(post.image),
        datePublished: post.date, dateModified: post.date, inLanguage: "hi-IN", keywords: post.keyword, articleSection: post.category,
        author: { "@type": "Organization", name: "Navadhyay" }, publisher: { "@type": "Organization", name: "Navadhyay", url: SITE },
        mainEntityOfPage: `${SITE}/blog/${post.slug}` },
      { "@context": "https://schema.org", "@type": "BreadcrumbList", itemListElement: [
        { "@type": "ListItem", position: 1, name: "Home", item: SITE },
        { "@type": "ListItem", position: 2, name: "Blog", item: `${SITE}/blog` },
        { "@type": "ListItem", position: 3, name: post.title, item: `${SITE}/blog/${post.slug}` }] },
    ] : [],
  });
  if (!post) return <Navigate to="/blog" replace />;
  const related = [...BLOG_POSTS.filter((p) => p.slug !== post.slug && p.category === post.category), ...BLOG_POSTS.filter((p) => p.slug !== post.slug && p.category !== post.category)].slice(0, 3);
  return (
    <Shell>
      <article className="mx-auto max-w-3xl px-5 pb-16 pt-8">
        <nav aria-label="Breadcrumb" className="flex items-center gap-1 text-sm text-muted-foreground">
          <Link to="/blog" className="inline-flex items-center gap-1 hover:text-foreground"><ArrowLeft className="h-4 w-4" /> Blog</Link>
          <span>/</span><span className="text-primary">{post.category}</span>
        </nav>
        <h1 className="mt-5 text-3xl font-bold leading-tight tracking-tight md:text-5xl">{post.title}</h1>
        <p className="mt-4 text-lg text-muted-foreground">{post.description}</p>
        <p className="mt-4 flex items-center gap-1 text-sm text-muted-foreground"><Clock className="h-4 w-4" /> {post.readMin} min read · {fmtDate(post.date)} · Navadhyay team</p>
        <img src={post.image} alt={post.imageAlt} width={1200} height={640} className="mt-8 aspect-[16/9] w-full rounded-3xl object-cover" />

        <aside className="mt-8 rounded-2xl border border-border bg-card p-5">
          <h2 className="text-sm font-semibold uppercase tracking-wider text-muted-foreground">Short mein</h2>
          <ul className="mt-3 space-y-2">
            {post.takeaways.map((t) => <li key={t} className="flex gap-2"><CheckCircle2 className="mt-0.5 h-5 w-5 shrink-0 text-primary" />{t}</li>)}
          </ul>
        </aside>

        {post.sections.map((s) => (
          <section key={s.heading} className="mt-10">
            <h2 className="text-2xl font-semibold tracking-tight">{s.heading}</h2>
            {s.body.map((b, i) => <p key={i} className="mt-3 text-[17px] leading-relaxed text-foreground/90">{b}</p>)}
          </section>
        ))}

        <div className="mt-14 rounded-3xl bg-primary p-7 text-primary-foreground">
          <h2 className="text-xl font-semibold">Paas mein library, PG ya hostel dhoondo</h2>
          <p className="mt-1 text-sm text-primary-foreground/80">Bina account ke search karo — poori details ke liye free account banao.</p>
          <Button asChild variant="secondary" className="mt-4 rounded-full"><Link to="/student/explore">Search shuru karo</Link></Button>
        </div>
      </article>
      <section className="border-t border-border bg-muted/30">
        <div className="mx-auto max-w-6xl px-5 py-14">
          <h2 className="text-2xl font-bold">Aur padho</h2>
          <div className="mt-6 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">{related.map((p, i) => <Card key={p.slug} p={p} i={i} />)}</div>
        </div>
      </section>
    </Shell>
  );
}
