# 刘恒言 · Hengyan Liu

[上海版](https://lawhayee-bit.github.io/) · [霁雪水墨版](https://lawhayee-bit.github.io/ink.html) · [English](https://lawhayee-bit.github.io/?lang=en) · [论文](https://lawhayee-bit.github.io/#paper) · [作品索引](https://lawhayee-bit.github.io/#film-index)

## 浏览

### 上海三幕

从黄浦江畔出发，左右滑动画面或底部缩略图，就能走到[电影院门口](https://lawhayee-bit.github.io/?scene=street)和[窗前书桌](https://lawhayee-bit.github.io/?scene=desk)。慢慢拖动一小段，停一下再松手，就能预览下一幕。快速轻扫可以直接切换，拖到一半也可以往回收。点击街上的人物，第一眼选中的人会改变下文。从书桌可以直接进入各章节。

- 在街道或书桌上横移可查看两侧的细节，横竖屏切换后仍能回到刚才看的位置。要换场景，请划过标题或底部缩略图。
- 切换明暗可看浦江暮色与夜景。打开放大镜后可以拖动镜片，或用方向键移动。
- 阅读时可点山形图标进入水墨版，也可以按 `V`。从水墨版左上角返回，会恢复刚才的阅读进度。

### 霁雪七景

在[完整水墨版](https://lawhayee-bit.github.io/ink.html)点「只看风景」或按 `V` 进入赏景。轻扫画面、点底部罗马数字、滚动滚轮或按方向键可以换景。按 `Home` 或 `End` 跳到首尾。试着轻触水面、亭子或积雪。点「返回阅读」或按 `Esc` 回到刚才读到的地方。

[孤月远岫](https://lawhayee-bit.github.io/ink.html?scene=1) · [松间听雪](https://lawhayee-bit.github.io/ink.html?scene=2) · [飞瀑寒涧](https://lawhayee-bit.github.io/ink.html?scene=3) · [寒江雪霁](https://lawhayee-bit.github.io/ink.html?scene=4) · [鹤渡松林](https://lawhayee-bit.github.io/ink.html?scene=5) · [霁月落樱](https://lawhayee-bit.github.io/ink.html?scene=6) · [雪原归灯](https://lawhayee-bit.github.io/ink.html?scene=7)

用以上直达链接进入时，网址中的 `scene` 会跟着当前场景更新。切换场景不会增加浏览器历史条目。两版共用语言偏好，明暗主题分别保存。网址中的 `?lang=en` 或 `?lang=zh` 优先于已保存的语言。

### 触屏操作

按住上海版的缩略图栏或水墨版的数字栏，沿着玻璃边缘慢慢滑动，可以看见指尖附近的高光和背景折射跟着移动。松手时，画面会顺着滑动方向和速度停稳。连续点选不同场景，可以中途改换目的地。

两版都为系统的边缘手势和双指缩放留出了空间。启用系统的「减少动态效果」后，切景会直接完成。浏览器无法使用 WebGL 时，选景条会改用轻量的绘制方式，仍可滑动和点选。

### 作品与研究

每件作品有三个观察点，可以用画面光点、字幕下的按钮或左右键切换。窄屏上可以横移画面查看细节，横划字幕区或点档案按钮两侧的箭头切换作品。向下翻阅项目档案，点击图表放大。用复制链接按钮分享具体作品，例如[地月运输建模](https://lawhayee-bit.github.io/#project-mcm)。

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
| `assets/liquid.js`、`assets/liquid.css` | 两版共用的局部折射、触摸手势、选中框、画面解码和转场 |
| `app.js` | 导航、两版阅读进度、实验、论文数据、项目阅读器、打印简历与水墨绘制 |
| `styles.css`、`ink.css` | 上海与水墨的布局、配色、玻璃材质与动态效果 |
| `assets/films/screen.css`、`assets/print.css` | 共用阅读器与 A4 打印版式 |
| `assets/views/`、`assets/type/` | 桌面与竖屏画面、缩略图、分享预览图、本地字体及其许可 |

修改文案时同步两种语言和相应的 HTML 预填内容。替换图表、论文首页或证书后，把像素尺寸同步到 `data.js` 的 `imageSizes`，避免加载后推移章节。修改脚本或样式后，先用 Node.js 刷新引用版本，再检查源文件、语言、项目对应关系、锚点和图片。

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
