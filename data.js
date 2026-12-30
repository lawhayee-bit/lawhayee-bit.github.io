window.PORTFOLIO_DATA = {
  imageSizes: {
    "assets/paper-risks.jpg": [849, 1200],
    "assets/figures/cert_chia.jpg": [900, 671],
    "assets/figures/cert_eco.jpg": [680, 1024],
    "assets/figures/cert_mcm.jpg": [900, 694],
    "assets/figures/chia_correspondence.jpg": [761, 370],
    "assets/figures/chia_cvaw.jpg": [761, 505],
    "assets/figures/chia_heatmap.jpg": [809, 379],
    "assets/figures/mcm_mc.jpg": [861, 331],
    "assets/figures/mcm_pareto.jpg": [753, 383],
    "assets/figures/mcm_sobol.jpg": [861, 349],
    "assets/figures/mcm_surface.jpg": [915, 365]
  },
  bibtex: `@article{liu2026cmwsl,
  author  = {Liu, Hengyan and Shen, Yisu and Jiang, Aiping},
  title   = {Public-Data Causal Multiscale Wavelet Spillover Learning for Stock Index Volatility Forecasting and Risk Early Warning},
  journal = {Risks},
  volume  = {14},
  number  = {6},
  pages   = {129},
  year    = {2026},
  doi     = {10.3390/risks14060129}
}`,

  /* Minimalist Monograph Line-Engraving Schematics */
  projectVisuals: {
    chia: `<svg viewBox="0 0 380 140" fill="none" xmlns="http://www.w3.org/2000/svg">
      <line x1="24" y1="112" x2="356" y2="112" stroke="currentColor" stroke-opacity="0.22" stroke-width="1"/>
      <line x1="68" y1="22" x2="68" y2="122" stroke="currentColor" stroke-opacity="0.22" stroke-width="1"/>
      <circle cx="136" cy="64" r="34" stroke="#c7b089" stroke-opacity="0.65" stroke-width="1" stroke-dasharray="3 3"/>
      <circle cx="192" cy="54" r="26" stroke="currentColor" stroke-opacity="0.45" stroke-width="1"/>
      <circle cx="174" cy="84" r="22" stroke="currentColor" stroke-opacity="0.32" stroke-width="1"/>
      <circle cx="136" cy="64" r="2.5" fill="#c7b089"/>
      <circle cx="192" cy="54" r="2.5" fill="currentColor" fill-opacity="0.75"/>
      <circle cx="174" cy="84" r="2.5" fill="currentColor" fill-opacity="0.55"/>
      <path d="M244 96 C 266 90, 282 62, 304 58 C 320 55, 332 38, 346 32" stroke="#c7b089" stroke-width="1.2"/>
      <circle cx="346" cy="32" r="3" fill="#c7b089"/>
      <text x="244" y="106" fill="currentColor" fill-opacity="0.5" font-family="monospace" font-size="9">N = 795 · KMO 0.95</text>
      <text x="80" y="30" fill="#c7b089" font-family="Georgia, serif" font-style="italic" font-size="11">Valence — Arousal Topology</text>
    </svg>`,

    mcm: `<svg viewBox="0 0 380 140" fill="none" xmlns="http://www.w3.org/2000/svg">
      <circle cx="76" cy="82" r="32" stroke="currentColor" stroke-opacity="0.45" stroke-width="1"/>
      <circle cx="76" cy="82" r="22" stroke="currentColor" stroke-opacity="0.18" stroke-width="1" stroke-dasharray="2 3"/>
      <circle cx="308" cy="48" r="14" stroke="#c7b089" stroke-opacity="0.8" stroke-width="1"/>
      <path d="M108 76 C 172 26, 236 26, 294 45" stroke="currentColor" stroke-opacity="0.38" stroke-width="1" stroke-dasharray="4 4"/>
      <line x1="108" y1="82" x2="294" y2="50" stroke="#c7b089" stroke-width="1.2"/>
      <circle cx="204" cy="65.5" r="3" fill="#c7b089"/>
      <text x="142" y="116" fill="currentColor" fill-opacity="0.5" font-family="monospace" font-size="9">PARETO FRONTIER · α* = 0.92</text>
    </svg>`,

    sync: `<svg viewBox="0 0 380 140" fill="none" xmlns="http://www.w3.org/2000/svg">
      <rect x="38" y="38" width="76" height="64" stroke="currentColor" stroke-opacity="0.4" stroke-width="1"/>
      <rect x="266" y="38" width="76" height="64" stroke="currentColor" stroke-opacity="0.4" stroke-width="1"/>
      <polygon points="190,28 228,70 190,112 152,70" stroke="#c7b089" stroke-opacity="0.8" stroke-width="1"/>
      <line x1="114" y1="70" x2="152" y2="70" stroke="currentColor" stroke-opacity="0.45" stroke-width="1"/>
      <line x1="228" y1="70" x2="266" y2="70" stroke="currentColor" stroke-opacity="0.45" stroke-width="1"/>
      <text x="58" y="73" fill="currentColor" fill-opacity="0.75" font-family="monospace" font-size="10">NODE A</text>
      <text x="286" y="73" fill="currentColor" fill-opacity="0.75" font-family="monospace" font-size="10">NODE B</text>
      <text x="175" y="73" fill="#c7b089" font-family="Georgia, serif" font-style="italic" font-size="11">cmp</text>
    </svg>`,

    canteen: `<svg viewBox="0 0 380 140" fill="none" xmlns="http://www.w3.org/2000/svg">
      <circle cx="190" cy="70" r="44" stroke="currentColor" stroke-opacity="0.32" stroke-width="1"/>
      <circle cx="190" cy="70" r="28" stroke="#c7b089" stroke-opacity="0.65" stroke-width="1" stroke-dasharray="3 3"/>
      <line x1="56" y1="70" x2="146" y2="70" stroke="currentColor" stroke-opacity="0.35" stroke-width="1"/>
      <line x1="234" y1="70" x2="324" y2="70" stroke="#c7b089" stroke-opacity="0.65" stroke-width="1"/>
      <circle cx="56" cy="70" r="3" fill="currentColor" fill-opacity="0.6"/>
      <circle cx="324" cy="70" r="3" fill="#c7b089"/>
      <text x="52" y="54" fill="currentColor" fill-opacity="0.55" font-family="monospace" font-size="8.5">VISION + WEIGHT</text>
      <text x="174" y="73" fill="#c7b089" font-family="Georgia, serif" font-style="italic" font-size="11">LSTM</text>
      <text x="256" y="54" fill="currentColor" fill-opacity="0.55" font-family="monospace" font-size="8.5">CO₂ TARGET</text>
    </svg>`,

    voice: `<svg viewBox="0 0 380 140" fill="none" xmlns="http://www.w3.org/2000/svg">
      <line x1="28" y1="72" x2="352" y2="72" stroke="currentColor" stroke-opacity="0.16" stroke-width="1"/>
      <path d="M36 72 Q 48 26, 60 72 T 84 72 T 108 72 T 132 72 T 156 72" stroke="currentColor" stroke-opacity="0.45" stroke-width="1.1"/>
      <line x1="184" y1="30" x2="184" y2="114" stroke="#c7b089" stroke-opacity="0.7" stroke-width="1" stroke-dasharray="3 3"/>
      <path d="M212 72 Q 232 42, 252 72 T 292 72 T 332 72" stroke="#c7b089" stroke-width="1.3"/>
      <text x="150" y="24" fill="#c7b089" font-family="Georgia, serif" font-style="italic" font-size="10.5">H(z) Bilinear Cut · 1.2 kHz</text>
    </svg>`
  },

  zh: {
    nav: {
      about: "关于",
      publications: "研究",
      projects: "作品",
      experience: "履历",
      honors: "荣誉",
      contact: "联系",
      themeNight: "玄墨",
      themeDay: "宣纸"
    },
    cameraShots: [
      { target: "#top", label: "机位壹 · 孤月远岫", tag: "CAMERA I · MOON OVER THE PEAKS", hint: "轻点月下，惊起一行鹤" },
      { target: "#about", label: "机位贰 · 松间听雪", tag: "CAMERA II · UNDER THE PINE", hint: "拂过松枝，看松鼠跃起" },
      { target: "#publications", label: "机位叁 · 飞瀑寒涧", tag: "CAMERA III · FALLS IN THE MIST", hint: "轻点镜湖，唤一叶扁舟" },
      { target: "#projects", label: "机位肆 · 寒江雪霁", tag: "CAMERA IV · THE SNOW PAVILION", hint: "轻点湖心亭，邀故人对酌" },
      { target: "#experience", label: "机位伍 · 鹤渡松林", tag: "CAMERA V · CRANES IN FLIGHT", hint: "轻拂鹤群，看它们乘风" },
      { target: "#honors", label: "机位陆 · 霁月落樱", tag: "CAMERA VI · MOONLIT BLOSSOMS", hint: "拂过花枝，落樱如雪" },
      { target: "#contact", label: "机位柒 · 雪原归灯", tag: "CAMERA VII · LANTERNS IN SNOW", hint: "划过积雪，点灯唤白熊" }
    ],
    snowHud: {
      hint: "底部积雪可拨雪燃灯唤白熊松鼠 · 点触湖心亭可举杯对酌 · 点击湖面可唤扁舟并荡水纹",
      sweep: "拂雪重积"
    },
    hero: {
      folio: "SHANGHAI   /   INFORMATION ENGINEERING",
      nameCn: "刘恒言", nameEn: "Hengyan Liu",
      epigraph: "雪落在山上，也落在那条刚刚有人走过的路上。等到天明，我们说，这里从没有人来过。",
      prose: "我叫刘恒言，在上海大学读信息工程。我研究推荐系统和市场波动，也写过一个让两台电脑核对彼此记忆的程序。",
      ctaPrimary: "翻阅作品", ctaSecondary: "论文与专利",
      figures: [
        {num:"3.67",unit:" / 4.0",cap:"学业绩点 · 均分 89.53"},
        {num:"4",unit:" / 149",cap:"推免综合排名"},
        {num:"+12",unit:"%",cap:"Dalian Logic · 离线 Recall@20"},
        {num:"2,513",unit:" 日",cap:"一作论文 · 样本外交易日"}
      ],
      paragraphs: [
        "画一场雪，画家可以在纸上留白。轮到我面对一张表格，空白却成了一件颇为棘手的事。一个人没有点开一件商品。他看了，不喜欢，还是那件商品压根儿就没能出现在他的屏幕上？",
        "在 Dalian Logic 做推荐算法实习时，我学着沿一串点击向后推算。可每当我把这串数字从头读起，那个没有留下记录的人，又回到了我的问题里。"
      ]
    },
    story: {
      name: "刘恒言",
      street: "首页",
      works: "作品",
      bio: "履历",
      me: "关于我",
      lab: "交互实验",
      paper: "研究",
      awards: "荣誉",
      write: "联系",
      question: "电影还没开场。<br>你先看见了谁？",
      clue: "在街上找找我",
      touch: "左右滑动，找找黄书包",
      answer: "背黄书包的那个，<br>是我，刘恒言。",
      read: "读下一段 ↓",
      hint: "看看影院左边的黄书包",
      credit: "上海大学 · 信息工程",
      intro: "一次点击之前",
      desk: "点亮台灯，或翻翻桌上的东西。",
      topics: "实验原理与相关项目",
      tomorrow: "明天还没到",
      foresight: "电影若是从一场暴跌开始，此前每一笔寻常的交易，都像是伏笔。做预测，得先把最后一卷胶片收起来。",
      day: " / 2,513 个样本外交易日",
      past: "每格一天，亮色标出此前 1,260 天",
      future: "拖动预测日",
      projects: "五个交互项目",
      work: "实习经历",
      edu: "教育经历",
      details: "课程、语言与课外生活",
      end: "散场以后",
      letter: "喜欢哪个项目，或是对哪一步有疑问？写信告诉我。要是你只想聊聊上海的电影，也欢迎。",
      copy: "复制邮箱",
      print: "打印简历",
      back: "返回首页 ↑",
      cat: "嘘。等它睡醒再说。",
      people: [[6.2,79,6.6,18,"读报的人","他翻到财经版，先看了昨天的预测。"],[16.5,79.4,5.3,20.5,"遛狗的人","她要去书店。狗另有打算。"],[29.1,77.3,4.3,20,"书店门口","读到第十七页，他还没决定买不买。"],[46.35,78.4,4.3,22,"背黄书包的人","我在等《花样年华》开场。你找到我了。"],[59.1,78.8,4.9,21.5,"红裙子","她在看时间。手机却记下了一次唤醒。"],[69.4,77.3,4.6,20,"花店店员","今天第三个人问，有没有一枝就卖的花。"],[77.3,79.7,5.8,16.5,"长椅上的人","他没有买票，在这里听完了散场的音乐。"],[84.1,77.7,5.2,20,"背琴的人","她背着琴，嘴里哼的是隔壁放的歌。"],[93.3,81.7,8,22,"骑车的人","他抄了近路，错过了这一整条街的橱窗。"]],
      objects: [[22,69,"courses","课本"],[35,76,"voice","耳机 · 语音变声"],[51,63,"publications","电脑 · 波动率论文"],[70,73,"canteen","电路板 · 智慧食堂"],[87,80,"cat","橘猫"],[48,91,"major-lab","笔记本 · 实验"]]
    },
    about: {
      numeral: "Chapter I.",
      title: "一格空白的来历",
      lead: "一个人没点开的东西，在记录里是什么样子？",
      paragraphs: [
        "我叫刘恒言，在上海大学中欧工程技术学院读信息工程。做推荐算法实习时，我整天对着一串串点击记录，试着猜下一次点击会落在哪儿。",
        "后来我总想起一件小事。要是把书店挪到街角，少了一个人进去，能说他不爱读书了吗？做模型的时候，我也想知道，一个人作出选择以前，究竟看见了什么。"
      ],
      coordinates: [
        { roman: "i.", title: "序列推荐", desc: "把一次会话按时间排好，用 PyTorch 实现 OneRec。试着改变最近一次点击的权重，比较三件物品的得分。" },
        { roman: "ii.", title: "波动预测", desc: "用单侧平稳小波变换把同一条序列分到三个时间尺度。模拟信号展示冲击，论文部分列出样本外结果。" },
        { roman: "iii.", title: "地月运输", desc: "美赛报告用混合整数线性规划比较运输方案，再以蒙特卡洛模拟和 Sobol 分析检查风险。滑块仅演示物资如何分配。" },
        { roman: "iv.", title: "语音信号处理", desc: "用 FFT 比较语音的频谱，用巴特沃斯低通滤波器削弱高频。这里用合成音做试听，不需要麦克风。" }
      ],
      ledgerCourseLabel: "课程选读",
      ledgerCourseNote: "87 门计入绩点的课程中，49 门为满绩 4.0，78.2% 的课程绩点达到 3.7 或以上。",
      courses: [
        { name: "C 语言程序设计", val: "98 / 100" },
        { name: "信号分析与处理 A", val: "94 / 100" },
        { name: "线性代数 B", val: "92 / 100" },
        { name: "微积分 / 通信原理", val: "91 / 100" },
        { name: "操作系统 / 智慧城市", val: "Grade A" },
        { name: "数字电路与可编程逻辑", val: "88 / 100" }
      ],
      ledgerLangLabel: "语言",
      langs: [
        { title: "中文", sub: "母语" },
        { title: "English", sub: "流利 · IELTS 7.0" },
        { title: "Français", sub: "CEFR B1" }
      ],
      ledgerTechLabel: "编程与工具",
      techs: ["Python", "PyTorch", "OneRec", "LightGBM", "scikit-learn", "Pandas", "Matplotlib", "C / C++", "Linux / Bash", "MATLAB", "MILP", "Git", "LaTeX"],
      ledgerLifeLabel: "课外",
      lifeNote: "我在校合唱团唱歌，参加了 2025 上海学生合唱节。课余也做志愿者，累计服务 33.1 小时。",
      interests: ["竞技辩论", "二级市场观察", "钢琴", "合唱艺术", "戏剧表演", "抱石攀岩"],
      labHeading: "四个交互实验",
      labs: [
        {
          id: "recsys",
          tab: "推荐",
          title: "最近一次点击，应该占多大分量？",
          caption: "移动滑块，比较三次点击的权重。这是一个简化示例。我在 Dalian Logic 的 OneRec 实验中，离线 Recall@20 提升了 12%。",
          sliderLabel: "近期行为权重",
          min: 0, max: 100, val: 78, unit: "%"
        },
        {
          id: "wavelet",
          tab: "波动",
          title: "如果只能看到今天",
          inkCaption: "三个时间尺度上的模拟信号，会怎样回应同一次冲击？实测结果见下一章的论文。",
          caption: "让同一次冲击落在三种时间尺度上。这里的曲线是模拟信号，论文中的样本外结果可以在下方对照。",
          sliderLabel: "冲击强度",
          min: 10, max: 100, val: 65, unit: "%"
        },
        {
          id: "milp",
          tab: "运输",
          title: "一亿吨物资，怎么分？",
          caption: "把物资分给太空电梯和火箭。我们的美赛方案将 92% 交给电梯，模型估算工期 212.8 年，成本 24.32 万亿美元。",
          sliderLabel: "太空电梯份额",
          min: 0, max: 100, val: 92, unit: "%"
        },
        {
          id: "dsp",
          tab: "声音",
          title: "一段声音，什么时候变得陌生？",
          inkCaption: "试听合成音，再调整滑块。截止频率越低，留下的高频成分越少。",
          caption: "试听合成音，再转动旋钮。截止频率越低，留下的高频成分越少。课程实验用 8 kHz 采样、16 位单声道，通带边缘为 1,200 Hz。",
          sliderLabel: "低通截止频率",
          min: 600, max: 3200, val: 1200, unit: " Hz"
        }
      ]
    },
    publications: {
      numeral: "Chapter II.",
      title: "明天还没到",
      lead: "在交易日结束时，把此后的数据全部遮住。只用那天以前能拿到的资料，能把风险看清多少？",
      paper: {
        meta: ["FIRST AUTHOR · 第一作者", "RISKS 2026, 14(6), 129", "CiteScore Q1 · Scopus"],
        title: "Public-Data Causal Multiscale Wavelet Spillover Learning for Stock Index Volatility Forecasting and Risk Early Warning",
        sub: "基于公开数据的因果多尺度小波溢出学习：股指波动率预测与风险预警",
        authorsHtml: "<strong>Hengyan Liu (刘恒言)</strong>, Yisu Shen, Aiping Jiang*",
        narrative: "我在 2,513 个样本外交易日逐日预测标普 500、纳斯达克 100 和道琼斯工业平均指数的波动率。每次只用此前 1,260 个交易日的数据训练模型。在三个指数与三个期限组成的九组检验中，跨市场信号为其中五组带来显著的预测改善。另一个任务是识别高波动事件，平均 PR-AUC 从 0.478 提升到 0.528，加入宏观风险数据后达到 0.593。",
        evidence: [
          { val: "CW = 4.83 (p < 0.001)", lbl: "标普 500 中长期预测显著性 (h=10)" },
          { val: "0.478 → 0.528 → 0.593", lbl: "平均 PR-AUC · 阈值基线、逻辑回归、扩展宏观数据" },
          { val: "2,513 交易日", lbl: "滚动检验中的样本外预测日" }
        ],
        btnModal: "阅读方法",
        btnDoi: "论文原文",
        btnBib: "复制 BibTeX",
        modalKicker: "Risks · 2026 / 14 (6) / 129",
        modalSubhead: "预测与预警的三个步骤",
        modalStages: [
          { num: "ACT I", title: "逐日移动训练窗", desc: "每次只在此前 1,260 个交易日里估计分位数、标准化参数和校准规则，用 HAR 作为比较基准。" },
          { num: "ACT II", title: "分离三种时间尺度", desc: "用单侧 Symlet-4 平稳小波变换分解各指数的波动。这样，计算当天的特征不需要用到明天的数据。" },
          { num: "ACT III", title: "分开评估预测和预警", desc: "从三个指数提取 126 个跨市场特征。LightGBM 预测波动程度，逻辑回归估计高波动事件的概率，并用 F₂ 选择预警阈值。" }
        ]
      },
      patent: {
        meta: ["FIRST INVENTOR · 第一发明人", "PATENT APPLICATION", "CN 202611087108.8"],
        title: "一种公路隧道 TBM 掘进的差异化评价与量化决策方法",
        sub: "国家发明专利申请（2026 年 7 月 21 日获国家知识产权局正式受理）· 申请人：四川省成理智能掘进工程技术研究有限公司",
        narrative: "岩层变了，同一个读数还意味着同一种风险吗？作为第一发明人，我尝试为掘进机不同传感器的读数分配不同的权重，让现场人员能比较掘进参数，复核风险分级。"
      }
    },
    projects: {
      numeral: "Chapter III.",
      title: "五件作品，五个现场",
      lead: "从上海的街头到地月之间。每件作品都可以走进去看看，也能直接翻到我和队友的工作记录。",
      filters: [
        { id: "all", label: "全部" },
        { id: "modeling", label: "建模" },
        { id: "systems", label: "系统" }
      ],
      readMore: "进入作品 ↗",
      items: [
        {
          id: "chia",
          category: "modeling",
          wide: true,
          visual: "chia",
          plateImg: "assets/figures/chia_heatmap.jpg",
          plateCaption: "实证热力图 · 三大情绪人群在九类都市消费场景下的标准化购买意愿",
          gallery: [
            { img: "assets/figures/chia_cvaw.jpg", cap: "图 1 · 多平台评论中愉快与兴奋的程度分布（CVAW）" },
            { img: "assets/figures/chia_heatmap.jpg", cap: "图 2 · 刺激型、放松型与嘴馋型人群各自偏好的消费场景" },
            { img: "assets/figures/chia_correspondence.jpg", cap: "图 3 · 三类消费者与产品特征的对应关系" }
          ],
          index: "01　正大杯 · 全国一等奖（全国前十五）",
          date: "2025.09 — 2026.05",
          title: "美好农家小酥肉 · 上海消费者调查",
          essay: "一条评论里写着「解压」。我想知道，吃的是同一种小酥肉，什么人会在什么场合用这个词？我负责把消费评论与上海 16 个区的 795 份有效问卷放在一起分析。我们识别了三类消费群体，企业采纳了团队提出的市场细分与产品策略。",
          colophon: "Python NLP · 分层 PPS 抽样 · K-Prototypes · 企业正式采纳",
          role: "数据分析负责人",
          archTitle: "怎样从评论走到产品建议",
          stages: [
            { num: "01", title: "读评论", desc: "用 CVAW 词库标注评论的效价与唤醒度，把表达愉快与表达兴奋的词区分开。" },
            { num: "02", title: "核对问卷", desc: "在上海 16 个区进行三阶段分层 PPS 抽样。795 份有效问卷的量表信度 α 为 0.88–0.92，KMO 为 0.95。" },
            { num: "03", title: "区分三类人群", desc: "用 K-Prototypes 同时处理分类特征和连续量表，得到三组消费者（CH = 188.85）。再用多元回归比较购买动机。" },
            { num: "04", title: "给出产品建议", desc: "用 JAR 惩罚分析判断口味过重或过淡会怎样影响满意度。成都希望食品有限公司采纳了团队的建议。" }
          ],
          specTitle: "抽样与分析参数",
          impact: "数据分析负责人 · 795 份问卷 · 全国一等奖",
          spec: [
            ["抽样", "上海 16 个区，三阶段分层 PPS 抽样，795 份有效问卷。"],
            ["量表", "Cronbach’s α 为 0.88–0.92，KMO 为 0.95。"],
            ["分群", "K-Prototypes 分出 3 组，Calinski–Harabasz 指数为 188.85。"],
            ["采纳", "成都希望食品有限公司出具了策略采纳证明。"]
          ]
        },
        {
          id: "mcm",
          category: "modeling",
          wide: false,
          visual: "mcm",
          plateImg: "assets/figures/mcm_mc.jpg",
          plateCaption: "实证仿真 · 300 次蒙特卡洛随机冲击下完工周期与总成本概率密度分布",
          gallery: [
            { img: "assets/figures/mcm_pareto.jpg", cap: "图 4 · 太空电梯与火箭的运力组合" },
            { img: "assets/figures/mcm_mc.jpg", cap: "图 5 · 模拟中的工期与成本分布" },
            { img: "assets/figures/mcm_sobol.jpg", cap: "图 6 · 哪些参数最影响结果（Sobol 敏感度分析）" },
            { img: "assets/figures/mcm_surface.jpg", cap: "图 7 · 水循环率对库存成本的影响" }
          ],
          index: "02　美国大学生数学建模竞赛 · Honorable Mention",
          date: "2026.01 — 2026.02",
          title: "运往月球的一亿吨物资",
          essay: "给十万人建一座月球定居点，电梯和火箭各运多少？我参与建模并编写模拟程序。我们把成本、工期和运力放进同一张表，再让运输系统经历 300 次随机扰动。在报告的假设下，混合方案把 92% 的货物交给太空电梯，其余交给火箭。",
          colophon: "MILP · Monte Carlo · Sobol 敏感度 · CVaR",
          role: "核心队员 · 建模与仿真编程",
          archTitle: "在成本和工期之间选一条路线",
          stages: [
            { num: "01", title: "比较三种方案", desc: "建立含年度运力约束的混合整数线性规划，用 ε 约束法比较各方案的成本和工期。" },
            { num: "02", title: "把故障放回来", desc: "对电梯停运和发射失败做 300 次蒙特卡洛模拟，用 CVaR 衡量最差一批情形中的损失。" },
            { num: "03", title: "检验假设", desc: "用 Sobol 敏感度分析找出关键变量，并对 98% 水循环率下的库存与环境影响另做评估。" }
          ],
          specTitle: "模型假设与结果",
          impact: "建模与仿真 · 300 次模拟 · 美赛 H 奖",
          spec: [
            ["运输任务", "为 10 万人运送 1 亿吨物资。"],
            ["模型结果", "在报告的假设下，太空电梯承担 92% 的运量，火箭承担 8%。"],
            ["风险检验", "进行 300 次蒙特卡洛模拟，计算 CVaR 并做 Sobol 敏感度分析。"],
            ["用水假设", "按 98% 的水循环率计算库存需求。"]
          ]
        },
        {
          id: "sync",
          category: "systems",
          wide: false,
          visual: "sync",
          index: "03　操作系统 · 文件同步",
          date: "2026.04",
          title: "Synchroniseur · 两个目录的双向同步",
          essay: "两份文件都改过，就该留下时间较晚的那份吗？我带队写了一个 Bash 工具，递归扫描两个目录，取出上次同步的记录，再逐字节比对。两边改成了一样，程序就安静地通过。遇到真正的分歧，它停下来，等人决定。",
          colophon: "Bash · 递归扫描 · 版本比对 · 操作回退",
          role: "项目负责人 · 系统设计与冲突处理",
          archTitle: "什么时候可以安全地同步？",
          stages: [
            { num: "01", title: "扫描两个目录", desc: "六个 Shell 模块分别处理入口、递归遍历、内容比对、日志、同步和交互。" },
            { num: "02", title: "找出上次共同状态", desc: "组合文件是否存在、元数据、历史日志和 cmp -s 的结果，减少时间戳精度不同造成的误判。" },
            { num: "03", title: "把分歧交还给人", desc: "内容相同就更新基线。两端各自改动时展示差异，让用户决定保留哪份，并保留可回退的操作记录。" }
          ],
          specTitle: "四种同步情形",
          impact: "项目负责人 · 用 Bash 处理双端修改冲突",
          spec: [
            ["两份内容相同", "保留文件，更新共同基线。"],
            ["仅一端有文件", "把文件复制到另一端。"],
            ["仅一端修改", "将这次修改同步到未改动的一端。"],
            ["两端都修改", "用 cmp -s 核对内容。相同就更新基线，有分歧则显示差异，请用户选择。"]
          ]
        },
        {
          id: "canteen",
          category: "modeling",
          wide: false,
          visual: "canteen",
          index: "04　智能物联网 · 校园食堂",
          date: "2025.11 — 2026.01",
          title: "智慧食堂的备餐预测与余量测量",
          essay: "回收台能称出今天剩了多少饭。可下一餐该少煮哪一锅？我带队把餐盘图像和称重读数配对，区分剩下的食物种类和重量，再用 LSTM 预测各时段的需求，把结果放到备餐人员能查看的图表里。",
          colophon: "AIoT · LSTM · 计算机视觉 · 称重传感",
          role: "项目负责人 · 需求预测与决策支持",
          archTitle: "从回收台回到厨房",
          stages: [
            { num: "01", title: "预估备餐量", desc: "按用餐时段整理历史流水、天气、假期和校历，用 LSTM 预测需求。减少 30% 采购冗余是方案目标。" },
            { num: "02", title: "识别与称重", desc: "只取餐盘区域，合并品类和重量。方案目标为每小时处理 500 个餐盘，识别准确率超过 95%。" },
            { num: "03", title: "反馈给厨房", desc: "用图表比较预测与剩余量，设计节粮积分和过敏原提示。方案也考虑了图像脱敏与数据最小化。" }
          ],
          specTitle: "系统设计目标（尚未实测）",
          impact: "项目负责人 · 用餐盘图像和重量估计余量",
          spec: [
            ["识别与吞吐量", "识别准确率超过 95%，每小时处理 500 个餐盘。"],
            ["采购与成本", "采购冗余减少 30%，食材成本降低 15%。"],
            ["碳足迹", "计划减少 12%。"],
            ["图像采集", "取景范围限于餐盘。"]
          ]
        },
        {
          id: "voice",
          category: "systems",
          wide: false,
          visual: "voice",
          index: "05　数字信号处理 · MATLAB",
          date: "2025.05",
          title: "录下三秒钟的声音 · IIR 滤波与变声",
          essay: "电话里只听见一声「喂」，我们就知道是谁。试着滤去一点高频，再把音调移低，还听得出来吗？我和队友在 MATLAB 里录制并处理语音，用 FFT 对照前后的频谱。我负责技术报告，记录了滤波、清晰度和时长之间的取舍。",
          colophon: "MATLAB · 巴特沃斯 IIR · 双线性变换 · FFT 幅相谱",
          role: "项目负责人 · MATLAB 实现与技术报告",
          archTitle: "让同一句话听起来不同",
          stages: [
            { num: "01", title: "录制与分析", desc: "以 8 kHz、16 位单声道采样，归一化后记录波形和 FFT 幅相谱，留作对照。" },
            { num: "02", title: "低通滤波", desc: "通过双线性变换设计巴特沃斯 IIR 滤波器，把通带和阻带边缘分别设在 1,200 Hz 和 2,000 Hz。" },
            { num: "03", title: "改变音调", desc: "以 0.8 为重采样因子，对照基频、时长与听感的变化。网页里用合成音演示低通滤波。" }
          ],
          specTitle: "数字滤波器参数摘要",
          impact: "项目负责人 · 用 MATLAB 对照滤波前后的声音",
          spec: [
            ["采集", "8 kHz、16 位单声道，归一化至 [−1, 1]。"],
            ["通带", "边缘频率 1,200 Hz，最大衰减 0.5 dB。"],
            ["阻带", "边缘频率 2,000 Hz，最小衰减 60 dB。"],
            ["处理顺序", "用双线性变换设计低通滤波器，滤波后按 0.8 倍重采样。"]
          ]
        }
      ]
    },
    experience: {
      numeral: "Chapter IV.",
      title: "从课堂到实习",
      lead: "在实验室，我可以重放一段信号。在车控应用的测试现场，我得先找出一条没有抵达的指令。",
      workTitle: "实习经历",
      eduTitle: "教育经历",
      work: [
        {
          place: "Dalian Logic Information Technology Co., Ltd.",
          time: "2025.07 — 2025.09",
          role: "推荐算法实习生",
          notes: [
            "比较级联推荐和生成式推荐，任务是用此前的浏览记录预测下一件商品。",
            "用 Python 和 PyTorch 处理长短不一的行为序列，完成组批、填充和掩码设置。",
            "用 OneRec 测试会话生成、偏好对齐和解码效率。离线 Recall@20 提升 12%，线上指标也有统计显著的改善。"
          ]
        },
        {
          place: "上研智联",
          time: "2026.07",
          role: "AI 智能体开发与软件测试实习生",
          notes: [
            "搭建车控应用的自动化测试环境，编写可复用脚本。用 AI 智能体探索界面、生成测试用例，并在界面变化后重新定位控件。",
            "复现连接中断和状态不同步的问题，对照手机与车端日志，追踪一条指令从发出到响应的全过程。"
          ]
        }
      ],
      edu: [
        {
          place: "上海大学 · 中欧工程技术学院",
          time: "2023.09 — 预计 2027.06",
          role: "信息工程 · 工学学士在读",
          notes: [
            "绩点 3.67 / 4.00，平均成绩 89.53，推免综合排名 4 / 149。87 门计入绩点的课程中，49 门为满绩。已获中山大学推免录取。",
            "2023 年 9 月至 2024 年 6 月担任班级团支书，班级共 39 人。随上海大学校合唱团参加 2025 上海学生合唱节。",
            "为国际学生迎新和上海新年马拉松提供志愿服务，累计 33.1 小时。"
          ]
        }
      ]
    },
    honors: {
      numeral: "Chapter V.",
      title: "证书的背面",
      lead: "纸上有个名次，纸外还有 795 份问卷、300 次模拟，和一群一起改报告的人。",
      list: [
        { year: "2026", scope: "NATIONAL · 国家级", name: "国家励志奖学金", grantor: "中华人民共和国教育部 (前 3%)" },
        { year: "2026.05", scope: "NATIONAL 1ST · 全国一等奖", name: "“正大杯”第十六届全国大学生市场调查与分析大赛 全国总决赛一等奖", grantor: "中国商业统计学会 (全国前十五名)" },
        { year: "2026", scope: "FELLOWSHIP · 名企专项", name: "比亚迪奖学金", grantor: "比亚迪慈善基金会（前 0.4%）" },
        { year: "2026", scope: "INTERNATIONAL · 国际级", name: "美国大学生数学建模竞赛 (MCM) Honorable Mention", grantor: "COMAP" },
        { year: "2025–2026", scope: "UNIVERSITY · 校级荣誉", name: "上海大学“优秀学生”称号", grantor: "上海大学（前 3%）" },
        { year: "2023–2024", scope: "FIRST-CLASS · 校级一等", name: "上海大学“品学兼优”一等奖学金", grantor: "上海大学 (综合前 5%)" },
        { year: "2024–2026", scope: "ACADEMIC · 连续两年", name: "上海大学学业优秀奖学金二等奖 (×2) 及 自强不息奖学金 (×2)", grantor: "上海大学" },
        { year: "2025", scope: "INNOVATION · 创新与科普", name: "中国国际大学生创新大赛校赛铜奖 · “可持续，码上 go”科普创意赛二等奖", grantor: "上海大学" },
        { year: "2024–2026", scope: "SPECIAL MERIT · 单项表彰", name: "创新创业奖、文艺体育奖、公益爱心奖及 2024 年本科生军训优秀学员", grantor: "上海大学" }
      ],
      certsHeading: "查看证书原件",
      certificates: [
        { img: "assets/figures/cert_chia.jpg", title: "“正大杯”第十六届全国总决赛一等奖（全国前十五名）" },
        { img: "assets/figures/cert_mcm.jpg", title: "2026 美国大学生数学建模竞赛 Honorable Mention" },
        { img: "assets/figures/cert_eco.jpg", title: "2025“可持续，码上 go”软塑回收科普创意赛二等奖" }
      ]
    },
    contact: {
      numeral: "Chapter VI.",
      title: "见字如面",
      essay: "如果你也在做推荐、时间序列或信号处理，欢迎把遇到的难题写给我。附一段波形、一张图，或一句没想通的话，就很好。",
      btnMail: "致信 · hengyan@shu.edu.cn",
      btnPrint: "打印简历",
      chEmailLbl: "电子信箱（点击复制）",
      chGithubLbl: "代码仓库",
      chPaperLbl: "代表论文 DOI",
      copiedToast: "邮箱已复制",
      bibCopiedToast: "BibTeX 已复制",
      colophonLeft: "© MMXXVI 刘恒言 (Hengyan Liu) · 霁雪落樱水墨长卷",
      colophonRight: "水墨漫游取材于范宽、马远、宋徽宗与歌川广重的画作 · Wikimedia / The Met"
    }
  },

  en: {
    nav: {
      about: "About",
      publications: "Research",
      projects: "Work",
      experience: "CV",
      honors: "Awards",
      contact: "Contact",
      themeNight: "Ink",
      themeDay: "Paper"
    },
    cameraShots: [
      { target: "#top", label: "Shot I · Moon over the peaks", tag: "CAMERA I · MOON OVER THE PEAKS", hint: "Tap the sky to stir the cranes" },
      { target: "#about", label: "Shot II · Under the pine", tag: "CAMERA II · UNDER THE PINE", hint: "Brush the pine to wake the squirrel" },
      { target: "#publications", label: "Shot III · Falls in the mist", tag: "CAMERA III · FALLS IN THE MIST", hint: "Tap the lake to call the skiff" },
      { target: "#projects", label: "Shot IV · The snow pavilion", tag: "CAMERA IV · THE SNOW PAVILION", hint: "Tap the pavilion for a toast" },
      { target: "#experience", label: "Shot V · Cranes in flight", tag: "CAMERA V · CRANES IN FLIGHT", hint: "Glide past the cranes" },
      { target: "#honors", label: "Shot VI · Moonlit blossoms", tag: "CAMERA VI · MOONLIT BLOSSOMS", hint: "Brush the blossoms" },
      { target: "#contact", label: "Shot VII · Lanterns in snow", tag: "CAMERA VII · LANTERNS IN SNOW", hint: "Sweep the snow or tap to light a lantern" }
    ],
    snowHud: {
      hint: "Drag snow to plow · Click snow for lanterns & bears · Click pavilion to toast · Click lake to guide skiff",
      sweep: "Sweep Snow"
    },
    hero: {
      folio: "SHANGHAI   /   INFORMATION ENGINEERING",
      nameCn: "Hengyan Liu", nameEn: "刘恒言",
      epigraph: "Snow falls on the mountain and on the path someone has just taken. By morning we say that no one has ever been here.",
      prose: "I study Information Engineering at Shanghai University. I work on recommendations and market volatility. I also wrote a program that lets two computers compare notes.",
      ctaPrimary: "Explore the works", ctaSecondary: "Paper and patent",
      figures: [
        {num:"3.67",unit:" / 4.0",cap:"GPA · Average 89.53"},
        {num:"4",unit:" / 149",cap:"Graduate recommendation rank"},
        {num:"+12",unit:"%",cap:"Dalian Logic · Offline Recall@20"},
        {num:"2,513",unit:" days",cap:"Out-of-sample trading days"}
      ],
      paragraphs: [
        "A painter can leave the paper bare to give us snow. A blank in a table is harder to read. Someone never clicked on an item. Did they see it and pass it by, or did it never reach their screen?",
        "At Dalian Logic I learned to predict the next click in a sequence. Reading the sequence back, I kept wondering about the person who left no trace."
      ]
    },
    story: {
      name: "Hengyan Liu",
      street: "Home",
      works: "Work",
      bio: "CV",
      me: "About",
      lab: "Experiments",
      paper: "Research",
      awards: "Awards",
      write: "Contact",
      question: "Before the film starts,<br><em>who caught your eye?</em>",
      clue: "Find me on the street",
      touch: "Swipe to find the yellow backpack",
      answer: "The yellow backpack?<br><em>That’s me, Hengyan Liu.</em>",
      read: "Read on ↓",
      hint: "Look just left of the cinema",
      credit: "Shanghai University · Information Engineering",
      intro: "Before the click",
      desk: "Try the lamp or explore the objects on my desk.",
      topics: "How the experiments work",
      tomorrow: "Before tomorrow arrives",
      foresight: "Start a film with a market crash and every ordinary trade looks like foreshadowing. To make a forecast, I have to put the last reel away.",
      day: " / 2,513 out-of-sample days",
      past: "Each square is one day. The previous 1,260 days are highlighted.",
      future: "Move the forecast date",
      projects: "Five interactive projects",
      work: "Internships",
      edu: "Education",
      details: "Courses, languages and campus life",
      end: "After the credits",
      letter: "If a project caught your eye, or a step in the method seems off, I’d love to hear from you. I’m always up for talking about films in Shanghai, too.",
      copy: "Copy email",
      print: "Print CV",
      back: "Back to the top ↑",
      cat: "Shh. Let the cat sleep.",
      people: [[6.2,79,6.6,18,"Newspaper reader","He checks yesterday’s forecast first."],[16.5,79.4,5.3,20.5,"Dog walker","She wants the bookshop. The dog has other plans."],[29.1,77.3,4.3,20,"Reader","Seventeen pages in, he still hasn’t decided."],[46.35,78.4,4.3,22,"Student with the yellow bag","You found me. I’m waiting for In the Mood for Love."],[59.1,78.8,4.9,21.5,"Woman in red","She checks the time. The phone records a wake."],[69.4,77.3,4.6,20,"Florist","A third customer asks if she sells single stems."],[77.3,79.7,5.8,16.5,"Man on the bench","No ticket. He hears the closing score from here."],[84.1,77.7,5.2,20,"Musician","She carries a guitar but hums the tune from next door."],[93.3,81.7,8,22,"Cyclist","A shortcut costs him a street of shop windows."]],
      objects: [[22,69,"courses","Courses"],[35,76,"voice","Headphones · Voice filter"],[51,63,"publications","Laptop · Research"],[70,73,"canteen","Breadboard · Smart canteen"],[87,80,"cat","Cat"],[48,91,"major-lab","Notebook · Lab"]]
    },
    about: {
      numeral: "Chapter I.",
      title: "How a blank cell came to be",
      lead: "What does a person’s silence look like in a dataset?",
      paragraphs: [
        "I’m Hengyan, an Information Engineering student at Shanghai University. During my internship at Dalian Logic I spent my days looking at sequences of clicks and trying to predict the next one.",
        "I kept thinking about a bookshop. Move it around the corner and one fewer person walks in. Have they lost their taste for books? What I want to know first is what they had a chance to see."
      ],
      coordinates: [
        { roman: "i.", title: "Sequential recommendation", desc: "I used PyTorch to implement OneRec. Here you can change the weight on the last click in a three-item example." },
        { roman: "ii.", title: "Volatility forecasting", desc: "A one-sided stationary wavelet transform separates three time scales. The lab uses a simulated shock. The paper reports out-of-sample results." },
        { roman: "iii.", title: "Earth–Moon logistics", desc: "We compared transport plans using mixed-integer linear programming, Monte Carlo simulation and Sobol analysis. The slider illustrates the split only." },
        { roman: "iv.", title: "Speech processing", desc: "We used FFT spectra to examine a Butterworth low-pass filter. The browser plays a synthesised tone and never needs your microphone." }
      ],
      ledgerCourseLabel: "Selected coursework",
      ledgerCourseNote: "I earned a 4.0 in 49 of 87 graded courses and at least 3.7 in 78.2% of them.",
      courses: [
        { name: "C Programming", val: "98 / 100" },
        { name: "Signal Analysis & Processing A", val: "94 / 100" },
        { name: "Linear Algebra B", val: "92 / 100" },
        { name: "Calculus / Comm. Principles", val: "91 / 100" },
        { name: "Operating Systems / Smart City", val: "Grade A" },
        { name: "Digital Circuits and Programmable Logic", val: "88 / 100" }
      ],
      ledgerLangLabel: "Languages",
      langs: [
        { title: "Mandarin", sub: "Native" },
        { title: "English", sub: "Fluent · IELTS 7.0" },
        { title: "Français", sub: "CEFR B1" }
      ],
      ledgerTechLabel: "Programming and tools",
      techs: ["Python", "PyTorch", "OneRec", "LightGBM", "scikit-learn", "Pandas", "Matplotlib", "C / C++", "Linux / Bash", "MATLAB", "MILP", "Git", "LaTeX"],
      ledgerLifeLabel: "Beyond class",
      lifeNote: "I sang with the university choir at the 2025 Shanghai Student Choral Festival and completed 33.1 hours of volunteer work.",
      interests: ["Competitive Debating", "Equity Markets", "Piano", "Choral Music", "Theatre Acting", "Bouldering"],
      labHeading: "Four interactive experiments",
      labs: [
        {
          id: "recsys",
          tab: "Recommendation",
          title: "How much should the last click count?",
          caption: "Move the slider to reweight three clicks. This is a toy example. In my OneRec experiments at Dalian Logic, offline Recall@20 improved by 12%.",
          sliderLabel: "Recency",
          min: 0, max: 100, val: 78, unit: "%"
        },
        {
          id: "wavelet",
          tab: "Volatility",
          title: "What could we know that day?",
          inkCaption: "Compare a simulated shock across three scales. The next chapter gives the published results.",
          caption: "See how a simulated shock appears at three time scales. The research section below gives the measured results.",
          sliderLabel: "Shock strength",
          min: 10, max: 100, val: 65, unit: "%"
        },
        {
          id: "milp",
          tab: "Transport",
          title: "One hundred million tonnes",
          caption: "Split the cargo between elevators and rockets. At 92% by elevator, our MCM model estimated 212.8 years and USD 24.32 trillion.",
          sliderLabel: "Elevator share",
          min: 0, max: 100, val: 92, unit: "%"
        },
        {
          id: "dsp",
          tab: "Speech",
          title: "When does a sound become unfamiliar?",
          inkCaption: "Play a synthetic tone and adjust the slider to hear high frequencies fade.",
          caption: "Play a synthetic tone, then turn the dial. The original study used 8 kHz, 16-bit mono audio and a 1,200 Hz passband edge.",
          sliderLabel: "Low-pass cutoff",
          min: 600, max: 3200, val: 1200, unit: " Hz"
        }
      ]
    },
    publications: {
      numeral: "Chapter II.",
      title: "Before tomorrow arrives",
      lead: "At the close of each trading day, hide every later observation. How much risk can we see using only what was available then?",
      paper: {
        meta: ["FIRST AUTHOR", "RISKS 2026, 14(6), 129", "CiteScore Q1 · Scopus"],
        title: "Public-Data Causal Multiscale Wavelet Spillover Learning for Stock Index Volatility Forecasting and Risk Early Warning",
        sub: "Published June 4, 2026 in Risks (Open Access) · DOI: 10.3390/risks14060129",
        authorsHtml: "<strong>Hengyan Liu</strong>, Yisu Shen, Aiping Jiang*",
        narrative: "For each of 2,513 out-of-sample trading days, I used the previous 1,260 days to forecast volatility in the S&P 500, Nasdaq-100 and Dow Jones Industrial Average. Adding signals from other markets significantly improved volatility forecasts in five of nine index–horizon comparisons. For the separate task of flagging high volatility, mean PR-AUC rose from 0.478 to 0.528 and reached 0.593 with additional macro-risk data.",
        evidence: [
          { val: "CW = 4.83 (p < 0.001)", lbl: "Clark–West Significance (S&P 500, h=10)" },
          { val: "0.478 → 0.528 → 0.593", lbl: "Mean PR-AUC · threshold / logistic / macro extension" },
          { val: "2,513 Trading Days", lbl: "Out-of-sample forecast dates" }
        ],
        btnModal: "Read methods",
        btnDoi: "Open paper",
        btnBib: "Copy BibTeX",
        modalKicker: "Risks · 2026 / 14 (6) / 129",
        modalSubhead: "From daily data to a warning",
        modalStages: [
          { num: "ACT I", title: "Roll the training window", desc: "For each forecast I fitted the quantiles, scaling and calibration rules only on the previous 1,260 trading days. HAR served as a benchmark." },
          { num: "ACT II", title: "Separate three time scales", desc: "A one-sided Symlet-4 stationary wavelet transform decomposes each index without drawing on later observations." },
          { num: "ACT III", title: "Test two distinct tasks", desc: "I extracted 126 cross-index features. LightGBM forecasts volatility. Logistic regression estimates the probability of a high-volatility event, with the warning threshold chosen using F₂." }
        ]
      },
      patent: {
        meta: ["FIRST INVENTOR", "PATENT APPLICATION", "CN 202611087108.8"],
        title: "A Differentiated Evaluation and Quantitative Decision-Making Method for Highway Tunnel TBM Excavation",
        sub: "Accepted by CNIPA on July 21, 2026 · Applicant: Sichuan Chengli Intelligent TBM Engineering Tech Co., Ltd.",
        narrative: "As first inventor, I worked on a method that gives different weights to sensor readings as rock conditions change, so that crews can compare operating parameters and assess risk."
      }
    },
    projects: {
      numeral: "Chapter III.",
      title: "Five projects, five scenes",
      lead: "From a Shanghai street stall to the Moon. Each scene opens onto an experiment, followed by our methods and results.",
      filters: [
        { id: "all", label: "All" },
        { id: "modeling", label: "Models" },
        { id: "systems", label: "Systems" }
      ],
      readMore: "Open project ↗",
      items: [
        {
          id: "chia",
          category: "modeling",
          wide: true,
          visual: "chia",
          plateImg: "assets/figures/chia_heatmap.jpg",
          plateCaption: "Empirical Heatmap · Standardized Purchase Intent Across 3 Affective Personas × 9 Scenes",
          gallery: [
            { img: "assets/figures/chia_cvaw.jpg", cap: "Fig. 1 · Valence and arousal in consumer reviews (CVAW)" },
            { img: "assets/figures/chia_heatmap.jpg", cap: "Fig. 2 · When and where the three groups buy the product" },
            { img: "assets/figures/chia_correspondence.jpg", cap: "Fig. 3 · Consumer groups and product attributes" }
          ],
          index: "01　Chia Tai Cup · National First Prize, top 15",
          date: "Sep 2025 — May 2026",
          title: "Meihao crispy pork · A Shanghai consumer survey",
          essay: "“Stress relief” kept coming up in reviews of crispy pork. Who used that phrase, and on what occasions? I led the analysis of reviews and 795 survey responses across 16 Shanghai districts. We identified three customer groups. The company adopted our segmentation and product recommendations.",
          colophon: "Python NLP · Stratified PPS · K-Prototypes · Enterprise Adoption",
          role: "Data analysis lead",
          archTitle: "From a review to a product decision",
          stages: [
            { num: "01", title: "Read the reviews", desc: "I mapped review language onto CVAW valence and arousal axes to distinguish pleasure from excitement." },
            { num: "02", title: "Check the survey", desc: "A three-stage stratified PPS sample covered 16 districts. Across 795 valid responses, Cronbach’s alpha ranged from 0.88 to 0.92 and KMO was 0.95." },
            { num: "03", title: "Find three groups", desc: "I combined categorical and numerical data with K-Prototypes (CH = 188.85), then used multivariate regression to compare purchase drivers." },
            { num: "04", title: "Test product changes", desc: "JAR penalty analysis showed how deviations from the preferred taste affected satisfaction. The company adopted the team’s recommendations." }
          ],
          specTitle: "Survey and analysis parameters",
          impact: "Data analysis lead · 795 surveys · National First Prize",
          spec: [
            ["Survey", "795 valid responses across 16 Shanghai districts, using three-stage stratified PPS sampling."],
            ["Scale quality", "Cronbach’s α of 0.88–0.92 and a KMO value of 0.95."],
            ["Segmentation", "Three K-Prototypes clusters with a Calinski–Harabasz score of 188.85."],
            ["Adoption", "The company confirmed in writing that it adopted the team’s recommendations."]
          ]
        },
        {
          id: "mcm",
          category: "modeling",
          wide: false,
          visual: "mcm",
          plateImg: "assets/figures/mcm_mc.jpg",
          plateCaption: "Empirical Simulation · 300-Run Monte Carlo Completion Time & Cost Density Profiles",
          gallery: [
            { img: "assets/figures/mcm_pareto.jpg", cap: "Figure 4 · Combining space elevator capacity and rocket payloads" },
            { img: "assets/figures/mcm_mc.jpg", cap: "Figure 5 · Simulated distributions of time and cost" },
            { img: "assets/figures/mcm_sobol.jpg", cap: "Figure 6 · Which inputs matter most? Sobol sensitivity analysis" },
            { img: "assets/figures/mcm_surface.jpg", cap: "Figure 7 · How water recycling affects storage costs" }
          ],
          index: "02　Mathematical Contest in Modeling · Honorable Mention",
          date: "Jan 2026 — Feb 2026",
          title: "Shipping 100 million tonnes to the Moon",
          essay: "How should a settlement of 100,000 people split its cargo between space elevators and rockets? I helped build the model and wrote simulation code. We compared three strategies under capacity limits and ran 300 disruption scenarios. Under our assumptions, the selected plan assigned 92% to elevators and 8% to rockets.",
          colophon: "Discrete MILP · Monte Carlo · Sobol · CVaR",
          role: "Core team member · Modelling and simulation",
          archTitle: "Balancing cost, time and disruption",
          stages: [
            { num: "01", title: "Compare three strategies", desc: "We modelled yearly capacity limits in a mixed-integer linear programme and traced cost–time trade-offs with the ε-constraint method." },
            { num: "02", title: "Allow for failures", desc: "I simulated elevator outages and launch failures in 300 Monte Carlo runs. CVaR summarised losses in the worst cases." },
            { num: "03", title: "Test the assumptions", desc: "We used Sobol sensitivity analysis to identify influential inputs and assessed water inventory and environmental impact at a 98% recycling rate." }
          ],
          specTitle: "Assumptions and results",
          impact: "Modelling and simulation · 300 runs · MCM Honorable Mention",
          spec: [
            ["Cargo", "100 million metric tons for a settlement of 100,000 people."],
            ["Model result", "Under the report’s assumptions, the space elevator carries 92% of the cargo and rockets carry 8%."],
            ["Risk analysis", "300 Monte Carlo runs, conditional value at risk (CVaR) and Sobol sensitivity analysis."],
            ["Water inventory", "The inventory model assumes that 98% of the water is recycled."]
          ]
        },
        {
          id: "sync",
          category: "systems",
          wide: false,
          visual: "sync",
          index: "03　Operating systems · File synchronisation",
          date: "Apr 2026",
          title: "Synchroniseur · Two-way directory sync",
          essay: "When two files change, should the newer copy always win? I led a Bash project that scans two directories, retrieves their last shared state and compares the files byte by byte. Identical edits pass quietly. If the copies really diverge, the tool stops and asks.",
          colophon: "Bash · Recursive scans · Version comparison · Rollback",
          role: "Project lead · System design and conflict resolution",
          archTitle: "When can the tool sync automatically?",
          stages: [
            { num: "01", title: "Scan both directories", desc: "Six shell modules handle the entry point, traversal, comparison, logging, synchronisation and user input." },
            { num: "02", title: "Recover a shared baseline", desc: "File presence, metadata, the operation log and cmp -s help distinguish a changed file from a timestamp discrepancy." },
            { num: "03", title: "Resolve the conflict", desc: "Matching files update the baseline. Divergent edits open a diff for the user. The log supports rollback." }
          ],
          specTitle: "Four sync scenarios",
          impact: "Project lead · Resolving conflicting edits in Bash",
          spec: [
            ["Identical files", "Leave both files in place and update the baseline."],
            ["File on one side", "Copy the file to the other directory."],
            ["One side changed", "Propagate the change to the unmodified copy."],
            ["Both sides changed", "Compare with cmp -s. Update the baseline if the contents match. Otherwise, show the differences and ask the user to choose."]
          ]
        },
        {
          id: "canteen",
          category: "modeling",
          wide: false,
          visual: "canteen",
          index: "04　AIoT · Campus dining",
          date: "Nov 2025 — Jan 2026",
          title: "Forecasting demand and measuring food waste",
          essay: "A scale tells us how much food came back. Which dish should the kitchen cook less of tomorrow? I led a team that combined images with weight readings to identify and measure leftovers. We built LSTM forecasts for each meal period and a dashboard for kitchen staff.",
          colophon: "AIoT · LSTM · Computer vision · Weight sensors",
          role: "Project lead · Demand forecasting and decision support",
          archTitle: "From the tray return to the kitchen",
          stages: [
            { num: "01", title: "Forecast meals", desc: "Dining history, weather, holidays and the academic calendar inform the LSTM forecast. A 30% cut in surplus procurement is a design goal." },
            { num: "02", title: "Measure leftovers", desc: "The design pairs a tray-only view with a weight reading. Targets are 500 trays per hour and recognition accuracy above 95%." },
            { num: "03", title: "Report to the kitchen", desc: "The dashboard compares demand forecasts with waste readings. We designed waste-reduction credits, allergen notices and measures to minimise image data." }
          ],
          specTitle: "Design targets for a future pilot",
          impact: "Project lead · Measuring food waste with images and scales",
          spec: [
            ["Processing", "Over 95% recognition accuracy at 500 trays per hour."],
            ["Purchasing", "Reduce excess purchases by 30% and ingredient costs by 15%."],
            ["Carbon footprint", "Aim for a 12% reduction."],
            ["Image capture", "Limit the field of view to the tray."]
          ]
        },
        {
          id: "voice",
          category: "systems",
          wide: false,
          visual: "voice",
          index: "05　Digital signal processing · MATLAB",
          date: "May 2025",
          title: "Three seconds of sound · IIR filtering and resampling",
          essay: "A familiar voice can give itself away with a single hello. How much can we change before we lose it? I co-developed a MATLAB pipeline for speech filtering and resampling. In the report I used FFT spectra to explain the trade-offs between filter selectivity, clarity, pitch and duration.",
          colophon: "MATLAB · Butterworth IIR · Bilinear Map · FFT",
          role: "Project lead · MATLAB implementation and technical report",
          archTitle: "Three ways to examine a voice",
          stages: [
            { num: "01", title: "Record a baseline", desc: "We sampled 16-bit mono audio at 8 kHz and compared normalised waveforms with FFT magnitude and phase spectra." },
            { num: "02", title: "Filter the signal", desc: "We used a bilinear transform to design a Butterworth IIR filter with passband and stopband edges at 1,200 and 2,000 Hz." },
            { num: "03", title: "Change the pitch", desc: "Resampling by a factor of 0.8 changed pitch and duration together. The interactive scene uses a synthetic tone to demonstrate the low-pass filter." }
          ],
          specTitle: "Filter settings",
          impact: "Project lead · Comparing audio before and after filtering in MATLAB",
          spec: [
            ["Recording", "8 kHz, 16-bit mono, normalised to [−1, 1]."],
            ["Passband", "Edge at 1,200 Hz with at most 0.5 dB of attenuation."],
            ["Stopband", "Edge at 2,000 Hz with at least 60 dB of attenuation."],
            ["Processing", "Apply a bilinear transform to design the low-pass filter, then filter and resample by a factor of 0.8."]
          ]
        }
      ]
    },
    experience: {
      numeral: "Chapter IV.",
      title: "From class to fieldwork",
      lead: "In the lab I can replay a signal. Testing a vehicle app, I first had to find the command that never arrived.",
      workTitle: "Experience",
      eduTitle: "Education",
      work: [
        {
          place: "Dalian Logic Information Technology Co., Ltd.",
          time: "Jul 2025 — Sep 2025",
          role: "Recommendation Algorithm Intern",
          notes: [
            "I compared cascaded and generative approaches to predicting the next item in an e-commerce session.",
            "I built Python and PyTorch pipelines to batch, pad and mask variable-length sequences.",
            "With OneRec I tested session generation, preference alignment and decoding efficiency. Offline Recall@20 improved by 12%, with statistically significant improvements in online metrics."
          ]
        },
        {
          place: "Shangyan Zhilian Intelligent Mobility Technology (Shanghai) Co., Ltd.",
          time: "Jul 2026",
          role: "AI Agent Development and Software Testing Intern",
          notes: [
            "I configured automated tests for a vehicle-control app and wrote reusable scripts. I used AI agents to explore screens, generate test cases and recover element locators after interface changes.",
            "I reproduced disconnections and stale status displays, then traced commands across phone and vehicle logs to diagnose where the two diverged."
          ]
        }
      ],
      edu: [
        {
          place: "Shanghai University · Sino-European School of Technology",
          time: "Sep 2023 — Jun 2027 (expected)",
          role: "B.Eng. candidate in Information Engineering",
          notes: [
            "GPA 3.67/4.00, mean 89.53/100. Ranked 4th of 149 in the graduate recommendation assessment. Earned 4.0 in 49 of 87 graded courses. Admitted to Sun Yat-sen University by recommendation.",
            "Youth League branch secretary for a class of 39, September 2023 to June 2024. Performed at the 2025 Shanghai Student Choral Festival with the university choir.",
            "I volunteered for international student orientation and the Shanghai New Year Marathon, for a total of 33.1 hours."
          ]
        }
      ]
    },
    honors: {
      numeral: "Chapter V.",
      title: "Behind the certificates",
      lead: "The certificates give a rank. Behind them are 795 questionnaires, 300 simulations and the people who stayed to revise the reports.",
      list: [
        { year: "2026", scope: "NATIONAL", name: "National Encouragement Scholarship", grantor: "Ministry of Education (Top 3%)" },
        { year: "2026.05", scope: "NATIONAL 1ST", name: "16th 'Chia Tai Cup' National Market Survey & Analysis Competition — First Prize", grantor: "Top 15 Nationwide" },
        { year: "2026", scope: "FELLOWSHIP", name: "BYD Scholarship", grantor: "BYD Charity Foundation (top 0.4%)" },
        { year: "2026", scope: "INTERNATIONAL", name: "Mathematical Contest in Modeling (MCM) — Honorable Mention", grantor: "COMAP" },
        { year: "2025–2026", scope: "UNIVERSITY", name: "Outstanding Student of Shanghai University", grantor: "Shanghai University (top 3%)" },
        { year: "2023–2024", scope: "FIRST-CLASS", name: "'Pin Xue Jian You' First-Class Academic Scholarship", grantor: "Shanghai University (Top 5%)" },
        { year: "2024–2026", scope: "CONSECUTIVE", name: "Academic Excellence Scholarship (2nd Prize ×2) & Self-Improvement Scholarship (×2)", grantor: "Shanghai University" },
        { year: "2025", scope: "INNOVATION", name: "CICSIC Campus Bronze Award · 'Sustainable Code Go' Creative Contest 2nd Prize", grantor: "Shanghai University" },
        { year: "2024–2026", scope: "SPECIAL MERIT", name: "Innovation, Arts & Sports, Public Service awards and Outstanding Trainee (2024)", grantor: "Shanghai University" }
      ],
      certsHeading: "View certificates",
      certificates: [
        { img: "assets/figures/cert_chia.jpg", title: "16th 'Chia Tai Cup' National First Prize (Top 15 Nationwide)" },
        { img: "assets/figures/cert_mcm.jpg", title: "2026 MCM Honorable Mention Certificate (COMAP)" },
        { img: "assets/figures/cert_eco.jpg", title: "2025 'Sustainable Code Go' Creative Contest — 2nd Prize" }
      ]
    },
    contact: {
      numeral: "Chapter VI.",
      title: "A letter from here",
      essay: "If you’re working on recommendations, time series or signal processing, tell me where you got stuck. A waveform, a plot or one unfinished thought is plenty.",
      btnMail: "Write · hengyan@shu.edu.cn",
      btnPrint: "Print CV",
      chEmailLbl: "Electronic Mail (Click to Copy)",
      chGithubLbl: "Code Repository",
      chPaperLbl: "Published Article DOI",
      copiedToast: "Email address copied",
      bibCopiedToast: "BibTeX copied",
      colophonLeft: "© MMXXVI Hengyan Liu (刘恒言) · Snow & Sakura Sumi-Ink Scroll",
      colophonRight: "Public-Domain Ink Plates: Fan Kuan · Ma Yuan · Huizong · Hiroshige (Wikimedia / MET CC0)"
    }
  }
};

