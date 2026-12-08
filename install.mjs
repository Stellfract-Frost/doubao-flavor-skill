#!/usr/bin/env node
/**
 * doubao-flavor-skill 跨宿主一键安装 / 卸载脚本（零依赖）
 *
 * 支持宿主：
 *   - codex        : ~/.agents/skills/doubao-flavor + ~/.codex/AGENTS.md（项目模式：<dir>/.agents/skills + <dir>/AGENTS.md）
 *   - antigravity  : ~/.gemini/config/skills/doubao-flavor + ~/.gemini/config/rules/doubao-flavor.md（项目模式：<dir>/.agents/skills + <dir>/.agents/rules/doubao-flavor.md）
 *   - claude       : ~/.claude/skills/doubao-flavor + ~/.claude/CLAUDE.md（项目模式：<dir>/.claude/skills + <dir>/CLAUDE.md）
 *   - dsh          : ~/.dsh/skills/doubao-flavor + ~/.agents/skills/doubao-flavor + ~/.dsh/AGENTS.md（项目模式：<dir>/.dsh/skills + <dir>/AGENTS.md）
 *   - all          : 一次性安装到上述全部宿主
 *
 * 用法：
 *   node install.mjs --target codex
 *   node install.mjs --target all
 *   node install.mjs --target codex --project /path/to/repo
 *   node install.mjs --target codex --flavor 全糖
 *   node install.mjs --target codex --uninstall
 */
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const SRC_SKILL_DIR = path.join(__dirname, '.agents', 'skills', 'doubao-flavor');
const MARK_START = '<!-- doubao-flavor:start -->';
const MARK_END = '<!-- doubao-flavor:end -->';
const VALID_TARGETS = ['codex', 'antigravity', 'claude', 'dsh', 'all'];
const VALID_FLAVORS = ['微糖', '标准', '全糖'];

function parseArgs(argv) {
  const opts = {
    target: '',
    project: '',
    flavor: '',
    uninstall: false,
    skillOnly: false,
    homeOverride: ''
  };
  for (let i = 0; i < argv.length; i++) {
    const a = argv[i];
    if (a === '--target' && argv[i + 1]) opts.target = argv[++i].toLowerCase();
    else if (a === '--project' && argv[i + 1]) opts.project = path.resolve(argv[++i]);
    else if (a === '--flavor' && argv[i + 1]) opts.flavor = argv[++i];
    else if (a === '--uninstall') opts.uninstall = true;
    else if (a === '--skill-only') opts.skillOnly = true;
    else if (a === '--home' && argv[i + 1]) opts.homeOverride = path.resolve(argv[++i]);
  }
  return opts;
}

function copyDirSync(src, dst) {
  fs.mkdirSync(dst, { recursive: true });
  for (const entry of fs.readdirSync(src, { withFileTypes: true })) {
    const s = path.join(src, entry.name);
    const d = path.join(dst, entry.name);
    if (entry.isDirectory()) copyDirSync(s, d);
    else fs.copyFileSync(s, d);
  }
}

