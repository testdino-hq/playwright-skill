// Summarises one run log: tokens, cost, turns, skill use and guides read.
import { readFileSync } from 'node:fs';
const lines = readFileSync(process.argv[2], 'utf8').split('\n').filter((l) => l.startsWith('{')).map((l) => JSON.parse(l));
const init = lines.find((l) => l.type === 'system' && l.subtype === 'init') || {};
const result = lines.find((l) => l.type === 'result') || {};
const tools = lines.filter((l) => l.type === 'assistant').flatMap((l) => l.message.content.filter((c) => c.type === 'tool_use'));
const skillCalls = tools.filter((t) => t.name === 'Skill').map((t) => t.input.skill ?? t.input.command ?? JSON.stringify(t.input));
// Agents read guides with the Read tool or through Bash (cat, sed, head).
const guidesRead = [...new Set(tools.flatMap((t) => {
  const text = t.name === 'Read' ? t.input.file_path || '' : t.name === 'Bash' ? t.input.command || '' : '';
  return [...text.matchAll(/\.claude\/skills\/playwright-skill\/([\w./-]+\.md)/g)].map((m) => m[1]);
}))];
const u = result.usage || {};
console.log(JSON.stringify({
  model: init.model, skillsAvailable: (init.skills || []).filter((s) => /playwright/i.test(s)), 
  isError: result.is_error, subtype: result.subtype, turns: result.num_turns, costUsd: result.total_cost_usd,
  inputTokens: (u.input_tokens || 0) + (u.cache_creation_input_tokens || 0) + (u.cache_read_input_tokens || 0), outputTokens: u.output_tokens,
  skillCalls, guidesRead,
}));
