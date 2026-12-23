#!/usr/bin/env node
/** pro-cache-probe.mjs — 2 次真实调用（research 档 pro 模型）：
 * ①验证 RESEARCHER_SYSTEM 的真实 token 数（对照字符估算）②验证同一 system 第二次是否命中缓存。
 */
import { join } from 'node:path';
import { config } from '../../snapshot/config.mjs';
import { complete } from '../../snapshot/learner/llm.mjs';
const { RESEARCHER_SYSTEM } = await import(join(import.meta.dirname, '..', '..', 'snapshot', 'learner', 'prompts.mjs'));
const llm = { ...config.llm, model: config.llm.models.research, maxOutputTokens: 30 };
const out = [];
for (let i = 0; i < 2; i++) {
  const r = await complete(`Seed test ${i}: answer with {"conclude":{"type":"NOTHING"}} only.`, llm, { system: RESEARCHER_SYSTEM, temperature: 0 });
  out.push({ i, model: r.model, usage: r.usage, text: r.text.slice(0, 60) });
}
console.log(JSON.stringify({ systemChars: RESEARCHER_SYSTEM.length, out }, null, 1));
