import { Article, ArticlesData } from '@/types/article';
import articlesData from '@/data/articles.json';

export function getAllArticles(): Article[] {
  return (articlesData as ArticlesData).articles;
}

export function getArticleById(id: string): Article | undefined {
  const articles = getAllArticles();
  return articles.find((article) => article.id === id);
}

export function getRecentArticles(limit: number = 10): Article[] {
  const articles = getAllArticles();
  return articles
    .sort((a, b) => new Date(b.created_at).getTime() - new Date(a.created_at).getTime())
    .slice(0, limit);
}

export function getArticlesByCategory(category: string): Article[] {
  const articles = getAllArticles();
  return articles.filter((article) => article.category === category);
}
