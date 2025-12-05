import Link from 'next/link';
import { Article } from '@/types/article';

interface ArticleCardProps {
  article: Article;
}

export default function ArticleCard({ article }: ArticleCardProps) {
  return (
    <Link href={`/article/${article.id}`} className="block">
      <div className="bg-card border border-border rounded-lg p-6 hover:border-accent transition-all hover:shadow-md">
        <div className="mb-2">
          <span className="text-xs font-medium text-accent bg-accent/10 px-2 py-1 rounded">
            {article.category}
          </span>
        </div>
        <h3 className="text-lg font-semibold text-foreground mb-2 hover:text-accent transition-colors">
          {article.title}
        </h3>
        <p className="text-sm text-secondary line-clamp-3">
          {article.summary}
        </p>
        <div className="mt-4 flex items-center text-xs text-secondary">
          <span>{article.author}</span>
          <span className="mx-2">•</span>
          <span>{new Date(article.created_at).toLocaleDateString()}</span>
        </div>
      </div>
    </Link>
  );
}
