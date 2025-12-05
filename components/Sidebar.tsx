import Link from 'next/link';

const tools = [
  { name: 'Data Analysis Tool', href: '/tools/data-analysis' },
  { name: 'Proposal Generator', href: '/tools/proposal-generator' },
  { name: 'Solution Checker', href: '/tools/solution-checker' },
  { name: 'WMS Compatibility Matrix', href: '/tools/wms-matrix' },
];

export default function Sidebar() {
  return (
    <aside className="w-64 min-h-screen bg-card border-r border-border p-6 fixed left-0 top-0">
      <div className="mb-8">
        <Link href="/" className="text-xl font-semibold text-foreground hover:text-accent transition-colors">
          SBX HORNBILL
        </Link>
        <p className="text-sm text-secondary mt-1">Solution Hub</p>
      </div>

      <nav>
        <h3 className="text-xs font-semibold text-secondary uppercase tracking-wider mb-3">Tools</h3>
        <ul className="space-y-1">
          {tools.map((tool) => (
            <li key={tool.href}>
              <Link
                href={tool.href}
                className="block px-3 py-2 rounded-md text-sm text-foreground hover:bg-background hover:text-accent transition-colors"
              >
                {tool.name}
              </Link>
            </li>
          ))}
        </ul>
      </nav>
    </aside>
  );
}
