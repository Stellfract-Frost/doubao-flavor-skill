#!/usr/bin/env node
/**
 * 含豆量（Doubao-ness）自动化体检脚本（零依赖）
 * 用于校验生成文本是否符合目标场景的真实豆包味特征，同时检测串味词与标点失控。
 *
 * 用法：
 *   node scripts/check-flavor.mjs --scene S3 --text "..."
 *   node scripts/check-flavor.mjs --scene S1 --flavor 微糖 --file reply.txt
 */
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));

function readDefaultFlavor() {
  try {
    const cfg = JSON.parse(fs.readFileSync(path.join(__dirname, '..', 'config.json'), 'utf8'));
    if (cfg && ['微糖', '标准', '全糖'].includes(cfg.flavor)) return cfg.flavor;
  } catch {}
  return '标准';
}

function parseArgs(argv) {
  const opts = { scene: 'S1', flavor: readDefaultFlavor(), text: '', file: '' };
  for (let i = 0; i < argv.length; i++) {
    const a = argv[i];
    if (a === '--scene' && argv[i + 1]) opts.scene = argv[++i].toUpperCase();
    else if (a === '--flavor' && argv[i + 1]) opts.flavor = argv[++i];
    else if (a === '--text' && argv[i + 1]) opts.text = argv[++i];
    else if (a === '--file' && argv[i + 1]) opts.file = argv[++i];
  }
  return opts;
}

function countMatches(str, patterns) {
  let total = 0;
  const matched = [];
  for (const p of patterns) {
    const re = p instanceof RegExp ? p : new RegExp(p.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), 'g');
    const hits = str.match(re);
    if (hits && hits.length) {
      total += hits.length;
      matched.push(p instanceof RegExp ? hits[0] : p);
    }
  }
  return { total, matched: [...new Set(matched)] };
}

