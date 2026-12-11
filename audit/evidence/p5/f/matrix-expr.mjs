// Emulates the GitHub expression functions used in ci-github-actions.md's reusable workflow.
// format(): '{0}' substitution; join(): array values joined as plain strings; fromJson(): JSON parse.
const format = (f, ...a) => f.replace(/\{(\d+)\}/g, (_, i) => String(a[i]));
const join = (arr, sep = ',') => arr.map(String).join(sep);
const fromJson = (s) => JSON.parse(s);
for (const total of [1, 4]) {
  const inner = total == 1 && '"1/1"' || '"1/4","2/4","3/4","4/4"';
  try {
    const step1 = fromJson(format('[{0}]', inner));
    const joined = join(step1, ',');
    console.log(`OLD shard-total=${total}: join -> ${joined} -> format -> [${joined}] ->`, fromJson(format('[{0}]', joined)));
  } catch (e) { console.log(`OLD shard-total=${total}: fromJson fails: ${e.message}`); }
  const fixed = fromJson(total == 1 && '["1/1"]' || '["1/4","2/4","3/4","4/4"]');
  console.log(`NEW shard-total=${total}:`, JSON.stringify(fixed));
}
