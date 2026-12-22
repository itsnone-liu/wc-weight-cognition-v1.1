#!/usr/bin/env node
/** prompt-cache-probe.mjs — 3 次真实调用：同一大 system + 同一 seed，仅末尾小问题不同，
 * 看端点是否返回 prompt cache 命中（usage.prompt_tokens_details.cached_tokens）。
 * 目的：判断「每轮重发 6.4K 字符 system prompt」在账单上是否真的全额。
 */
import { join } from 'node:path';
import { config } from '../../snapshot/config.mjs';
import { complete } from '../../snapshot/learner/llm.mjs';
const { RESEARCHER_SYSTEM } = await import(join(import.meta.dirname, '..', '..', 'snapshot', 'learner', 'prompts.mjs'));
const llm = { ...config.llm, model: config.llm.models.extract, maxOutputTokens: 40 };
const out = [];
for (let i = 0; i < 3; i++) {
  const r = await complete(`Seed: a hypothetical case #${i}. Reply with {"go":true} and nothing else.`,
    llm, { system: RESEARCHER_SYSTEM, temperature: 0 });
  out.push({ i, usage: r.usage, model: r.model, text: r.text.slice(0, 40) });
}
console.log(JSON.stringify(out, null, 1));
