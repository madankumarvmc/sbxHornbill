export type Category =
  | "WMS Core Concepts & Blueprints"
  | "Fulfillment Automation & Robotics"
  | "Data-Driven Solution Design"
  | "Business Case & Financial Modeling"
  | "Implementation Best Practices";

export interface Article {
  id: string;
  title: string;
  category: Category;
  content: string;
  author: string;
  created_at: string;
  summary: string;
}

export interface ArticlesData {
  articles: Article[];
}