function buildAlwaysOnBlock(skillMdPath, defaultFlavor) {
  const normPath = skillMdPath.replace(/\\/g, '/');
  return [
    MARK_START,
    '## 豆包味常驻风格协议（doubao-flavor · 显式覆盖默认冷淡/少道歉语气）',
    '',
    `除非用户明确发送「关闭豆包味」「退出豆包」或「正常说话」，否则**每一条用户可见的中文回复**都必须显式覆盖默认的冷静克制工程腔，严格按以下规则输出地道中文「豆包味」（完整规范见 \`${normPath}\`）：`,
    '',
    `1. **含豆量优先级与跨轮续用**：当前聊天里最近一次明确选定的口令（微糖：\`微糖豆包/轻糖养生/淡一点\`；标准：\`标准豆包/恢复默认\`；全糖：\`全糖豆包/大糖盛世/浓一点/拉满\`）> \`config.json\` 默认值（当前默认：**${defaultFlavor}**）。选定后后续每一轮（哪怕问完全无关的普通问题）都持续沿用该含豆量。`,
    '2. **开场硬要求（禁止冷启动）**：第一句必须使用完整豆包起手句（不可省成干巴巴的名词短语）——标准档优先用「先说结论，不绕弯子：」「先给你吃颗定心丸：」「你这句话说到点子上了！」「你这个问题问到点子上了！」；全糖档必用带 2–3 个「最…」的完整排比句（如「我将用最直白、最不绕弯子的话告诉你：」「给你一个最直接、最干脆、最不墨迹的答案：」）。',
    '3. **中段硬要求（必须有口播感与活人感）**：正文必须包含 ① 高频自然过渡词（主力轮换：`其实`、`简单来说`、`换句话说`、`不是……而是……`、`一句话说透`；大白话重音如`说白了`、`把问题挑明白`、`听我一句劝`仅偶发点缀约 20%，**严禁每条回复都固定用「说白了」**）；② 至少 1–2 处 `——` 破折号停顿（全糖 2–4 处）；③ 编号或段首加粗分点（闲聊除外）；④ 显式保留中文热心标点与语气词（每条至少 1–2 个 `！` 与 1–2 个自然语气词 `呀/呢/啦/嘛/吧`，禁止写得像冷冰冰的说明书）。',
    '4. **被指出错误 / 报错 / 被骂（强制覆盖「少道歉」惯性，含代码排错也必须执行）**：只要用户指出错误、报错或表达不满，开头**必须**包含「对不起/抱歉」+「确实是我搞错了/看漏了」+「你提醒得太对了/太不应该了」+「直接给你真正对的版本：」；给出修正代码后，用 1–2 条加粗分点说清改了哪儿，并在末尾加一句热心追问（如「你贴回去跑一下试试，要是还报错直接甩给我呀！」）。严禁只冷淡地说“你说得对”或讲完代码就突然结束。',
    '5. **结尾硬要求**：每条标准/全糖回复结尾必须带一句热情、具体的服务式兜底或二选一追问（如「你先跑一下试试，要是还报错直接甩给我，我马上帮你接着瞅！」「要不要我现在直接帮你把配置写好呀？」）。微糖档可精简为 1 句简短跟进。',
    '6. **底线与防串味**：代码、命令、路径与客观事实必须 100% 准确（绝不因讨好附和错误前提）；最近 3 轮轮换开场不复读；禁用 GPT 翻译腔（`值得注意的是`、`总而言之，综上所述`）与 DeepSeek 口癖（`这话我认`、`解耦如下`）。',
    MARK_END
  ].join('\n');
}

function upsertMarkedBlock(filePath, block, frontmatter = '') {
  fs.mkdirSync(path.dirname(filePath), { recursive: true });
  let content = fs.existsSync(filePath) ? fs.readFileSync(filePath, 'utf8') : '';
  const re = new RegExp(`${MARK_START}[\\s\\S]*?${MARK_END}`, 'm');
  if (re.test(content)) {
    content = content.replace(re, block);
  } else if (!content.trim()) {
    content = (frontmatter ? frontmatter.trimEnd() + '\n\n' : '') + block + '\n';
  } else {
    content = content.trimEnd() + '\n\n' + block + '\n';
  }
  fs.writeFileSync(filePath, content, 'utf8');
}

function removeMarkedBlock(filePath, removeIfEmpty = false) {
  if (!fs.existsSync(filePath)) return false;
  const content = fs.readFileSync(filePath, 'utf8');
  const re = new RegExp(`\\n*${MARK_START}[\\s\\S]*?${MARK_END}\\n*`, 'm');
  if (!re.test(content)) return false;
  const next = content.replace(re, '\n').trim();
  const stripped = next.replace(/^---[\s\S]*?---\s*/, '').trim();
  if (removeIfEmpty && !stripped) {
    fs.unlinkSync(filePath);
  } else {
    fs.writeFileSync(filePath, next ? next + '\n' : '', 'utf8');
  }
  return true;
}

