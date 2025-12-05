interface ToolPlaceholderProps {
  title: string;
  description: string;
}

export default function ToolPlaceholder({ title, description }: ToolPlaceholderProps) {
  return (
    <div className="max-w-4xl mx-auto px-8 py-16">
      <div className="bg-card border border-border rounded-lg p-12 text-center">
        <h1 className="text-3xl font-semibold text-foreground mb-4">{title}</h1>
        <div className="inline-block bg-accent/10 text-accent px-4 py-2 rounded-full text-sm font-medium mb-6">
          Coming Soon!
        </div>
        <p className="text-lg text-secondary max-w-2xl mx-auto">
          {description}
        </p>
      </div>
    </div>
  );
}
