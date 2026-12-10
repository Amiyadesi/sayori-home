## Project 34：她的桌面

从 `https://sayori.org/?paper=0617` 或主页纸角进入；博客同样支持 `?paper=0617`。真实页面会渐渐活过来，聊天、拖字、拆螺丝和打砖块都可用鼠标、键盘或触屏操作。按 `` ` `` 或点 `>_` 打开终端。结局和跨世界暗号保存在 `p34_desk_v1` Cookie；普通浏览不会写入。

共享真源为 `public/p34-desk*.js` 与 `p34-desk.css`；台词在 `p34-desk-script.js`。旧 3D 文件暂时保留，不参与新入口。

```powershell
python -m http.server 8980 --bind 127.0.0.1 --directory public
node scripts/sync-p34-space.mjs ../sayori-blog/public
npm test
```
