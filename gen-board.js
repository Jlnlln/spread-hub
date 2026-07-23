// 通用板块取数+计算模块（配置驱动）。
// 用法(CLI): node gen-board.js boards/<id>.json  -> 写出 <id>-data.json
// 模块被 build-hub.js require，用于一次性计算所有板块。
//
// 限制：formula 仅支持 2 个指数 (a=indices[0], b=indices[1])。
//       风格扩散类板块都是 2 指数差值/比值，足够覆盖；如需多指数可扩展。

const { execFileSync } = require('child_process');
const fs = require('fs');
const path = require('path');
const os = require('os');

// 可移植：直接用"运行本脚本的 node 进程"，不再硬编码用户名路径（换电脑即可用）
const NODE = process.execPath;

// 可移植：按优先级探测 westock-data 脚本位置，支持环境变量 WESTOCK_JS 覆盖
function resolveWestock() {
  const candidates = [
    process.env.WESTOCK_JS,
    'G:/WorkBuddy/resources/app.asar.unpacked/resources/builtin-skills/westock-data/scripts/index.js',
    path.join(os.homedir(), '.workbuddy', 'skills', 'westock-data', 'scripts', 'index.js')
  ].filter(Boolean);
  for (const c of candidates) { try { if (fs.existsSync(c)) return c; } catch (e) {} }
  throw new Error('未找到 westock-data 脚本，请设置环境变量 WESTOCK_JS 指向 .../westock-data/scripts/index.js');
}
const WESTOCK = resolveWestock();

function fmtDate(d) {
  return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0');
}
function today() { return fmtDate(new Date()); }
function startFor(years) { const d = new Date(); d.setFullYear(d.getFullYear() - years); return fmtDate(d); }

// 解析 westock-data 的 kline 输出：每行 `| code | date | open | close | high | low | ...`
function parseKline(text) {
  const map = {};
  text.split('\n').forEach(line => {
    if (!line.includes('|')) return;
    const p = line.split('|').map(s => s.trim());
    if (p.length < 5) return;
    const code = p[1], date = p[2], close = p[4];
    if (!code || !date) return;
    const c = parseFloat(close);
    if (isNaN(c)) return;
    (map[code] = map[code] || {})[date] = c;
  });
  return map;
}

function fetchKline(codes, years) {
  const start = startFor(years);
  const out = execFileSync(NODE, [WESTOCK, 'kline', codes.join(','), '--start', start, '--end', today()], { maxBuffer: 1e8 }).toString('utf8');
  return parseKline(out);
}

function computeBoard(cfg) {
  const years = cfg.years || 8;
  const closes = fetchKline(cfg.indices, years);
  const codes = cfg.indices;
  codes.forEach(c => { if (!closes[c] || !Object.keys(closes[c]).length) throw new Error('无数据: ' + c); });
  const common = Object.keys(closes[codes[0]]).filter(d => codes.every(c => closes[c] && closes[c][d] != null));
  common.sort();
  if (!common.length) throw new Error('无公共交易日: ' + codes.join(','));
  // 仅支持 2 指数：a=indices[0], b=indices[1]
  const fn = new Function('a', 'b', 'return (' + cfg.formula + ');');
  const series = common.map(d => ({ x: d, y: fn(closes[codes[0]][d], closes[codes[1]][d]) }));
  const last = series[series.length - 1];
  const meta = {
    generatedAt: new Date().toISOString(),
    startDate: series[0].x,
    endDate: last.x,
    totalDays: series.length,
    indices: { a: codes[0], b: codes[1] },
    cycleModel: cfg.cycleModel || null,
    currentSH: closes[codes[0]][last.x],
    currentCYB: closes[codes[1]][last.x]
  };
  return { meta, series };
}

if (require.main === module) {
  const p = process.argv[2];
  if (!p) { console.error('用法: node gen-board.js boards/<id>.json'); process.exit(1); }
  const cfg = JSON.parse(fs.readFileSync(p, 'utf8'));
  try {
    const d = computeBoard(cfg);
    fs.writeFileSync(cfg.id + '-data.json', JSON.stringify(d));
    console.log(`✓ ${cfg.id}: ${d.series.length} 交易日, 当前=${d.series[d.series.length - 1].y.toFixed(1)}`);
  } catch (e) {
    console.error('✗ ' + cfg.id + ': ' + e.message);
    process.exit(1);
  }
}

module.exports = { computeBoard, fetchKline };
