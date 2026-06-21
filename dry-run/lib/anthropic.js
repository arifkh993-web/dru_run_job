import Anthropic from '@anthropic-ai/sdk';

let client;

function getClient() {
  if (!client) {
    if (!process.env.ANTHROPIC_API_KEY) {
      throw new Error('ANTHROPIC_API_KEY is not set. Add it to .env.local — see .env.example.');
    }
    client = new Anthropic({ apiKey: process.env.ANTHROPIC_API_KEY });
  }
  return client;
}

// Calls Claude and parses the response as JSON. The prompt MUST instruct
// Claude to respond with raw JSON only (no markdown fences, no preamble).
export async function askClaudeForJSON(prompt, { maxTokens = 2000 } = {}) {
  const anthropic = getClient();

  const response = await anthropic.messages.create({
    model: 'claude-sonnet-4-6',
    max_tokens: maxTokens,
    messages: [{ role: 'user', content: prompt }],
  });

  const text = response.content
    .filter((block) => block.type === 'text')
    .map((block) => block.text)
    .join('\n');

  const cleaned = text.replace(/```json/g, '').replace(/```/g, '').trim();

  try {
    return JSON.parse(cleaned);
  } catch (err) {
    console.error('Failed to parse Claude response as JSON:', cleaned);
    throw new Error('The AI response was not valid JSON. Please try again.');
  }
}
