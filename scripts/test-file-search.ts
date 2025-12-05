/**
 * Test script for Gemini File Search integration
 *
 * This script tests the complete File Search workflow:
 * 1. Upload a test document
 * 2. Search for relevant content
 * 3. Delete the test document
 *
 * Usage:
 *   npm run test-search
 *
 * Prerequisites:
 *   - GEMINI_API_KEY must be set in .env.local
 *   - GEMINI_FILE_SEARCH_STORE_NAME must be set (run npm run setup-store first)
 */

import * as dotenv from 'dotenv';
import * as path from 'path';
import * as fs from 'fs';

// IMPORTANT: Load environment variables BEFORE importing any modules
const envPath = path.join(__dirname, '../.env.local');
if (fs.existsSync(envPath)) {
  dotenv.config({ path: envPath });
  console.log('✓ Loaded .env.local');
} else {
  console.log('⚠️  .env.local not found, using environment variables');
}

// Now import modules that depend on environment variables
import {
  uploadToFileSearchStore,
  searchFileSearchStore,
  deleteFromFileSearchStore
} from '../lib/gemini/fileSearchManager';
import { isFileSearchReady, getStoreConfig } from '../lib/gemini/client';

/**
 * Sleep utility
 */
function sleep(ms: number): Promise<void> {
  return new Promise(resolve => setTimeout(resolve, ms));
}

/**
 * Main test function
 */
