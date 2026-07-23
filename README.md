# 风格扩散监控 Hub

单页多页签 A 股风格扩散监控看板：**上证 − 创业板差值** + 周期律理论中枢 + 去趋势 ±2σ 残差通道。纯 SVG 自绘、零外部 CDN 依赖。

## 文件结构
| 文件 | 作用 |
|---|---|
| `build-hub.js` | 构建入口：遍历 `boards/` → 拉数据 → 算通道 → 注入 `hub.template.html` → `index.html` |
| `gen-board.js` | 通用取数+计算模块（**自动探测 node / westock-data 路径，换电脑可移植**） |
| `hub.template.html` | 页面模板（含顶部「数据新鲜度」徽标） |
| `boards/*.json` | 板块配置。**丢一个 json 即加一个监控板** |
| `index.html` | 构建产物（已 gitignore，可随时重建） |

## 本地构建
```bash
node build-hub.js      # 生成 index.html
```

## 新电脑三步还原
1. 安装 WorkBuddy（自带托管 node + westock-data 技能）。
2. 取得本仓库并打开为 WorkBuddy 项目。
3. 运行 `node build-hub.js` 生成 `index.html`；打开即可看。
   - 若 `gen-board.js` 找不到 westock-data，设置环境变量 `WESTOCK_JS` 指向
     `.../westock-data/scripts/index.js` 后重试。

## 每日自动更新（可选）
用 WorkBuddy 自动化，每天 **16:00（收盘后）** 执行：
```
node <项目绝对路径>/build-hub.js
```
提示词沿用原「风格扩散监控 Hub · 每日更新」内容，注意把路径中的用户名换成新电脑的。
`gen-board.js` 已改用 `process.execPath` 与自动探测，无需再改脚本。

---
*本看板仅供研究参考，不构成投资建议。*
