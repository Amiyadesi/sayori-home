# Amiya 的书桌

[**sayori.org**](https://sayori.org/) 是 Amiya 的个人网站。从一页手记出发，可以找到独立游戏、文章和在做的小东西。

- [关于 Amiya](https://sayori.org/about/) · [社交与作品](https://sayori.org/social/) · [公共服务](https://sayori.org/services/)
- [创作自由宣言](https://sayori.org/manifesto/) · [繁體中文](https://sayori.org/zh-hant/manifesto/) · [English](https://sayori.org/en/manifesto/)
- [Project 34：她的空间](https://sayori.org/?paper=0617) · [博客](https://blog.sayori.org/)

网站用静态 HTML、CSS 和浏览器 JavaScript 构建，部署于 Cloudflare Pages。Project 34 是仅在进入时加载的 2D 桌面游戏。

## 本地运行

将 [sayori-articles](https://github.com/Amiyadesi/sayori-articles) 和 [creative-freedom-manifesto](https://github.com/Amiyadesi/creative-freedom-manifesto) 克隆到与本仓库同级的目录。使用 Node.js 22 或更新版本：

```sh
npm ci
node scripts/sync-home-content.mjs
node scripts/build-manifesto.mjs
npx wrangler pages dev public
```

也可用静态服务器浏览 `public/`（不运行 Pages Functions）。`npm test` 运行站点测试；跨站 Project 34 检查可使用相邻的 `sayori-blog` 仓库或指定 `P34_BLOG_PUBLIC`。

## 更新书桌并复查页面

首页正文与推荐语取自相邻内容仓库的 `home/surface.*.json`，繁体版从简体版生成。模板和链接在 `scripts/home-page.html` 与 `scripts/render-home-page.mjs`。旧版内容没有 `surface.feature` 时，同步会保留已提交的首页。作品照片来自[作者发布的《守望》实机截图](https://amiya-desi.itch.io/watchkeeper)

修改首页脚本或样式时请编辑 `public/script.notebook.js`、`public/styles.notebook.css`，然后同步生成文件。浏览器检查只读取本地页面，模拟天气和留言，不会向线上服务发送请求

```sh
npm run build:notebook
node scripts/sync-home-content.mjs
npm test
npx playwright install chromium
npm run test:browser
```

可设置 `CHROMIUM_PATH` 使用已有浏览器，截图写入 `output/creator/`。如已在相邻目录构建 `sayori-blog/dist`，还可以检查两站的站内链接与手机触控路径

```sh
python3 scripts/check-creator-links.py
npx playwright install webkit
node scripts/check-mobile-journey.mjs
```

跨站链接检查只依赖 Python 3.9 以上的标准库。WebKit 脚本将截图写入 `output/mobile/`，可通过 `BLOG_DIST` 指向其他本地博客构建目录

## 贡献与许可

欢迎反馈站点问题。主站文案维护于 [sayori-articles 的 home/](https://github.com/Amiyadesi/sayori-articles/tree/main/home)；宣言修订、翻译和公开署名请去[宣言仓库](https://github.com/Amiyadesi/creative-freedom-manifesto)。

站点原创插画、标识、音乐和其他素材保留各自权利。第三方素材遵循随附许可；宣言正文及译文采用 [CC BY 4.0](https://github.com/Amiyadesi/creative-freedom-manifesto/blob/main/LICENSE.md)。

- [宣言构建与名册](docs/manifesto-signers.md)
- [Project 34 开发说明](docs/project-34.md)
- [创作者首页与跨站浏览器回归](docs/creator-review.md)