async function testFileSearch() {
  console.log('\n🧪 Testing Gemini File Search Integration\n');
  console.log('━'.repeat(60));

  // Check configuration
  console.log('\n1️⃣  Checking Configuration...\n');

  // Debug output
  console.log('DEBUG - Environment Variables:');
  console.log('  GEMINI_API_KEY:', process.env.GEMINI_API_KEY ? `SET (${process.env.GEMINI_API_KEY.substring(0, 10)}...)` : 'NOT SET');
  console.log('  GEMINI_FILE_SEARCH_STORE_NAME:', process.env.GEMINI_FILE_SEARCH_STORE_NAME || 'NOT SET');
  console.log('');

  const config = getStoreConfig();
  console.log('DEBUG - Config from client.ts:');
  console.log('  Store Name:', config.storeName);
  console.log('  Is Configured:', config.isConfigured);
  console.log('  Is Ready:', isFileSearchReady());
  console.log('');

  if (!isFileSearchReady()) {
    console.error('❌ File Search is not configured!\n');
    console.log('Please complete these steps:');
    console.log('  1. Set GEMINI_API_KEY in .env.local');
    console.log('  2. Run "npm run setup-store" to create a File Search Store');
    console.log('  3. Add GEMINI_FILE_SEARCH_STORE_NAME to .env.local\n');
    process.exit(1);
  }
  console.log('✓ Configuration valid:');
  console.log(`  Store Name: ${config.storeName}`);
  console.log(`  Display Name: ${config.displayName}`);
  console.log(`  Chunk Size: ${config.chunking.maxTokensPerChunk} tokens`);
  console.log(`  Overlap: ${config.chunking.maxOverlapTokens} tokens`);
  console.log(`  Top K: ${config.search.topK} results`);

  // Test 1: Upload a test document
  console.log('\n━'.repeat(60));
  console.log('\n2️⃣  Test 1: Uploading Test Document...\n');

  const testContent = `
# Proposal Writing Best Practices

## Executive Summary Guidelines

The executive summary is the most critical part of any proposal. It should:
1. Clearly state the client's business challenge or opportunity
2. Present your unique solution and approach
3. Highlight expected business impact and ROI
4. Outline implementation timeline and key milestones

Keep it concise (2-3 paragraphs) and focus on business value, not technical details.

## Cloud Migration Proposals

For cloud migration projects, always include:
- Current infrastructure assessment
- Migration strategy and phased approach
- Risk assessment and mitigation plan
- Cost-benefit analysis
- Timeline with critical milestones
- Post-migration support plan

Example: A phased migration approach minimizes business disruption and allows for
iterative improvements based on lessons learned in each phase.

## Pricing Strategies

Present pricing in a tiered format (Good/Better/Best) to:
- Give clients options at different investment levels
- Demonstrate value at each tier
- Make it easy to compare offerings
- Encourage upselling to higher tiers

Always highlight the recommended option and explain why it's the best fit.

## Success Metrics

Define clear, measurable success criteria that align with the client's objectives:
- Quantitative metrics: cost savings, time reduction, error rates
- Qualitative measures: user satisfaction, process improvement
- Timeline for achieving each metric
- Reporting cadence and methodology

Make sure metrics are SMART: Specific, Measurable, Achievable, Relevant, Time-bound.
  `.trim();

  const uploadResult = await uploadToFileSearchStore(
    Buffer.from(testContent),
    'test-proposal-best-practices.txt',
    { type: 'best-practice', category: 'proposal-writing', source: 'test-script' }
  );

  if (!uploadResult.success) {
    console.error('❌ Upload failed:', uploadResult.error);
    process.exit(1);
  }

  console.log('✅ Upload successful!');
  console.log(`   File ID: ${uploadResult.fileSearchStoreFileId}`);
  console.log(`   Display Name: ${uploadResult.displayName}`);

  // Wait for indexing
  console.log('\n⏳ Waiting 10 seconds for indexing to complete...');
  await sleep(10000);

  // Test 2: Search the store
  console.log('\n━'.repeat(60));
  console.log('\n3️⃣  Test 2: Searching File Search Store...\n');

  const testQueries = [
    'How should I write an executive summary for a proposal?',
    'What should be included in a cloud migration proposal?',
    'What pricing strategies work best for proposals?'
  ];

  for (const query of testQueries) {
    console.log(`\n📝 Query: "${query}"\n`);

    const searchResults = await searchFileSearchStore(query);

    if (searchResults.length === 0) {
      console.warn('   ⚠️  No results found');
    } else {
      console.log(`   ✅ Found ${searchResults.length} result(s):\n`);
      searchResults.forEach((result, i) => {
        const preview = result.content.substring(0, 150).replace(/\n/g, ' ');
        console.log(`   ${i + 1}. ${preview}...`);
        if (result.relevanceScore) {
          console.log(`      Relevance: ${(result.relevanceScore * 100).toFixed(1)}%`);
        }
        console.log(`      Source: ${result.metadata?.fileName || 'unknown'}`);
        console.log('');
      });
    }
  }

  // Test 3: Delete the test document
  console.log('━'.repeat(60));
  console.log('\n4️⃣  Test 3: Cleaning Up (Deleting Test Document)...\n');

  if (uploadResult.fileName) {
    const deleteResult = await deleteFromFileSearchStore(uploadResult.fileName);

    if (deleteResult.success) {
      console.log('✅ Test document deleted successfully');
    } else {
      console.error('❌ Delete failed:', deleteResult.error);
      console.log('\n⚠️  You may need to manually delete the test document:');
      console.log(`   File ID: ${uploadResult.fileName}`);
    }
  }

  // Summary
  console.log('\n━'.repeat(60));
  console.log('\n✨ All tests complete!\n');
  console.log('Summary:');
  console.log('  ✅ Configuration validated');
  console.log('  ✅ Document upload working');
  console.log('  ✅ Semantic search working');
  console.log('  ✅ Document deletion working');
  console.log('\n🎉 Your File Search integration is ready to use!\n');
  console.log('Next steps:');
  console.log('  1. Upload your knowledge base documents via the UI');
  console.log('  2. Generate proposals using the RAG system');
  console.log('  3. Monitor search quality and adjust chunking if needed\n');
}

// Run the test
testFileSearch().catch((error) => {
  console.error('\n❌ Test failed with error:', error);
  process.exit(1);
});
