import dotenv from 'dotenv';
dotenv.config();

import { generateDeckWithLangChain } from './src/services/ai.service.js';
import { normalizeSlideDeck } from './src/services/slide.service.js';

async function testGeneration() {
  console.log('Testing slide generation with AI service...');
  const rawSlides = await generateDeckWithLangChain({
    topic: 'Enterprise AI Governance Platform',
    presentationType: 'pitch',
    slideCount: 4,
    theme: 'dark',
  });

  console.log(`Generated ${rawSlides.length} raw slides.`);

  const normalized = normalizeSlideDeck(rawSlides, { theme: 'dark' });

  normalized.forEach((s, idx) => {
    console.log(`\n--- Slide ${idx + 1} [${s.tag}] [Layout: ${s.layout}] ---`);
    console.log(`Title: ${s.title}`);
    console.log(`Subtitle: ${s.subtitle}`);
    console.log(`Image Prompt: ${s.imagePrompt}`);
    console.log(`Image URL: ${s.imageUrl ? s.imageUrl.substring(0, 60) + '...' : 'NONE'}`);
    console.log(`Points:`);
    s.points.forEach((p) => console.log(`  - ${p}`));
  });
}

testGeneration().catch(console.error);

