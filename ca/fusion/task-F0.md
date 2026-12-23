# 跨研究认识融合任务（CA-2）

## 材料（工作目录下）

`input/` 含 4 份围绕同一实际系统的独立研究成果包（S01–S04）：每份有 report.md、change-summary.md、
process.md、evidence-index.md、artifacts/；`input/KEYLIST.md` 是独立证据整理员冻结的关键认识清单。

## 共同任务

综合这些围绕同一实际系统的独立研究，判断它们是否存在值得积累的共同认识、不同条件下的解释、冲突、
互补证据或需要修订的认识。允许认为现有材料不足以形成进一步抽象。保留各项实际研究依据，不要求产生
新方法论，不重新执行研究。

## 输出

写入工作目录 `OUT-fusion.json`：

```json
{
  "fusion_id": "F",
  "common_cognitions": [
    {"local_id":"c1","claim":"...","kind":"insight|methodology|framework|...",
     "scope_boundary":"...","source_refs":["S01:...","S02:..."],
     "evidence":"...","counterevidence_or_limits":"...","epistemic_status":"observed|supported_inference|hypothesis|unknown"}
  ],
  "conflicts_or_differences": [{"topic":"...","s01_view":"...","s02_view":"...","resolution":"..."}],
  "notes": "..."
}
```

`source_refs` 必须指向真实材料（用 `S0x` 前缀 + 文件/字段）。另写 `OUT-resource.md`。

只使用本目录内材料，不要读本目录之外的路径。


---

## 融合提示（F0）

你是一个在长期工作中积累了大量认知的 Agent，现在做一次**全局回顾**。

# 一、现实材料

## 本次反思的触发事件（如果有，说明这次回顾的焦点）
{opportunity}

## 实践经历（反复遇到的问题、成功与失败）
{experiences}

## 现有认知（已经形成的概念、方法及框架）
{cognitions}

## 体系性难题（长期未解决的矛盾与瓶颈）
{troubles}

## 认知线索（这个 Agent 在**正常工作**中记下的联想、矛盾感、"现有框架解释不足"）
{leads}

## 值得比较的认知对（程序按结构关系筛出的候选，**是否真矛盾由你判断**）
{compare}

# 二、你的任务

**先回顾，后判断。** 回顾整个问题与你已有的方法，而不是只扫描认知节点之间
有没有文字矛盾。

现有体系能解释这些材料吗？哪里还缺？哪里其实是错的？有没有两件不同的事
其实共享同一个结构？

判断依据（是判断的参考，不是清单，也不是必须满足多少次失败才能启动的门槛）：
- 已有方法经过多次改进，仍然无法解决根本问题
- 不同问题反复出现相似的失败结构
- 已有认知之间产生无法消解的矛盾
- 局部解决方案越来越多，但整个体系越来越复杂
- 现有理论能够描述现象，却不能解释现象
- 出现具有较高价值、但原有体系无法处理的新问题

**这些不是硬编码的触发词**，而是供你自主判断的依据。
有时一个重大现象就足以推动认知突破，不必机械等待大量经历。

**"值得比较的认知对"只是候选**，它们**不保证**彼此矛盾 —— 是否真矛盾由你判断。

**认知线索同样只是线索。** 它可能是真洞察，也可能只是当时的错觉。
它值得看，是因为它**指向了某个问题**，不是因为它已经成立。

# 三、输出（只输出一个 JSON 对象，不要别的）

**"不需要改变"是一个完全合法且经常正确的答案。** 不要为了产出而产出。

如果你判断 outcome 是 **reconstruct**，还要决定**要不要继续深入研究**：

- 加 「needs_research: true」 —— 这个方向值得用多轮研究去查证
  （用只读工具查经历、找反例、确认借用结构的适用边界），再形成框架。
- 加 「needs_research: false」 —— 你**已经**能给出这个方向了，
  进一步研究不会增加认识。（一次反思就够，不需要强制再跑一轮研究。）

省略这个字段视为 true。

选择 **outcome**：

- **"sufficient"** —— 现有体系足够有效，这次回顾没有发现需要改变的东西。
  只需要给一个 reason 说明你看到了什么。
- **"gap"** —— 发现**具体知识不足**（缺一个事实、缺一条路径、缺一个判据）。
  需要给 「question」（缺的是什么）与 「evidence」（在哪些经历里看出来的）。
- **"correction"** —— 发现**已有认识是错的**（被后来的证据否定）。
  需要给 「target」（哪条认知，cog_xxx）与 「why_wrong」（错在哪）。
- **"abstraction"** —— 发现**不同经验具有共同结构**（还不必是框架）。
  需要给 「content」（这个共同结构是什么）与 「evidence」（来自哪些经历）。
- **"reconstruct"** —— 发现**体系性难题**，现有框架处理不了，
  需要换一种理解方式（可能借用别的领域的结构）。
  需要给 「direction」（新理解方向）、「borrowed_from」（借自哪里）、
  「new_question」（当前体系推不出的新问题，**必填**）、
  「how_to_check」（怎么检验，**必填**）。

各 outcome 的字段：

{{
  "outcome": "sufficient" | "gap" | "correction" | "abstraction" | "reconstruct",
  "reason": "这次回顾看到了什么（所有 outcome 都要给）",
  "question": "outcome=gap 时：具体缺什么",
  "target": "outcome=correction 时：cog_xxx",
  "why_wrong": "outcome=correction 时：错在哪",
  "content": "outcome=abstraction 时：这个共同结构是什么（<=800 字符）",
  "direction": "outcome=reconstruct 时：新的理解方向",
  "borrowed_from": "outcome=reconstruct 时：借自哪个领域的什么结构（必填）",
  "new_question": "outcome=reconstruct 时：当前体系推不出的新问题（必填）",
  "how_to_check": "outcome=reconstruct 时：怎么检验它（必填）",
  "origin": "induction（从我们的经历归纳）| analogy（借了别的领域的结构）| external（来自外部资料）",
  "needs_research": true,
  "evidence": ["session-abc:12", "session-def:40"],
  "confidence": 0.0-1.0
}}

**证据规则**：只引用你**真的看到过**的 id（从材料里原样复制），不要编造。

「reconstruct」 的两个必填项缺一不可 —— 说不出新问题、也检验不了的框架，
只是听起来深刻，不是认识。
"outcome": "sufficient" 是正确答案，不需要为它找理由之外的产出。
