'use client';

import { useState } from 'react';

interface PromptSectionProps {
  onGenerate: (prompt: string) => void;
  disabled?: boolean;
}

export function PromptSection({ onGenerate, disabled = false }: PromptSectionProps) {
  const [prompt, setPrompt] = useState('');

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (prompt.trim()) {
      onGenerate(prompt);
    }
  };

  const examplePrompts = [
    'Create a proposal for a website redesign project',
    'Generate a proposal for enterprise software implementation',
    'Draft a proposal for digital marketing services',
    'Write a proposal for cloud migration consulting'
  ];

  const handleExampleClick = (example: string) => {
    setPrompt(example);
  };

  return (
    <div className="space-y-3">
      <label className="block text-sm font-medium text-gray-700">
        Proposal Requirements
      </label>

      <form onSubmit={handleSubmit} className="space-y-3">
        <textarea
          value={prompt}
          onChange={(e) => setPrompt(e.target.value)}
          disabled={disabled}
          placeholder="Describe what you want in the proposal... For example: 'Create a comprehensive proposal for a website redesign project including modern UI/UX, responsive design, and CMS integration.'"
          className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent resize-none disabled:opacity-50 disabled:bg-gray-50"
          rows={4}
        />

        <div className="flex items-center justify-between">
          <p className="text-xs text-gray-500">
            {prompt.length} / 2000 characters
          </p>

          <button
            type="submit"
            disabled={disabled || !prompt.trim()}
            className="px-6 py-2 bg-blue-600 text-white rounded-lg font-medium hover:bg-blue-700 focus:ring-2 focus:ring-blue-500 focus:ring-offset-2 disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
          >
            Generate Proposal
          </button>
        </div>
      </form>

      {/* Example Prompts */}
      <div className="space-y-2">
        <p className="text-xs font-medium text-gray-600">Example prompts:</p>
        <div className="flex flex-wrap gap-2">
          {examplePrompts.map((example, index) => (
            <button
              key={index}
              onClick={() => handleExampleClick(example)}
              disabled={disabled}
              className="px-3 py-1 text-xs bg-gray-100 text-gray-700 rounded-full hover:bg-gray-200 transition-colors disabled:opacity-50"
            >
              {example}
            </button>
          ))}
        </div>
      </div>
    </div>
  );
}
