/**
 * One-time setup script to create Gemini File Search Store
 *
 * This script creates a File Search Store for the Hornbill RAG system.
 * The store will be used to index and search knowledge base documents.
 *
 * Usage:
 *   npm run setup-store
 *
 * Prerequisites:
 *   - GEMINI_API_KEY must be set in .env.local
 *   - @google/generative-ai package must be installed
 *
 * Output:
 *   - Displays the created store name
 *   - Add the store name to GEMINI_FILE_SEARCH_STORE_NAME in .env.local
 */

import { GoogleGenAI } from '@google/genai';
import * as dotenv from 'dotenv';
import * as path from 'path';
import * as fs from 'fs';

// Load environment variables from .env.local
const envPath = path.join(__dirname, '../.env.local');
if (fs.existsSync(envPath)) {
  dotenv.config({ path: envPath });
  console.log('✓ Loaded .env.local');
} else {
  console.log('⚠️  .env.local not found, using environment variables');
}

async function createFileSearchStore() {
  console.log('\n🚀 Hornbill File Search Store Setup\n');
  console.log('━'.repeat(60));

  // Validate API key
  const apiKey = process.env.GEMINI_API_KEY;

  if (!apiKey || apiKey === 'placeholder_key_will_be_added_later' || apiKey === 'your_actual_gemini_api_key_here') {
    console.error('\n❌ ERROR: GEMINI_API_KEY not configured\n');
    console.log('Please follow these steps:');
    console.log('  1. Go to https://makersuite.google.com/app/apikey');
    console.log('  2. Create a new API key');
    console.log('  3. Add it to .env.local:');
    console.log('     GEMINI_API_KEY=your_actual_api_key_here');
    console.log('  4. Run this script again\n');
    process.exit(1);
  }

  console.log('✓ API key found');

  // Initialize Gemini client with new SDK
  const ai = new GoogleGenAI({ apiKey });
  const displayName = process.env.GEMINI_FILE_SEARCH_STORE_DISPLAY_NAME || 'hornbill-proposals-kb';

  console.log(`✓ Display Name: ${displayName}`);
  console.log('\n📦 Creating File Search Store...\n');

  try {
    // Create file search store
    const fileSearchStore = await ai.fileSearchStores.create({
      config: {
        displayName: displayName
      }
    });

    console.log('━'.repeat(60));
    console.log('\n✅ SUCCESS! File Search Store created\n');
    console.log('━'.repeat(60));
    console.log('\n📋 Store Details:\n');
    console.log(`   Name:         ${fileSearchStore.name}`);
    console.log(`   Display Name: ${fileSearchStore.displayName}`);
    console.log(`   Created:      ${fileSearchStore.createTime}`);

    console.log('\n━'.repeat(60));
    console.log('\n📝 NEXT STEP: Update your .env.local file\n');
    console.log('Add or update this line:\n');
    console.log(`GEMINI_FILE_SEARCH_STORE_NAME=${fileSearchStore.name}`);
    console.log('\n━'.repeat(60));
    console.log('\n✨ Setup complete! You can now:');
    console.log('   1. Add the store name to .env.local (see above)');
    console.log('   2. Upload documents to the knowledge base');
    console.log('   3. Run "npm run test-search" to test the integration\n');

  } catch (error) {
    console.log('\n━'.repeat(60));
    console.error('\n❌ ERROR: Failed to create File Search Store\n');

    if (error instanceof Error) {
      console.error('Error message:', error.message);

      // Provide helpful error guidance
      if (error.message.includes('API key')) {
        console.log('\n💡 TIP: Your API key might be invalid or expired.');
        console.log('   Get a new one at: https://makersuite.google.com/app/apikey\n');
      } else if (error.message.includes('quota') || error.message.includes('limit')) {
        console.log('\n💡 TIP: You might have hit API quota limits.');
        console.log('   Check your usage at: https://console.cloud.google.com/\n');
      } else if (error.message.includes('permission')) {
        console.log('\n💡 TIP: Your API key might not have File Search permissions.');
        console.log('   Make sure you\'re using a valid Gemini API key.\n');
      }
    } else {
      console.error('Unknown error:', error);
    }

    console.log('━'.repeat(60));
    console.log('\n📚 For help, see:');
    console.log('   https://ai.google.dev/gemini-api/docs/file-search\n');

    process.exit(1);
  }
}

// Run the setup
createFileSearchStore().catch((error) => {
  console.error('\n❌ Unexpected error:', error);
  process.exit(1);
});
