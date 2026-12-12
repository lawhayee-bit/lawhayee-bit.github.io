# 刘恒言 · Hengyan Liu

上海街景是首页。菜单、页尾的「观景漫游」和快捷键 V 都通往完整的 [霁雪水墨长卷](ink.html)。水墨页默认显示正文，点击「只看风景」或按 V 可以隐藏正文。按 Esc 恢复阅读，点击左上角「返回街景」回到上海。两版共用数据和语言设置，主题分别保存。

两版的项目都从五幅全景进入。点击光点、场景下的文字，或按左右方向键切换观看位置。在窄屏上可以左右滑动画面。「翻阅项目档案」通往项目方法和图表。作品图像是叙事插画，现场交互是演示。

直接打开 `index.html` 即可使用，无需构建工具。

## GitHub Pages

本副本保留原来的 `origin`。发布脚本只允许将本地 `main` 推送至 `pages` 远端的 `lawhayee-bit/lawhayee-bit.github.io`，不强制覆盖远端历史。首次发布时，脚本会在目标账号下创建缺失的公开仓库并启用 GitHub Actions。若重新克隆后缺少 `pages`，先执行 `git remote add pages https://github.com/lawhayee-bit/lawhayee-bit.github.io.git`。

```sh
gh auth login --hostname github.com --web --git-protocol https --scopes workflow
gh auth setup-git --hostname github.com
bash scripts/publish-pages.sh
```

工作流检查 JavaScript 语法，只发布网页、样式、脚本和素材。发布脚本会等待工作流完成，然后按提交逐文件比对线上内容。目标地址为 https://lawhayee-bit.github.io/。
