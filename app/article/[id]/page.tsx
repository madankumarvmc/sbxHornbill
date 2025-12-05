import { getArticleById, getAllArticles } from '@/lib/articles';
import { notFound } from 'next/navigation';
import ReactMarkdown from 'react-markdown';
import Link from 'next/link';

export async function generateStaticParams() {
  const articles = getAllArticles();
  return articles.map((article) => ({
    id: article.id,
  }));
}

export default function ArticlePage({ params }: { params: { id: string } }) {
  const article = getArticleById(params.id);

  if (!article) {
    notFound();
  }

  return (
    <div className="max-w-4xl mx-auto px-8 py-12">
      {/* Back Navigation */}
      <Link
        href="/"
        className="inline-flex items-center text-sm text-accent hover:underline mb-8"
      >
        ← Back to Articles
      </Link>

      {/* Article Header */}
      <div className="mb-8">
        <div className="mb-4">
          <span className="text-xs font-medium text-accent bg-accent/10 px-3 py-1 rounded">
            {article.category}
          </span>
        </div>
        <h1 className="text-4xl font-semibold text-foreground mb-4">
          {article.title}
        </h1>
        <div className="flex items-center text-sm text-secondary">
          <span>{article.author}</span>
          <span className="mx-2">•</span>
          <span>{new Date(article.created_at).toLocaleDateString()}</span>
        </div>
      </div>

      {/* Article Content */}
      <article className="prose prose-lg max-w-none">
        <ReactMarkdown
          components={{
            h1: ({ children }) => <h1 className="text-3xl font-semibold text-foreground mb-4 mt-8">{children}</h1>,
            h2: ({ children }) => <h2 className="text-2xl font-semibold text-foreground mb-3 mt-6">{children}</h2>,
            h3: ({ children }) => <h3 className="text-xl font-semibold text-foreground mb-2 mt-4">{children}</h3>,
            p: ({ children }) => <p className="text-foreground mb-4 leading-relaxed">{children}</p>,
            ul: ({ children }) => <ul className="list-disc list-inside mb-4 text-foreground space-y-2">{children}</ul>,
            ol: ({ children }) => <ol className="list-decimal list-inside mb-4 text-foreground space-y-2">{children}</ol>,
            li: ({ children }) => <li className="text-foreground">{children}</li>,
            strong: ({ children }) => <strong className="font-semibold text-foreground">{children}</strong>,
            code: ({ children }) => <code className="bg-accent/10 text-accent px-1 py-0.5 rounded text-sm font-mono">{children}</code>,
            pre: ({ children }) => <pre className="bg-card border border-border rounded-lg p-4 overflow-x-auto mb-4">{children}</pre>,
          }}
        >
          {article.content}
        </ReactMarkdown>
      </article>
    </div>
  );
}
