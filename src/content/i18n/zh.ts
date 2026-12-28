// Chinese dictionary. `satisfies Dict` makes a missing or extra key a type error, so the two languages cannot
// drift apart. The wording was rewritten for native readers rather than translated line by line. Italian markings
// and company, tool and piece names stay as they are.
import type { Dict } from './index';

export const zh = {
  site: {
    name: 'Andy Yang',
    title: 'Andy Yang — Opus',
    description: '滑铁卢大学计算机科学专业在读。后端、分布式系统、全栈、AI Agent 与机器学习。',
    home: 'Andy Yang — 回到顶部',
    skip: '跳到正文',
  },
  nav: {
    label: '乐章',
    staff: '章节',
  },
  movements: {
    overture: '序曲',
    experience: '经历',
    works: '作品',
    notes: '札记',
    coda: '尾声',
  },
  movementsShort: {
    experience: '经历',
    works: '作品',
    notes: '札记',
    coda: '尾声',
  },
  headings: {
    experience: '经历',
    works: '作品',
    notes: '曲目解说',
  },
  marks: {
    overture: '',
    experience: 'Allegro, sempre crescendo',
    works: '练习曲与项目',
    notes: 'Cantabile',
    coda: 'Fine',
  },
  switch: {
    glyph: 'A',
    label: 'Switch to English',
    title: 'English',
  },
  sound: {
    off: '声音已关',
    turnOn: '· 点击开启',
    on: '声音已开',
    cta: '打开声音',
    offHint: '声音还没开，开关在右上角。',
    title: '静音中，仿佛在海底弹琴',
  },
  meter: {
    mono: '黑白',
    full: '全彩',
    pct: '已上色 {n}%',
    wash: '背景色',
  },
  dates: {
    range: '{from} — {to}',
    rangeSameYear: '{from} — {toMonth}',
    since: '{from}至今',
    sinceMonth: '{month}起',
    yearNow: '{year}年至今',
  },
  places: {
    mississauga: '安大略省密西沙加',
    beijing: '北京',
    toronto: '多伦多',
    sanMateo: '加州圣马特奥',
  },
  roll: {
    playThrough: '从头播放',
    stop: '停止',
    now: '今天 · {date}',
    internship: '实习',
    nowPlaying: '正在演奏',
    of: '第 {n} 段，共 {total} 段',
    roles: '经历',
    prev: '上一段经历',
    next: '下一段经历',
    before: '上一段',
    after: '下一段',
    jumpBack: '回到 {org} 的经历',
    timeline: '工作经历时间线。可横向滚动、拖动，或用左右方向键切换。',
  },
  experience: {
    roles: {
      chase: {
        role: '全栈工程师',
        bullets: [
          {
            lead: '从零搭建搜索平台',
            text: '设计并实现全栈内部搜索应用，涵盖数据库架构、后端服务与前端界面，让员工能够高效搜索和筛选数千种汽车配件及商品。',
          },
          {
            lead: '提升搜索相关性',
            text: '基于动态 SQL、短语匹配与全文检索，实现自定义相关性排序，让商品查找更灵活。',
          },
          {
            lead: '优化数据接入',
            text: '通过 WebSocket 流式上传大批量数据，降低 HTTP 请求开销，并在导入全程实时反馈进度。',
          },
          {
            lead: '开发面向客户的应用',
            text: '独立开发面向客户的应用，接入 Microsoft SSO 登录认证。',
          },
        ],
        topics: ['全栈开发', '后端开发', '全文检索'],
        stat: '数千',
        statNote: '种可检索的配件与商品',
      },
      sgcc: {
        role: '软件工程师 · 大数据中心',
        bullets: [
          {
            lead: '整合多种信息来源',
            text: '用 Python 端到端搭建 RAG 问答机器人，既用 Scrapy 定时索引内部网站，也并发查询搜索引擎并实时抓取网页。统一检索长期保存的内部索引与随用户提问临时生成的索引。',
          },
          {
            lead: '精确检索，不丢上下文',
            text: '发现整页匹配偏向篇幅较长、相关性较低的文档，而只检索小切块又会丢失重要的上下文。设计分层切块与 Small-to-Big 检索：用小切块精确匹配，生成回答时再取其父级切块补足上下文。',
          },
          {
            lead: '权衡检索质量与延迟',
            text: '用 Elasticsearch、Milvus 与 RRF（倒数排名融合）实现 BM25 与向量混合检索。混合检索略有提升，但为实时网页内容生成 Embedding 带来明显延迟，最终保留更适合实时检索的 BM25。',
          },
          {
            lead: '提升搜索覆盖面与相关性',
            text: '结合多轮对话改写并拆解 Query，提升复杂问题的检索覆盖面。引入模糊去重，避免多处转载的近似网页内容占用模型有限的上下文。',
          },
        ],
        topics: ['信息检索', 'RAG', '混合检索', '并发处理'],
        stat: 'RAG',
        statNote: '在检索精度、上下文与延迟之间权衡',
      },
      tencent: {
        role: '后端工程师 · 微信搜索',
        bullets: [
          {
            lead: '定位分布式延迟瓶颈',
            text: '跨机器关联主调与被调两侧的 Span 记录，还原分布式 RPC 调用链。用 C++ 设计递归关键路径算法，根据 RPC 时间区间的重叠情况推断串行依赖，区分真正决定延迟的调用与不影响完成时间的并行任务。',
          },
          {
            lead: '在资源受限下扩展',
            text: '发现逐节点聚合调用链需要将整个数据集留在内存中，超出容器限制。重新设计流水线，改为增量处理并维护累积聚合状态，支撑每日数百万条 RPC 调用链的聚合。序列化由 JSON 迁移至 Protobuf，减小数据体积。',
          },
          {
            lead: '还原复杂的执行模式',
            text: '各请求执行路径不同，直接对调用链取平均会得出误导性的调用顺序。改用按频次加权的图重建服务依赖，不再对执行位置取平均，并通过移除环中权重较低的边解决顺序冲突。',
          },
          {
            lead: '让性能数据可用于决策',
            text: '设计可视化与动态关键路径筛选，区分普遍存在的瓶颈与仅见于低频执行场景的瓶颈。依据真实调用链数据反复改进聚合模型，既如实反映执行行为，又让性能分析清晰易读。',
          },
        ],
        topics: ['分布式系统', '链路追踪', '流式计算', '图算法', '性能工程'],
        stat: '数百万',
        statNote: '条 RPC 调用链，每日处理',
      },
      bitgo: {
        role: '软件工程师 · Web Experience',
        bullets: [
          {
            lead: '打通设计与工程',
            text: '基于 Figma Code Connect、MCP 与自定义 Agent Skills，搭建 Agent 驱动的设计稿转代码流程。不只依据视觉稿生成组件，而是让 Agent 参照现有实现、Design Token 与仓库规范，使设计师能够独立交付可上线的组件。',
          },
          {
            lead: '让自动化重构更安全',
            text: '注意到改动复用组件可能在大量调用处引发意外回归，于是开发基于 AST 的影响分析工具，找出受影响的调用处，让 Agent 在改动前先补齐视觉回归测试，从而区分有意更新与意外回归。',
          },
          {
            lead: '保持设计与代码一致',
            text: '在 Figma 设计稿与 React 组件之间建立结构化映射，将现有实现与设计稿对齐，并把视觉回归测试从约 50 项扩充到 500+ 项。参与将共用 UI 组件抽取为可复用的内部包。',
          },
          {
            lead: '让 CI 更快、更可靠',
            text: '用 Docker 容器化生成视觉回归基线，确保开发与 CI 环境渲染一致，从而得以迁移到自建 Linux Runner，CI 任务耗时降低 75% 以上。',
          },
        ],
        topics: ['AST 分析', 'CI/CD'],
        stat: '75%+',
        statNote: 'CI 任务耗时降幅，视觉测试由约 50 项增至 500+ 项',
      },
      rundoo: {
        role: '软件工程师 · AI 团队',
        bullets: [
          {
            lead: '保证事务正确性',
            text: '用 Go 与 PostgreSQL 从零设计并搭建硬件订购与履约系统，解决硬件反复丢失的问题。以唯一采购键和原子批量写入避免重试时重复下单，并用可串行化事务与行锁防止并发超额分配。',
          },
          {
            lead: '管理并发状态',
            text: '实现支持多人并发修改的共享购物车。没有强求结算与实时购物车严格同步，而是以客户实际确认过的内容生成快照进行结算；支付 Webhook 可安全重放，确保订单创建与购物车清理结果一致。',
          },
          {
            lead: '建设可靠的搜索基础设施',
            text: '扩展内部 MCP Server，为多个服务搭建具备容错能力的数据接入与同步流水线。用 PostgreSQL 咨询锁与原子换表解决并发重建索引导致的搜索中断，重建期间 237 万条已索引片段始终可搜。',
          },
          {
            lead: '为 Agent 设计代码库',
            text: '主导开发 Agent 优先的工程 Harness，支撑五人团队在两周内交付 10+ 项功能。重新审视为人类可读性而定的规范是否同样适合编程 Agent，优先守住架构不变量，而非死板的实现规则。以自动化校验保障这些不变量，并渐进式披露上下文，把底层决策留给 Agent。',
          },
          {
            lead: '平衡确定性与自主性',
            text: '以确定性编排加自主实现的混合方案，取代不可靠的长周期纯 Prompt 驱动流程。强制专项评审成本高且过于僵化；改由 Agent 按需选择独立评审，并配合 Prompt Cache 优化后，基准测试成本降低 83%，耗时降低 51%。',
          },
          {
            lead: '构建与评测不绑定模型的 Agent',
            text: '只把模型厂商当作推理接口，记忆管理、联网检索与上下文压缩均由应用自行实现。最初尝试用低成本的非自回归决策模型取代 LLM 评审，但其推理能力有限，于是改用混合方案，并以人工评判校准。划清评测边界，将 Agent 自身能力与下游执行失败分开；并搭建多 Agent 根因分析，区分 Agent 失误、工具缺陷与评判失准。',
          },
        ],
        topics: ['并发控制', '后端架构', '数据基础设施', 'AI Agent', '多 Agent 系统', 'LLM 评测', 'Prompt Caching'],
        stat: '10+',
        statNote: '项功能，五人团队两周内交付',
      },
    },
  },
  works: {
    view: '在 GitHub 查看 ↗',
    no: 'No. {n}',
    items: {
      minillm: {
        title: 'Mini-LLM',
        desc: '从零实现的大模型推理引擎：通过连续批处理（continuous batching）、逐步调度和分页 KV cache 同时处理多个并发请求。基于 PyTorch 张量构建，Transformer（注意力、RoPE、RMSNorm）、权重加载、prefill/decode 和采样全部手写。从 Qwen3 起步，后续会支持更多模型。',
        topics: ['大模型推理', '模型服务'],
      },
      compass: {
        title: 'Compass',
        desc: '面向编程 Agent 的代码智能引擎：通过 MCP 为 Agent 提供一张经过类型解析的 Go 代码库地图，并通过增量重建索引保持最新。搜索融合 BM25 与向量嵌入，再在调用与接口关系图上用个性化 PageRank 排序，这些结构是文本搜索看不到的；在 SWE-bench 的 Go 任务上评估。',
        topics: ['代码智能', 'Agent 工具'],
      },
      asl: {
        title: '实时 ASL 手语翻译',
        desc: '实时、连续的美国手语（ASL）翻译系统：用 MediaPipe 提取骨骼关键点，输入多层 PyTorch LSTM 做快速离线推理，再由本地 T5 模型把手语词序（gloss）转写成通顺的英文。',
        topics: [],
      },
      opus: {
        title: 'Opus（个人网站）',
        desc: '就是你正在看的这个网站：一份写成乐谱的作品集，起初只有墨色，一碰就会发声，越弹颜色越多。Opus 指作曲家作品目录里带编号的作品，这里每发布一个版本，也会得到一个编号。网站由编程 Agent 写成，约束它们的是仓库里一套很轻的 Harness：一页指南、九条规则，外加一条检查这些规则的命令。',
        topics: ['Agent Harness'],
      },
      rolefill: {
        title: 'Rolefill',
        desc: '本地优先的 Chrome 插件，根据表单语义（标签、无障碍元数据、autocomplete 属性）自动填写网申，提交前每个字段都能逐一确认。定位是网申助手，不是海投机器人。',
        topics: ['Chrome 插件'],
      },
      signl: {
        title: 'SiGnL',
        desc: '在 Hack the North 2022 上做的静态 ASL 字母翻译，用微调过的 YOLO 检测器实时识别手势，并集成了文字转语音（TTS）。',
        topics: [],
      },
      snakeai: {
        title: 'snakeAI',
        desc: '训练 AI 玩贪吃蛇。智能体可以在训练和游戏两种模式之间切换。当初做它，主要是想借机把 PyTorch 好好学一遍。',
        topics: [],
      },
    },
  },
  notes: {
    bioOpen: '你好',
    bio: [
      '，欢迎来到我在互联网上的小角落！我是 Andy，滑铁卢大学计算机科学专业大四学生。六个实习学期里，我做过大规模分布式系统和搜索基础设施，也做过全栈应用和自主 AI Agent。',
      '我最喜欢琢磨复杂系统背后的工程：各个部分怎么配合，抽象在哪里会失灵，又要做哪些取舍，才能让整个系统又稳又快。最近我的兴趣转到了传统软件工程与 AI 的交叉地带：一边搭 Agent 系统，一边弄懂底层的模型是怎么工作的。给我一个没碰过的领域，再给我一个有意思的东西去做，我就很开心了。',
      '离开键盘（我是说电脑键盘）的时候，我多半就坐到另一副键盘前了：我弹钢琴，偶尔也拉拉小提琴、弹弹吉他，这个网站会做成一份乐谱，就是这么来的。其余时间嘛，听歌、打游戏、打羽毛球，还有深夜散步 :D',
    ],
    bioLast:
      '随便逛逛，顺手弹点什么吧。这个网站和我一样，永远在施工中，下次来可能又是另一种声音。如果有什么让你感兴趣，或者只是想随便聊聊，都非常欢迎来找我！',
    bioLink: '联系方式见页面底部',
    bioEnd: '。',
    studies: '教育经历',
    school: '滑铁卢大学',
    schoolSeal: '滑铁卢大学校徽',
    degree: '计算机科学学士 ·',
    coop: 'Co-op 带薪实习',
    expected: '· 预计毕业',
    ensemble: '合奏阵容',
    languages: '编程语言',
    languagesList: 'Go、Python、C++、TypeScript、JavaScript、SQL',
    libraries: '库与框架',
    librariesList: 'PyTorch、React、Redux、Express、Node.js、Scrapy、OpenCV、MediaPipe',
    databases: '数据库与搜索',
    databasesList: 'Elasticsearch、Milvus、ClickHouse、MongoDB、Microsoft SQL Server、MySQL',
    tools: '工具与基础设施',
    toolsList: 'Docker、Linux、Git、MCP、Playwright、Vitest、Figma、CI/CD',
    systems: '软件与系统',
    systemsList: '后端开发、分布式系统、全栈开发、系统设计、基础架构、并发编程、RPC、性能优化、可观测性',
    ai: 'AI 与机器学习',
    aiList:
      'AI Agent、多 Agent 系统、Agent 编排、AI Infra、LLM 评测、上下文工程、Prompt Caching、机器学习、RAG、信息检索',
  },
  coda: {
    lines: ['来，一起', '合奏', '一曲吧'],
    links: {
      github: 'GitHub',
      linkedin: 'LinkedIn',
      resume: '简历',
    },
    closing: ['春天就要来了。', '一起去旅行吧！', '传达到了吗？'],
  },
  bar: {
    underHands: '指尖之下',
    nowPlaying: '正在演奏',
    nowUnder: '现在指尖下的是：{piece}',
    closeLid: '合上琴盖',
    openLid: '打开琴盖',
    programme: '曲目单：本页演奏的曲子',
    choose: '选择曲目',
    play: '播放',
    again: '再来一遍！',
    keyboard: '钢琴键盘',
    region: '键盘与曲目单',
    playPiece: '播放{piece}',
    pausePiece: '暂停{piece}',
    hiddenTune: 'K. 265，你一定听过。✿',
  },
  footer: {
    fine: 'Fine',
    copyright: '© 2026 Andy Yang',
    opus: 'Op.',
  },
  notFound: {
    title: '页面不存在',
    body: '乐谱里没有这一页。',
    home: '从头开始',
  },
} as const satisfies Dict;