// Each point is a position on the original panorama, followed by its bilingual subtitle.
window.PORTFOLIO_DATA.films = {
  chia: {
    title:["雨停以前","Before the Rain Stops"],
    sub:["上海十六区 · 795 份问卷","Shanghai · 795 questionnaires"],
    opening:["一把伞下，两个人，一包小酥肉。问卷上写着「购买人数」，我忽然不知道该填几。","Two people under one umbrella share a bag of fried pork. How many buyers should the questionnaire count?"],
    points:[
      [27,46,"伞下","Umbrella","买的人，吃的人，和陪着吃的人。轮到我们说「消费者」的时候，他们常常合成了一个人。","The one who pays, the one who eats, the one who keeps them company. We give them a single name, the consumer."],
      [49,52,"油锅","Wok","锅里哗的一声。评论区里，这声音有时被写成了两个字，解压。我们把这个词放回它前后的句子里去读。","Oil crackles. Reviewers sometimes call that sound a relief. We went back to read the sentences around that word."],
      [73,47,"问卷","Survey","上海十六个区，795 份有效问卷。把购买的场合也问进去，同一种口味，才渐渐显出不同的来由。","Across 16 districts we collected 795 valid responses. Asking when people bought the snack made a single preference look less uniform."]
    ]
  },
  mcm: {
    title:["月球上的等候","Waiting on the Moon"],
    sub:["美赛 B 题 · 一亿吨物资","MCM B · 100 million tonnes"],
    opening:["在电影里，从地球到月球，剪掉中间的一段，便到了。我们的题目恰好落在被剪掉的那一段里。","A single cut takes us from Earth to the Moon. The assignment begins in the time that the cut leaves out."],
    points:[
      [17,29,"电梯","Lift","电梯有运力的上限。把更多货物交给它的时候，也就把越来越多的年月，写进了这张货单。","An elevator can lift only so much each year. Giving it more cargo writes more years into the manifest."],
      [51,65,"宇航员","Crew","方案里有一个小数，212.8 年。把它念成两百一十二年零十个月，眼前这个等货的人，便突然有了子孙。","The estimate reads 212.8 years. Say it aloud and suddenly the person waiting for the shipment has descendants."],
      [83,31,"火箭","Rocket","银幕上那团火，最容易使人相信出发。我们把故障写进模型，模拟了三百次，再去看那些迟迟未到的货。","The flame makes departure look inevitable. We ran 300 simulations with disruptions and looked at the deliveries that arrived late."]
    ]
  },
  sync: {
    title:["昨夜的两个版本","Two Versions of Last Night"],
    sub:["UNIX · 文件同步","UNIX · File synchronisation"],
    opening:["一份稿子在两台电脑上过了夜。今天早晨，「最后一稿」有了两份。","A manuscript spent the night on two computers. By morning there were two final drafts."],
    points:[
      [23,43,"左屏","Left","左边这份删掉了末句。一个句号，给故事留下了一个颇为干脆的结局。","In the left copy the last line has gone. A full stop gives the story a decisive ending."],
      [49,69,"日志","Log","日志里还留着它们上次相同的时刻。回到那一刻，才看得出，原来两个人都改过。","The log remembers when the copies last agreed. Only by going back can we tell that both writers made changes."],
      [79,44,"右屏","Right","右边这份晚了两分钟，它把末句改成了问句。倘若我们让时间戳作主，那个句号就再也找不回来了。","Two minutes later the other writer made it a question. If the clock decides, we lose the full stop."]
    ]
  },
  canteen: {
    title:["午饭以后","After Lunch"],
    sub:["智慧食堂 · 终端设计","A campus canteen · AIoT"],
    opening:["人走了。摄影机再多停留一分钟，食堂便从吃饭的地方，变成了一个可以称量的现场。","Everyone leaves. If the camera stays another minute, the dining hall becomes a place where everything can be weighed."],
    points:[
      [15,41,"灶台","Kitchen","明天该煮几锅饭？雨天、假期、课程表，原来都在参与今天的午饭。我们试着按时段预测备餐量。","How many pots tomorrow? Rain, holidays and class schedules all have a seat at lunch. We forecast demand by time slot."],
      [52,70,"餐盘","Tray","一碗饭剩下一半。镜头可以辨认米饭，却无从知道，刚才坐在这里的人，是吃饱了，还是赶着去上课。","A camera can identify the rice. It cannot tell whether the student was full or running late for class."],
      [87,49,"回收台","Scale","于是我们把镜头对准餐盘。称重、辨认品类，到这里便可以停下了。这份设计不需要知道你是谁。","We pointed the camera at the tray. Weight and food type were enough for the design. A name would add nothing."]
    ]
  },
  voice: {
    title:["听筒那一端","At the Other End"],
    sub:["MATLAB · 语音滤波与变声","MATLAB · Voice filtering"],
    opening:["电话里只传来一声「喂」。名字还没报出来，我们已经认出了那个人。","A voice says hello. Before we hear a name, we already know who it is."],
    points:[
      [22,44,"话筒","Mic","声音进了话筒。我们以 8 kHz 采样，一秒钟，便有了八千个可以逐一改写的数。","We sampled the sound at 8 kHz. A second became eight thousand numbers, each open to change."],
      [49,43,"磁带","Tape","把这句话放慢一点，音调低了下去。字还是那几个字，开口的人却好像换了一个。","Slow the phrase down and the pitch falls. Every word survives. The speaker seems to have changed."],
      [74,55,"波形","Wave","再一点点滤去高频。到哪一刻，你还听得懂那句话，却已经听不出是谁在说？","Take the upper frequencies away, little by little. When can you still understand the words but no longer recognise the speaker?"]
    ]
  }
};
