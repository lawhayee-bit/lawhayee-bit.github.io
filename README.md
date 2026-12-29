# 刘恒言 · Hengyan Liu

[上海版](https://lawhayee-bit.github.io/) · [霁雪水墨版](https://lawhayee-bit.github.io/ink.html) · [English](https://lawhayee-bit.github.io/?lang=en) · [论文](https://lawhayee-bit.github.io/#paper) · [作品索引](https://lawhayee-bit.github.io/#film-index)

## 浏览

上海版从黄浦江畔开始。切换明暗可看暮色和夜景，打开右侧放大镜后可以拖动或用方向键移动。右下角三张缩略图依次通往江边、电影院和书桌。点击街上的人物，第一眼选中的人会改变下文。从书桌可以直接进入各章节。

在上海版按 `V` 或使用「水墨版」入口进入七景长卷。在长卷中按 `V` 切换阅读与观景，方向键切换机位，`Esc` 恢复阅读。点击左上角「回到上海」可恢复刚才的进度。两版共用语言偏好，明暗主题分别保存。网址中的 `?lang=en` 或 `?lang=zh` 优先于已保存的语言。

每件作品有三个观察点，可用光点、字幕下的按钮或左右键切换。窄屏可横移画面。下滑阅读项目记录，点击图表放大。读者可用复制链接按钮分享具体作品，例如[地月运输建模](https://lawhayee-bit.github.io/#project-mcm)。

[研究部分](https://lawhayee-bit.github.io/#publications)的预警对比来自[论文表 7](https://www.mdpi.com/2227-9091/14/6/129)。交互实验用于解释方法。声音实验按需播放合成音，不使用麦克风。信纸交给本机邮件应用处理。打印或存为 PDF 会生成当前语言的一页公开简历。

## 本地预览

网站无需构建。用静态服务器可获得和线上一致的字体与图形加载方式。

```sh
python3 -m http.server 8174 --bind 127.0.0.1
```

打开 [上海版](http://127.0.0.1:8174/) 或 [水墨版](http://127.0.0.1:8174/ink.html)。也可直接打开两个 HTML 文件。部分浏览器会限制本地 WebGL 纹理，此时使用备用样式。

## 修改内容

| 文件 | 内容 |
| --- | --- |
| `data.js` | 双语履历、论文、专利申请、实验、获奖记录、项目与场景台词 |
| `index.html`、`ink.html` | 页面结构、分享卡片、首屏中英文和无脚本可读正文 |
| `assets/cover.js` | 浦江画面、玻璃放大镜、三幕切换与触屏手势 |
| `app.js` | 导航、两版阅读进度、实验、论文数据、项目阅读器、打印简历与水墨绘制 |
| `styles.css`、`ink.css` | 上海与水墨的布局、配色、玻璃材质与动态效果 |
| `assets/films/screen.css`、`assets/print.css` | 共用阅读器与 A4 打印版式 |
| `assets/views/`、`assets/type/` | 桌面与竖屏画面、缩略图、分享预览图、本地字体及其许可 |

修改文案时同步两种语言和相应的 HTML 预填内容。修改脚本或样式后，先用 Node.js 刷新引用版本，再检查源文件、语言、项目对应关系、锚点和图片。

```sh
node scripts/check-site.cjs --update
node scripts/check-site.cjs
git diff --check
```

## 发布

本工作副本使用 `pages` 远端发布到 [lawhayee-bit/lawhayee-bit.github.io](https://github.com/lawhayee-bit/lawhayee-bit.github.io)，保留原有的 `origin`。提交并确认分支为 `main` 后，核对推送目标并使用常规快进推送。

```sh
git remote get-url --push pages
git push pages HEAD:refs/heads/main
```

[Pages 工作流](https://github.com/lawhayee-bit/lawhayee-bit.github.io/actions/workflows/pages.yml) 只打包两份 HTML、两份根目录 CSS、`app.js`、`data.js` 和 `assets/`。已有的 `scripts/publish-pages.sh` 也可用于完整发布和逐文件校验。它需要 GitHub CLI 授权，首次使用时会检查仓库与 Pages 设置。