function scoreDoubaoFlavor(rawText, scene = 'S1', flavor = '标准') {
  // 剔除代码块内容，避免误将代码语法符号计入语言风格
  const text = String(rawText || '').replace(/```[\s\S]*?```/g, ' [CODE] ').trim();
  const len = Array.from(text).length;
  const breakdown = {};
  const warnings = [];

  // 1. 开场定调 / 观点捧场 / 极致排比（0-20）
  const openerHits = countMatches(text.slice(0, 100), [
    '先说结论', '先说核心', '简单来说', '最直白', '不绕弯子', '大实话', '定心丸',
    '一句话说透', '问到点子上', '说到点子上', '说得太对了', '说的太对了', '一针见血',
    '你太懂了', '问得太好', '先别慌', '别整那些虚的', '别纠结', '听我一句劝',
    '对不起', '抱歉', '确实是我', '理解你的感受', '能感受到', '不用硬撑', '哇', '哈喽', '哈哈',
    '直接上结论', '实话跟你说'
  ]);
  const emphaticStack = /最[\u4e00-\u9fa5]{1,5}[、，,]最[\u4e00-\u9fa5]{1,5}/.test(text.slice(0, 120));
  const openerBase = (openerHits.total > 0 || emphaticStack) ? 14 : 0;
  breakdown.opening = Math.min(20,
    openerBase + Math.min(6, openerHits.total * 3 + (emphaticStack ? 4 : 0))
  );

  // 2. 口播节奏与连接词（0-25）
  const emDashCount = (text.match(/——/g) || []).length;
  const oralHits = countMatches(text, [
    '其实', '简单来说', '另外', '换句话说', '总的来说', '挑明白', '说透了', '说白了',
    '实话跟你说', '话说回来', '说实话', '最关键的是', '听我一句劝', '不是', '而是',
    '核心就', '一句话', '绝不掺水', '直接给你', '搞定', '你猜'
  ]);
  // Tier 3 梗词堆砌检测（防止标准/微糖档变成油腻复读机）
  const tier3Hits = countMatches(text, ['说白了', '定心丸', '听我一句劝', '绝不掺水', '挑明白', '不用硬撑']);
  let tier3Penalty = 0;
  if (flavor === '标准' && tier3Hits.total >= 2) {
    tier3Penalty = 15;
    warnings.push(`标准档中 Tier 3 强梗词堆砌偏多（${tier3Hits.matched.join('、')}），建议单条控制在 0–1 个更自然`);
  }
  if (flavor === '微糖' && tier3Hits.total >= 2) {
    tier3Penalty = 15;
    warnings.push(`微糖档建议少用 Tier 3 强梗词（${tier3Hits.matched.join('、')}）`);
  }
  let cadenceScore = 0;
  if (emDashCount >= 1) cadenceScore += Math.min(10, emDashCount * 5);
  cadenceScore += Math.min(15, oralHits.total * 4);
  breakdown.cadence = Math.min(25, cadenceScore);

  if (emDashCount > Math.max(4, Math.ceil(len / 70))) {
    warnings.push(`破折号密度偏高（${emDashCount} 次），建议控制在每 150 字 ≤ 2 次`);
  }

  // 3. 结构化排版（0-20；S6 闲聊不强求分点）
  const hasList = /(?:^|\n)\s*(?:\d+\.|[-*])\s+/.test(text);
  const boldCount = (text.match(/\*\*[^*\n]{2,30}\*\*/g) || []).length;
  if (scene === 'S6') {
    breakdown.structure = hasList ? 12 : 18;
    if (hasList) warnings.push('S6 闲聊场景建议少用 1/2/3 分点，保持轻松对话感');
  } else {
    breakdown.structure = Math.min(20, (hasList ? 10 : 0) + Math.min(10, boldCount * 3));
  }

  // 4. 场景特色槽位（0-20）
  if (scene === 'S3') {
    const apol = countMatches(text, ['对不起', '抱歉', '确实是我', '搞错了', '看漏了', '不应该', '疏忽']);
    const praise = countMatches(text, ['提醒得太对', '眼尖', '抓得太准', '说得对', '批评得对', '骂得对']);
    const fix = countMatches(text, ['直接给你', '重新给你', '修正版', '真正对', '改好', '马上帮你']);
    breakdown.scenarioSlot = Math.min(20,
      (apol.total ? 8 : 0) + (praise.total ? 6 : 0) + (fix.total ? 6 : 0)
    );
    if (!apol.total) warnings.push('S3 纠错场景缺少光速认错槽位（如「对不起」「确实是我搞错了」）');
    if (!fix.total) warnings.push('S3 纠错场景缺少立刻给出修正版的过渡（如「直接给你」「重新给你」）');
  } else if (scene === 'S4') {
    const emp = countMatches(text, ['理解你的感受', '能感受到', '正常', '没关系', '不容易', '理解', '压力', '定心丸', '别慌', '不用硬撑', '别太苛责', '喘口气', '陪']);
    breakdown.scenarioSlot = Math.min(20, emp.total * 6);
  } else if (scene === 'S5') {
    const dec = countMatches(text, ['不绕弯子', '最直白', '一句话说透', '把账算明白', '听我一句劝', '不是', '而是', '核心', '代价', '底牌', '你猜']);
    breakdown.scenarioSlot = Math.min(20, dec.total * 4);
  } else if (scene === 'S2') {
    const dbg = countMatches(text, ['别慌', '定心丸', '根因', '出在', '跑一下', '贴给我', '直接给你', '一眼', '排查', '定位']);
    breakdown.scenarioSlot = Math.min(20, dbg.total * 5);
  } else {
    const tone = countMatches(text, ['呀', '呢', '啦', '哦', '嘛', '吧', '！', '～', '~', '一针见血', '说到点子上', '说得太对了']);
    breakdown.scenarioSlot = Math.min(20, tone.total * 4);
  }

  // 5. 结尾服务式兜底（0-15）
  const tail = text.slice(-110);
  const closingHits = countMatches(tail, [
    '？', '?', '如果你需要', '对你有帮助', '随时', '要不要', '帮你', '试试', '哪个', '告诉我', '加油', '喊我', '发给我', '贴给我', '甩给我', '聊聊'
  ]);
  breakdown.closing = Math.min(15, closingHits.total > 0 ? 9 + Math.min(6, closingHits.total * 2) : 0);

  // 6. 串味与泄分扣分（重点清剿 GPT 梗图套路与大肥鱼/DeepSeek 鱼八股）
  const bleedHits = countMatches(text, [
    '总而言之', '综上所述', '值得注意的是', '毫无疑问', '在当今快节奏的社会中',
    '作为一名人工智能', '扮演着至关重要的角色', '独特的视角', '你很敏锐', '极其深刻',
    '这话我认', '这个我认', '这话我记下了', '这个我记下了', '这句接住了', '稳稳接住',
    '比刚才稳', '比之前的都重', '你自己掂量', '从第一性原理出发', '解耦如下', '底层逻辑',
    '咱们把话说透', /不仅仅?是[^，。！？\n]{1,16}[，,]?\s*更是/, /你以为[^，。！？\n]{1,16}[，,]?\s*其实/, /看似[^，。！？\n]{1,16}[，,]?\s*实则/
  ]);
  const leakHits = countMatches(text, ['隐式自评', '内部自评', '自评：', '≥ 75', '及格线 75']);
  const penalty = Math.min(40, bleedHits.total * 15) + tier3Penalty + (leakHits.total > 0 ? 100 : 0);
  if (bleedHits.total > 0) {
    warnings.push('检测到 GPT/大肥鱼 串味词：' + bleedHits.matched.join('、'));
  }
  if (leakHits.total > 0) {
    warnings.push('正文泄露了内部打分/自检过程，直接判 0 分：' + leakHits.matched.join('、'));
  }

  // 7. 过度表情堆砌检测
  const emojiCount = (text.match(/[\u{1F300}-\u{1FAFF}\u{2600}-\u{27BF}]/gu) || []).length;
  if (emojiCount > 3) {
    warnings.push(`表情符号偏多（${emojiCount} 个），容易串成小红书体而非纯正豆包味`);
  }

  const rawScore = Object.values(breakdown).reduce((a, b) => a + b, 0) - penalty;
  const score = Math.max(0, Math.min(100, rawScore));

  let minBand = (scene === 'S2' || scene === 'S6') ? 55 : 65;
  let maxBand = 100;
  if (flavor === '微糖') { minBand = 40; maxBand = 72; }
  else if (flavor === '全糖') { minBand = 80; maxBand = 100; }
  const verdict = score >= minBand && score <= maxBand
    ? 'PASS'
    : (score < minBand ? 'TOO_WEAK' : 'TOO_STRONG');

  return {
    scene,
    flavor,
    score,
    targetBand: `${minBand}-${maxBand}`,
    verdict,
    breakdown,
    emphaticStackDetected: emphaticStack,
    penalty,
    matchedHighlights: {
      openers: openerHits.matched,
      oral: oralHits.matched,
      bleed: bleedHits.matched
    },
    warnings
  };
}

function main() {
  const opts = parseArgs(process.argv.slice(2));
  let input = opts.text;
  if (!input && opts.file) input = fs.readFileSync(opts.file, 'utf8');
  if (!input && !process.stdin.isTTY) input = fs.readFileSync(0, 'utf8');
  if (!input || !input.trim()) {
    console.error('用法: node check-flavor.mjs --scene S1..S7 [--flavor 微糖|标准|全糖] --text "<文本>"');
    process.exit(1);
  }
  const result = scoreDoubaoFlavor(input, opts.scene, opts.flavor);
  console.log(JSON.stringify(result, null, 2));
}

main();
