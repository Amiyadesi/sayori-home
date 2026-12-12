# 从书桌到下一款游戏

2026-12-12 第二轮浏览器复查。对照上一轮主站 `6cc57d9`、博客 `613bb6e` 与内容 `83e0223`。改动只在 `codex/creator-discovery-20261212`，这份记录描述本地构建。初次审查与其他站点结果见[首轮记录](creator-review.md)

## 访客体验

| 谁在找 | 从哪里开始 | 怎样继续 |
| --- | --- | --- |
| 初次到访 | 书桌《守望》旁的「更多游戏」 | 《溯》和 DelayTrace 并排，过去的自己分别是同伴与追逐者。七款游戏都用一句玩法说明和作品原图介绍 |
| 想玩的玩家 | 博客首页、开发日志、复盘和书桌 | 六款提供网页试玩，一款指向 Windows 下载页。标注《守望》触控、Mio 的多窗口体验和《溯》的推荐平台。按游戏类型筛选后可复制网址、切换语言或用浏览器返回 |
| 贡献者 | 目录的「源码」或简历的作品窗口 | 目录只链接核实为公开的五个仓库，简历的九个项目可以从作品列表直达仓库。源码可读性与授权范围请看各项目说明 |
| 合作方 | 游戏目录页尾、简历、关于页 | 合作游戏标出本人角色，个人联系方式与工作室委托入口分开。简历支持键盘操作、移动端返回列表与打印，脚本丢失时保留全部内容 |

主页保留直接试玩。目录页尾与博客页尾保留 itch.io 作者入口。游戏在 itch.io 上运行，目录不自动加载游戏、不替访客下载文件。公开信息依据[作品页](https://amiya-desi.itch.io/)与作者履历。开发复盘与游戏试玩分别链接，便于从文章继续找作品

## 内容与渲染

- [游戏原稿](https://github.com/Amiyadesi/sayori-articles/blob/codex/creator-discovery-20261212/home/games.json)包含八语条目，繁体按主站既有流程从简体转换。作品的可用语言以各游戏平台为准
- `scripts/render-games-page.mjs` 生成九份静态 HTML。首屏两张图片直接加载，其他图片标为延迟加载。图源中《溯》和 Mio 复用站内履历封面，其余取自各自 itch.io 页面。Last Minute Echo 展示的是菜单
- canonical、十个 hreflang（含 x-default）、Open Graph、CollectionPage 和有序的 VideoGame 列表与可见内容一同生成。站点地图和语言路由加入游戏页。关闭脚本可浏览全目录并从语言菜单切换
- 跨仓库验证请检出同一分支的 [sayori-blog](https://github.com/Amiyadesi/sayori-blog/tree/codex/creator-discovery-20261212) 和 [sayori-articles](https://github.com/Amiyadesi/sayori-articles/tree/codex/creator-discovery-20261212)。未来若分批发布，应确保主站目录已可访问再启用博客中指向它的链接

## 实测与复现

主站 158 项 Node 测试通过。博客 244 项通过，Astro 检查 394 个文件有 6 个提示、零错误和警告。[博客和日记复测记录](https://github.com/Amiyadesi/sayori-blog/blob/codex/creator-discovery-20261212/docs/desk-review.md)含构建方法与日记拆分验证。内容校验和异常数据测试通过

| 范围 | 结果 |
| --- | --- |
| 游戏目录 | Chromium 158、WebKit 26.5，九语 × 320、390、844、1440 像素 × 脚本开关，共 144 组基础布局检查通过。另测 200% 字号、触控、键盘、返回与前进及筛选后切换语言，检查 36 张整页截图的生成 |
| 可访问性 | axe-core 4.14.1 在 Chromium 使用 WCAG 2.0、2.1 A 和 AA 标签，游戏页九语各测 390 和 1440 宽，简历九语各测作品弹窗和桌面，未报告违规 |
| 加载 | Chromium 在本地同时将语言路由和筛选脚本延迟 900 毫秒。预留按钮高度前，中文 390、德文 320、英文 1440、巴西葡语 390 像素的布局偏移记录依次为 0.04794、0.07993、0.02134、0.08435。修复后四次均未记录偏移。自动化测试另拦截筛选脚本并比较释放前后首图纵坐标，允许误差 1 像素 |
| 作品简历 | 九语 × 正常、禁用脚本、单独阻断简历脚本共 27 种情况。45 个桌面窗口样本检查遮挡。九语公版与合成身份私版用 Playwright 导出共 18 份 PDF，均为两页 A4。检查私版链接，未残留本机文件路径 |
| 跨站 | 扫描本地主站与博客共 726 页的 37,122 个站内链接，其中 1,260 个跨站，缺失页面和锚点为零。按链接出现次数计，未抓取第三方链接 |
| 完整操作 | WebKit 简中、英语、德语、日语四条路径。书桌照片与服务弹窗 → 《守望》复盘 → 开发日志 → 游戏目录源码筛选 → GMTK 复盘。另测博客到简历和随笔定位 |

同级放置主站、博客、内容和创作自由宣言仓库。先构建九语博客，然后在主站运行以下命令。浏览器测试需要 Playwright 对应的 Chromium 与 WebKit，Chromium 也可以用 `CHROMIUM_PATH` 指定

```sh
npm ci
node scripts/sync-home-content.mjs
npm test
npm run test:browser
npm run test:games
BROWSER=webkit npm run test:games
npm run test:resume
node scripts/check-mobile-journey.mjs
python3 scripts/check-creator-links.py
```

截图位于本地 `output/games/`、`output/mobile/` 和 `output/resume/`。测试未覆盖真机、人工读屏器、生产 CDN、第三方游戏运行或实际下载。本环境的 Chromium 原生命令行打印超时，PDF 使用相同页面渲染器与 Playwright 输出，未验证原命令行导出全流程
