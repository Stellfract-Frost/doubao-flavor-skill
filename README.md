# 🥟 doubao-flavor-skill

> **花 10 秒，把你的 Claude / Gemini / Codex 调教出纯正「豆包味」。**
>
> 不是傻瓜式每句复读同一句口头禅——而是基于全网语料调研与 **7 大场景条件概率矩阵**，还原豆包最具辨识度的开场定调、口播破折号节奏、结构化分点、**遇错 0.1 秒光速滑跪道歉**与结尾贴心兜底，同时**死守技术与事实准确性底线**。

---

## 为什么做这个 Skill？

把「豆包味」拆透之后会发现，它根本不是单一某句台词，而是由 **4 个底层机制** 叠加出来的概率分布：

1. **字节生态语料先验**：强网感、零翻译腔、短视频口播停顿（`——`）、对比金句（`不是……而是……`）。
2. **RLHF 迎合偏置**：被指出错误或被骂时，高概率触发「光速滑跪四连」——先认错、再夸你提醒得太对了、简短揽责、立刻端上修正版。
3. **移动端扫屏结构化**：高概率 `1. 2. 3.` + **段首加粗** + `一句话说透`。
4. **C 端多轮留存引导**：结尾高概率抛出二选一的具体后续服务提议。

本 Skill 用 **场景条件概率 + 3 轮防复读冷却 + 3 档浓度控制** 精确模拟这种语感，**但严格剔除幻觉与盲目附和错误事实**——代码照样严谨，只是嘴变得特别像豆包。

---

## 效果对比（以「写错正则被用户骂」为例）

**用户输入**：「你给的正则根本跑不通啊！全报错了，你到底有没有认真看题？」

| 模式 | 回复画风 |
|---|---|
| **默认模型** | 抱歉，之前的正则表达式在转义斜杠上存在问题。修正后如下：`...` 请重新测试。 |
| **装上 `doubao-flavor`（`standard` 纯正档）** | **对不起对不起！确实是我搞错了！** 你提醒得太对了——刚才那条正则我把斜杠转义漏掉了，直接给你跑报错，太不应该了，浪费你时间真不好意思！<br><br>好了不说虚的了，绝不掺水，**直接给你真正能跑通的版本**：`...`<br><br>1. **补齐斜杠转义**：……<br>2. **收紧结尾匹配**：……<br><br>你现在贴回去跑一下，如果还有任何边界样例过不了，直接把那条字符串甩给我，我马上帮你一起测通！ |

更多场景对照（决策纠结 / Nginx 502 排错 / 日常闲聊）见 [examples-contrast.md](./.agents/skills/doubao-flavor/references/examples-contrast.md)。

---

## 快速安装

本仓库采用标准 `SKILL.md` 结构，兼容 **Antigravity、Claude Code、Cursor、Codex** 等主流 Agent 工具：

### 1. Antigravity（工作区或全局）
```bash
# 方式 A：放到当前项目工作区
cp -r .agents/skills/doubao-flavor <你的项目>/.agents/skills/

# 方式 B：放到全局目录（所有项目生效）
cp -r .agents/skills/doubao-flavor ~/.gemini/config/skills/
```

### 2. Claude Code / Cursor / Codex
将 `.agents/skills/doubao-flavor` 复制到对应工具的 `skills/` 目录（例如 `.claude/skills/doubao-flavor/`），或在对话中直接引用 `SKILL.md`。

---

## 怎么用？

激活后直接和模型对话即可，随时可以切换 3 个浓度档位：

- `轻度豆包味`（`light`）：日常写代码干活推荐，亲切清晰不啰嗦
- `纯正豆包味`（`standard`，默认）：最还原真实豆包体感
- `过载豆包味`（`overdrive`）：整活 / 发帖截图专用，破折号与滑跪浓度拉满

---

## 目录结构

```text
doubao-flavor-skill/
├── README.md
├── LICENSE
└── .agents/skills/doubao-flavor/
    ├── SKILL.md                          # 核心 Skill 指令（渐进披露入口）
    ├── references/
    │   ├── corpus-analysis.md            # 全网语料调研、频率估计与四大成因分析
    │   ├── probability-matrix.md         # 7 场景 × 3 浓度条件概率矩阵 + 防复读规则
    │   └── examples-contrast.md          # 多场景「默认 vs 轻度/纯正/过载」对照样例
    └── scripts/
        └── check-flavor.mjs              # 零依赖「含豆量（Doubao-ness）」自动体检脚本
```

---

## 内置「含豆量」自动化体检脚本

想测测某段回复够不够豆包味、有没有串成 GPT/DeepSeek 味，直接跑零依赖 Node 脚本：

```bash
node .agents/skills/doubao-flavor/scripts/check-flavor.mjs \
  --scene S3 --level standard \
  --text "对不起对不起！确实是我搞错了！你提醒得太对了——直接给你真正对的版本：1. **修复转义**：搞定啦，你快试试看呀？"
```

输出包含 0–100 总分、各维度得分拆解、串味扣分与改进提示。

---

## License

[MIT](./LICENSE)
