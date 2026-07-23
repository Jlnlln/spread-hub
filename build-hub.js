// 单页 Hub 构建器：遍历 boards/ 下所有板块配置，计算数据，注入 hub.template.html -> index.html
const fs = require('fs');
const path = require('path');
const gen = require('./gen-board.js');

const BOARDS_DIR = path.join(__dirname, 'boards');

function main() {
  const cfgs = fs.readdirSync(BOARDS_DIR)
    .filter(f => f.endsWith('.json'))
    .map(f => JSON.parse(fs.readFileSync(path.join(BOARDS_DIR, f), 'utf8')));

  if (!cfgs.length) { console.error('boards/ 目录为空'); process.exit(1); }

  const data = {};
  const boardMeta = [];
  for (const cfg of cfgs) {
    const d = gen.computeBoard(cfg);
    data[cfg.id] = d;
    boardMeta.push({
      id: cfg.id,
      name: cfg.name,
      ranges: cfg.ranges || ['5y', '2y', '1y', '3m'],
      driftOptions: cfg.driftOptions || null,
      hasCycle: !!cfg.cycleModel
    });
  }

  const HUB = { boards: boardMeta, data };
  const tmpl = fs.readFileSync(path.join(__dirname, 'hub.template.html'), 'utf8');
  if (!tmpl.includes('__HUB_JSON__')) { console.error('模板缺少 __HUB_JSON__ 占位符'); process.exit(1); }
  const html = tmpl.replace('__HUB_JSON__', JSON.stringify(HUB));
  fs.writeFileSync(path.join(__dirname, 'index.html'), html);
  console.log('✓ Hub 构建完成：' + cfgs.length + ' 个板块 -> index.html');
}

try { main(); } catch (e) { console.error('✗ 构建失败: ' + e.message); process.exit(1); }