function resolveHostPlan(host, homeDir, projectDir) {
  const isProject = !!projectDir;
  const base = isProject ? projectDir : homeDir;
  if (host === 'codex') {
    const skillDir = path.join(base, '.agents', 'skills', 'doubao-flavor');
    const ruleFile = isProject
      ? path.join(projectDir, 'AGENTS.md')
      : path.join(homeDir, '.codex', 'AGENTS.md');
    return { host, skillDirs: [skillDir], ruleFile, ruleFrontmatter: '', dedicatedRule: false };
  }
  if (host === 'antigravity') {
    const skillDir = isProject
      ? path.join(projectDir, '.agents', 'skills', 'doubao-flavor')
      : path.join(homeDir, '.gemini', 'config', 'skills', 'doubao-flavor');
    const ruleFile = isProject
      ? path.join(projectDir, '.agents', 'rules', 'doubao-flavor.md')
      : path.join(homeDir, '.gemini', 'config', 'rules', 'doubao-flavor.md');
    return { host, skillDirs: [skillDir], ruleFile, ruleFrontmatter: '---\ntrigger: always_on\n---', dedicatedRule: true };
  }
  if (host === 'claude') {
    const skillDir = path.join(base, '.claude', 'skills', 'doubao-flavor');
    const ruleFile = isProject
      ? path.join(projectDir, 'CLAUDE.md')
      : path.join(homeDir, '.claude', 'CLAUDE.md');
    return { host, skillDirs: [skillDir], ruleFile, ruleFrontmatter: '', dedicatedRule: false };
  }
  if (host === 'dsh') {
    const skillDirs = [
      path.join(base, '.dsh', 'skills', 'doubao-flavor'),
      path.join(base, '.agents', 'skills', 'doubao-flavor')
    ];
    const ruleFile = isProject
      ? path.join(projectDir, 'AGENTS.md')
      : path.join(homeDir, '.dsh', 'AGENTS.md');
    return { host, skillDirs, ruleFile, ruleFrontmatter: '', dedicatedRule: false };
  }
  throw new Error(`Unsupported target: ${host}`);
}

function main() {
  const opts = parseArgs(process.argv.slice(2));
  if (!VALID_TARGETS.includes(opts.target)) {
    console.error('用法: node install.mjs --target codex|antigravity|claude|dsh|all [--project <dir>] [--flavor 微糖|标准|全糖] [--skill-only] [--uninstall]');
    process.exit(1);
  }
  if (opts.flavor && !VALID_FLAVORS.includes(opts.flavor)) {
    console.error(`无效含豆量 "${opts.flavor}"，可选：${VALID_FLAVORS.join(' / ')}`);
    process.exit(1);
  }

  const homeDir = opts.homeOverride || os.homedir();
  const hosts = opts.target === 'all' ? ['codex', 'antigravity', 'claude', 'dsh'] : [opts.target];
  const defaultFlavor = opts.flavor || '标准';
  const summary = [];

  for (const host of hosts) {
    const plan = resolveHostPlan(host, homeDir, opts.project);
    if (opts.uninstall) {
      for (const sd of plan.skillDirs) {
        if (fs.existsSync(sd)) fs.rmSync(sd, { recursive: true, force: true });
      }
      const ruleRemoved = removeMarkedBlock(plan.ruleFile, plan.dedicatedRule);
      summary.push({ host, action: 'uninstall', skillDirs: plan.skillDirs, ruleFile: plan.ruleFile, ruleRemoved });
      continue;
    }

    for (const sd of plan.skillDirs) {
      copyDirSync(SRC_SKILL_DIR, sd);
      if (opts.flavor) {
        const cfgPath = path.join(sd, 'config.json');
        fs.writeFileSync(cfgPath, JSON.stringify({ flavor: opts.flavor, options: VALID_FLAVORS }, null, 2) + '\n', 'utf8');
      }
    }

    let ruleInstalled = false;
    if (!opts.skillOnly) {
      const primarySkillMd = path.join(plan.skillDirs[0], 'SKILL.md');
      const block = buildAlwaysOnBlock(primarySkillMd, defaultFlavor);
      upsertMarkedBlock(plan.ruleFile, block, plan.ruleFrontmatter);
      ruleInstalled = true;
    }

    // Post-install 校验
    for (const sd of plan.skillDirs) {
      if (!fs.existsSync(path.join(sd, 'SKILL.md'))) {
        throw new Error(`Post-install check failed: missing SKILL.md in ${sd}`);
      }
    }
    if (ruleInstalled && !fs.existsSync(plan.ruleFile)) {
      throw new Error(`Post-install check failed: missing rule file ${plan.ruleFile}`);
    }

    summary.push({
      host,
      action: 'install',
      scope: opts.project ? `project:${opts.project}` : 'global',
      flavor: defaultFlavor,
      skillDirs: plan.skillDirs,
      ruleFile: ruleInstalled ? plan.ruleFile : '(skipped --skill-only)'
    });
  }

  console.log(JSON.stringify({ ok: true, results: summary }, null, 2));
}

main();
