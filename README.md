# 刘恒言 · Hengyan Liu — 霁雪水墨长卷 (Sumi-Ink Winter Monograph)

Personal academic and engineering portfolio for **Hengyan Liu (刘恒言)** (`https://lawhayee-bit.github.io`).

## Spatial & Interactive Architecture
- **Full-Viewport 3D Chinese Sumi-Ink World (`#world-canvas`)**: Inspired by *Sea of Memory*, all elements—Song-dynasty layered ink-wash mountains (`泼墨远山与留白云烟`), 3D snow-laden pine groves (`木松`), overhanging viewport-edge ink pine boughs (`悬枝苍松`), leaping winter squirrels (`松鼠`), and striding polar bears (`北极熊母子`)—inhabit one continuous spatial world across the entire webpage rather than isolated boxes.
- **7 Cinematic Camera Viewpoints (`视角机位转换`)**: Smooth scroll-driven 3D camera transitions (`机位壹 · 远岫俯瞰` through `机位柒 · 积雪归林`) paired with a right-side Camera Director HUD and live cursor parallax look-around.
- **Real Physical Snow Accumulation & Snowbank Interactions (`真实物理积雪与互动`)**: Falling dendritic snowflakes physically accumulate into a dynamic 200-column heightfield along the bottom of the screen and on chapter snow-ledges. Dragging through the snowdrift carves furrows and kicks up powder spray; clicking sculpts glowing warm **snow-lanterns (`雪灯`)** and summons the foreground polar bear and squirrel to trot over, dig playfully in the snow, and forage pine cones.
- **Xuan-Paper (`宣纸`) & Night Sumi (`玄墨`) Themes + Bilingual (`中文 / EN`)**: Complete with Chinese cinnabar carved seals (`朱砂篆印`) and critical-humanities prose.

## 阅读与漫游

直接打开 `index.html` 即可阅读。按 V 进入观景漫游，按左右方向键或点右侧轨道切换机位。按 V 或 Esc 返回正文。点击湖水、雪亭或枝条可触发互动。拖动底部积雪可以拨雪，轻点可点灯。系统开启减弱动态效果后，页面按操作更新画面。

## GitHub Pages

本副本保留原来的 `origin`。发布脚本只允许将本地 `main` 推送至 `pages` 远端的 `lawhayee-bit/lawhayee-bit.github.io`，不强制覆盖远端历史。首次发布时，脚本会在目标账号下创建缺失的公开仓库并启用 GitHub Actions。若重新克隆后缺少 `pages`，先执行 `git remote add pages https://github.com/lawhayee-bit/lawhayee-bit.github.io.git`。

```sh
gh auth login --hostname github.com --web --git-protocol https --scopes workflow
gh auth setup-git --hostname github.com
bash scripts/publish-pages.sh
```

工作流检查 JavaScript 语法，只发布网页、样式、脚本和素材。发布脚本会等待工作流完成，然后按提交逐文件比对线上内容。目标地址为 https://lawhayee-bit.github.io/。
