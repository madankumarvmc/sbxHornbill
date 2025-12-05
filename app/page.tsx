import ArticleCard from '@/components/ArticleCard';
import { getRecentArticles } from '@/lib/articles';

export default function Home() {
  const articles = getRecentArticles(10);

  return (
    <div className="max-w-6xl mx-auto px-8 py-12">
      {/* Hero Section */}
      <div className="mb-16">
        <h1 className="text-4xl font-semibold text-foreground mb-4">
          Welcome to the Solution Hub.
        </h1>
        <p className="text-lg text-secondary max-w-4xl leading-relaxed">
          We are the Solutioning Team, dedicated to transforming the fulfilment space.
          Our core mission is to design and deploy cutting-edge technology solutions—from
          advanced Warehouse Management Systems (WMS) and Automation to robust data analysis
          tools—that drive operational excellence for our clients. This portal is your central
          resource for the tools, knowledge, and standards required to consistently design
          world-class solutions.
        </p>
      </div>

      {/* Articles Section */}
      <div>
        <h2 className="text-2xl font-semibold text-foreground mb-6">Latest Articles</h2>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          {articles.map((article) => (
            <ArticleCard key={article.id} article={article} />
          ))}
        </div>
      </div>
    </div>
  );
}
