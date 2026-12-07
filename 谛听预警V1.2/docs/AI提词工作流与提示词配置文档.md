# 话题汇总「AI 提词智能体」后台工作流与提示词配置规范

> **适用范围**：B 端舆情研判系统 ·「新建话题汇总」三栏联动工作台（左：规则与 AI 提词配置 / 中：信息预览试跑 / 右：关联话题与提交建档）  
> **设计定位**：确定性工作流（Deterministic Workflow）+ 强 Schema 约束单轮推理节点（Structured LLM）+ 人工二次确认入表机制

---

## 一、 核心设计原则与业务闭环

1. **点击前零剧透（客观格式识别）**
   - 用户粘贴输入时，前端仅识别肉眼可见的客观格式：单条链接、多链接混排（$\ge 2$ 条 URL）、长篇文章正文（$\ge 120$ 字）、短文本提醒（$< 15$ 字）。
   - **严禁在点击按钮前剧透平台支持度或删稿状态**（如微信暂不支持、快手原文已删除等，必须等点击「采集原文并 AI 提词」发起探测后再反馈）。
2. **五类核心异常统一硬阻断（宁缺毋滥，零幻觉）**
   - 只要点击后命中任一异常：**① 暂不支持此平台（含微信模拟）**、**② 原文已删除/失效（含快手模拟与 404/软删）**、**③ 多链接混排**、**④ 正文过短或无有效信息**、**⑤ 纯视频/纯图文无有效正文**（以及登录墙/防爬/超时/非法 URL），工作流**立即中止（`skippedGeneration = true`, `data = null`）**。
   - **即使框内附带了补充文字或下方已填「话题名称」，只要存在未清除的异常链接，绝不降级生成词组**，防止“挂着失效链接却照样出词”的误导行为。
3. **草案隔离与人工二次确认（Human-in-the-Loop）**
   - 发起探测时立即置空上一轮旧草案，避免新旧结果错位；触发阻断时完整保留下方表单中已手动编辑的规则。
   - 提词成功后结果先停留在 **「AI 建议方案草案」抽屉**，必须经由分析师点击 **「+ 采纳 / 应用标题 / 应用时间」** 或 **「一键全部填入表单」** 二次确认后才写入正式配置，再手动点击 **「匹配数据」** 进入中栏试跑排噪。

---

## 二、 系统全链路流程图

### 2.1 AI 后台工作流编排图（Mermaid）

```mermaid
flowchart TD
    Start([用户输入文本/链接并点击 AI 提词]) --> ClearOld[前端立即置空上一轮旧草案并锁定加载态]
    ClearOld --> Router[Node 1: 输入清洗与 URL 抽取路由器]

    Router -->|识别到 >= 2 条公网 URL| BlockMulti[硬阻断: multi_url_ambiguous<br/>多链接混排]
    Router -->|0 条 URL| CheckShort{Node 2A: 纯文本有效性校验<br/>有效字 < 6 或纯符号数字 < 15?}
    CheckShort -->|是| BlockShort[硬阻断: short_or_empty_text<br/>输入内容过短或无有效信息]
    CheckShort -->|否| BuildContext[Node 3: 上下文组装与路由]

    Router -->|1 条公网 URL| Probe1{Node 2B-1: 协议与 SSRF 安全校验}
    Probe1 -->|内网/非法协议| BlockInvalid[硬阻断: invalid_url]
    Probe1 -->|合法公网 URL| Probe2{Node 2B-2: 封闭平台域名拦截<br/>微信 / 抖音 / 小红书 / TikTok}
    Probe2 -->|命中| BlockUnsupported[硬阻断: unsupported_platform<br/>暂不支持此平台]
    Probe2 -->|放行| Probe3{Node 2B-3: 删稿规则与模拟探测<br/>快手域名 / HTTP 404,410 / 软删关键词}
    Probe3 -->|命中| BlockDeleted[硬阻断: deleted_or_not_found<br/>原文已删除或已失效下架]
    Probe3 -->|放行| Probe4{Node 2B-4: 权限与网络状态探测<br/>401 / 403 / 429 / 7.5s 超时}
    Probe4 -->|命中| BlockAuthNet[硬阻断: login_required /<br/>anti_crawl_blocked / timeout]
    Probe4 -->|HTTP 200| Probe5[Node 2B-5: HTML 去噪与媒体结构嗅探]

    Probe5 -->|文本 < 20 字且无媒体特征| BlockEmpty[硬阻断: empty_content]
    Probe5 -->|含视频/图集强特征且正文 < 60 字| BlockMedia[硬阻断: media_only_no_text<br/>纯视频或纯图文无有效正文]
    Probe5 -->|剥离导航后正文 < 60 字| BlockShortWeb[硬阻断: short_or_empty_text<br/>抓取正文过短]
    Probe5 -->|有效正文 >= 60 字| BuildContext

    BlockMulti & BlockShort & BlockInvalid & BlockUnsupported & BlockDeleted & BlockAuthNet & BlockEmpty & BlockMedia & BlockShortWeb --> HardStop([返回 skippedGeneration: true, data: null<br/>前端展示阻断恢复卡，保留下方表单])

    BuildContext --> LLMNode[Node 4: LLM 结构化提词节点<br/>JSON Schema 强约束]
    LLMNode -->|模型正常返回| Sanitize[Node 5: 后处理校验与日期/平台标准化]
    LLMNode -->|模型超时或异常| Heuristic[领域启发式规则引擎兜底]
    Heuristic --> Sanitize
    Sanitize --> DraftUI([展开 AI 建议方案草案 + 绿色采集字数回执<br/>等待用户二次确认采纳入表])
```

### 2.2 端到端业务交互时序图（Mermaid Sequence）

```mermaid
sequenceDiagram
    actor U as 舆情分析师
    participant FE as 前端三栏工作台
    participant GW as 采编与异常探测网关
    participant AI as AI 提词推理引擎

    U->>FE: 1. 粘贴链接/文章/描述（点击前仅做格式与多链接提示）
    U->>FE: 2. 点击「采集原文并 AI 提词」
    FE->>FE: 立即清空上一轮 aiResult 草案，保留下方已填表单
    FE->>GW: POST /api/topic-ai/analyze
    GW->>GW: 执行路由校验 + 域名规则 + 网页采集与媒体嗅探

    alt 命中五类核心异常或网络鉴权受限
        GW-->>FE: skippedGeneration=true, data=null, fetchedArticle(errorCode)
        FE-->>U: 渲染内嵌阻断恢复卡（一键移除链接/保留首条/粘贴正文）
    else 采编通过或纯文本有效
        GW->>AI: 注入日期 + 原文正文 + 已有关键词 + 排除来源规范
        AI-->>GW: 输出严格 JSON（标题/起止时间/词组/排除词/推荐排除的具体来源网站或平台）
        GW-->>FE: 返回结构化草案 + 采集字数回执
        FE-->>U: 展开「AI 建议方案草案」等待二次确认
        U->>FE: 3. 单条「+ 采纳」或「一键全部填入表单」+ 二次微调词组
        U->>FE: 4. 点击「匹配数据」触发中栏实时试跑，按具体来源站点与词条排除噪音
        U->>FE: 5. 右栏「匹配话题」绑定关联专题并提交建档
    end
```

---

## 三、 AI 后台工作流节点配置详解

若在 **Dify / Coze / LangGraph** 或自研服务端编排引擎中搭建该工作流，请按以下 6 个标准节点依次配置：

### 节点 1：输入解析与分流节点（Code / Python / JS 节点）

- **输入字段**：
  - `description` (string)：AI 提词框全部内容
  - `title` (string)：当前表单已填话题名称
  - `existingKeywords` (string[])：当前表单已有检索词组
- **处理逻辑**：
  1. 使用正则 `https?:\/\/[^\s<>"'()（）【】\[\]]+` 提取全部 URL，并剥离末尾误粘连的中文标点 `[，。；、！!？?.,;:]+$`，去重得到 `detectedUrls`。
  2. 将原文本中全部 URL 替换为空格后去除空白字符，统计 `meaningfulLen`。
  3. 计算纯符号/纯数字判断：`/^[\d\s\p{P}\p{S}]+$/u.test(textWithoutUrls)`。
- **条件分支路由**：
  - **Branch 1 (`detectedUrls.length >= 2`)**：直接阻断，输出 `errorCode = "multi_url_ambiguous"`。
  - **Branch 2 (`detectedUrls.length === 0`)**：
    - 若 `description` 非空且 `(meaningfulLen < 6 || (isSymbolOrDigitsOnly && meaningfulLen < 15))`，或 `description` 为空且 `title` 去空格后 `< 4` 字：阻断，输出 `errorCode = "short_or_empty_text"`。
    - 否则标注 `detectedType = meaningfulLen >= 120 ? "article" : "brief"`，流转至 **节点 3**。
  - **Branch 3 (`detectedUrls.length === 1`)**：流转至 **节点 2**。

---

### 节点 2：原文采编与异常探测网关（Tool / HTTP Plugin 节点）

配置建议：**独立封装为服务端工具，强制 7.5 秒请求超时，禁止浏览器端直接跨域请求。**

#### 2.1 异常规则明细表

1. **安全与协议拦截 (`invalid_url`)**
   - 仅放行 `http:` / `https:` 协议；拦截 `localhost`、`127.*`、`10.*`、`192.168.*`、`169.254.*`、`172.16~31.*`、`.local` 等内网回环地址（SSRF 防护）。
2. **封闭/暂不支持平台直触规则 (`unsupported_platform`)**
   - **微信生态（模拟直触规则）**：`weixin.qq.com`、`mp.weixin.qq.com`、`channels.weixin.qq.com` $\rightarrow$ 平台标示 `微信`，提示受端内鉴权与封闭机制限制暂不支持正文采集。
   - **短视频/图文封闭端**：`douyin.com`、`iesdouyin.com`（抖音）、`xiaohongshu.com`、`xhslink.com`（小红书）、`tiktok.com`（TikTok）。
3. **原文已删除/失效探测 (`deleted_or_not_found`)**
   - **快手生态（模拟直触规则）**：`kuaishou.com`、`v.kuaishou.com`、`chenzhongtech.com` $\rightarrow$ 平台标示 `快手`，直接模拟返回「原文已删除或已失效下架」。
   - **真实站点状态**：HTTP 返回 `404` / `410`。
   - **软 404 / 删稿页特征**：页面总长度 `< 700` 字且命中正则 `/该内容已被发布者删除|此内容因违规无法查看|内容已被删除|文章已被删除|原微博已被作者删除|作者已删除该内容|帖子已被删除|抱歉，你访问的页面不存在|页面不见了|404\s*not\s*found|内容已失效|该文章已下架/i`。
4. **登录墙与防爬拦截 (`login_required` / `anti_crawl_blocked` / `timeout_or_network`)**
   - `HTTP 401` 或短页命中 `/请先登录|扫码登录|账号登录|登录后查看完整内容|立即登录体验/i` $\rightarrow$ `login_required`。
   - `HTTP 403 / 429` 或短页命中 `/环境异常，请完成验证|访问过于频繁|人机验证|安全验证|完成滑动验证/i` $\rightarrow$ `anti_crawl_blocked`。
   - 超时（`> 7500ms`）、DNS 解析失败或 `HTTP 5xx` $\rightarrow$ `timeout_or_network`。
5. **HTML 清洗与媒体结构嗅探 (`media_only_no_text` / `short_or_empty_text` / `empty_content`)**
   - 优先提取 `og:title` / `<title>`、`meta[name=description]` / `og:description`、`og:type`，并在剥离 `<script>/<style>/<noscript>/<svg>/<nav>/<footer>/<header>/<aside>` 前统计正文区内的 `<video>/<audio>/<source>`、主流播放器类名（`xgplayer`/`dplayer`/`video-js`/`bpx-player`）及 `<img>` 数量。
   - **判定阈值**：
     - 合并文本 `< 20` 字：若含音视频标签、`og:type` 含 `video/audio/image` 或图片数 $\ge 4$ $\rightarrow$ **`media_only_no_text`**；否则 $\rightarrow$ **`empty_content`**。
     - 剥离导航后的正文紧凑字数 `< 60` 字且（存在音视频标签 / `og:type` 为媒体 / 图片数 $\ge 5$ / 属于 `bilibili.com`、`b23.tv`、`v.qq.com`、`iqiyi.com`、`youku.com`、`acfun.cn` 等视频门户）$\rightarrow$ **`media_only_no_text`**。
     - 合并有效紧凑字数 `< 60` 字 $\rightarrow$ **`short_or_empty_text`**。

#### 2.2 统一异常响应契约（Hard-Stop Payload）

任何异常命中时，后端返回：

```json
{
  "ok": true,
  "skippedGeneration": true,
  "inputMeta": {
    "detectedType": "url",
    "detectedUrls": ["https://v.kuaishou.com/example"],
    "charCount": 29,
    "fetchedArticle": {
      "url": "https://v.kuaishou.com/example",
      "status": "failed",
      "title": "",
      "excerpt": "",
      "charCount": 0,
      "platformName": "快手",
      "errorCode": "deleted_or_not_found",
      "errorTitle": "原文已删除或已失效下架（快手）",
      "errorReason": "检测到目标快手链接对应作品已被发布者删除、设为私密或已下架失效",
      "recoveryHint": "本次提词已中止。请更换有效报道链接，或移除失效链接后改贴留存的文字内容重新生成。"
    }
  },
  "data": null
}
```

---

### 节点 3：上下文组装器（Context Builder）

仅当节点 1 / 节点 2 校验全部通过时执行：
- 组装 `effectiveDescription`：
  - 若为 URL 采集成功：注入 `【自动采集原文正文】\n标题 + 摘要 + 正文`（如用户在链接旁附带了补充说明则一同拼入，总上限截断至 **6,500 字** 防止溢出与高延迟）。
  - 若为纯文本/长文：直接使用清洗后的文本。
- 生成 `sourceKindLabel` 标记，帮助大模型区分“新闻报道原文提炼”、“长篇通报拆解”与“短描述扩写”。

---

### 节点 4：LLM 模型参数与结构化输出契约

- **推荐模型**：响应速度快且结构化 JSON 遵循度高的通用推理模型（如 `gemini-4-hydrogen` 或同类高性价比模型）。
- **推理参数建议**：
  - `temperature`: `0.2` ~ `0.3`（舆情检索重严谨与稳定，抑制发散幻觉）
  - `responseMimeType`: `"application/json"`
  - `responseSchema`：**必须启用严格 JSON Schema 约束**（如下）：

```json
{
  "type": "OBJECT",
  "properties": {
    "suggestedTitle": {
      "type": "STRING",
      "description": "建议的话题汇总标准名称（8-18个汉字，凝练客观无歧义）"
    },
    "suggestedStartTime": {
      "type": "STRING",
      "description": "建议监测开始时间，严格格式 YYYY-MM-DD HH:mm:ss"
    },
    "suggestedEndTime": {
      "type": "STRING",
      "description": "建议监测结束时间，严格格式 YYYY-MM-DD HH:mm:ss"
    },
    "timeRangeReason": {
      "type": "STRING",
      "description": "给出该监测起止时间周期的研判依据（15-40字）"
    },
    "analysisReasoning": {
      "type": "STRING",
      "description": "简要阐述提词策略、核心实体识别与排除逻辑（50-110字）"
    },
    "keywordGroups": {
      "type": "ARRAY",
      "items": {
        "type": "OBJECT",
        "properties": {
          "expression": {
            "type": "STRING",
            "description": "布尔同现词组，多个词间用单个空格分隔表示「且」关系"
          },
          "intent": {
            "type": "STRING",
            "description": "该词组负责捕获的舆论维度说明"
          }
        },
        "required": ["expression", "intent"]
      }
    },
    "excludeKeywords": {
      "type": "ARRAY",
      "items": {
        "type": "OBJECT",
        "properties": {
          "word": { "type": "STRING", "description": "建议排除的干扰词/歧义词" },
          "reason": { "type": "STRING", "description": "排除理由" }
        },
        "required": ["word", "reason"]
      }
    },
    "recommendedExcludePlatforms": {
      "type": "ARRAY",
      "items": {
        "type": "OBJECT",
        "properties": {
          "platform": {
            "type": "STRING",
            "description": "具体的来源网站或来源平台名称（如：抖音、快手、懂车帝、汽车之家、小红书、百度贴吧、哔哩哔哩、雪球），严禁输出 10 大泛媒体分类名"
          },
          "reason": { "type": "STRING", "description": "建议排除该具体来源网站或平台的噪音风险理由" }
        },
        "required": ["platform", "reason"]
      }
    }
  },
  "required": [
    "suggestedTitle",
    "suggestedStartTime",
    "suggestedEndTime",
    "timeRangeReason",
    "analysisReasoning",
    "keywordGroups",
    "excludeKeywords",
    "recommendedExcludePlatforms"
  ]
}
```

---

### 节点 5：后处理校验与兜底节点（Sanitizer & Fallback）

1. **具体来源平台过滤（反泛化校验）**：注意区分系统「10 大宏观媒体大类」与「排除平台（具体来源网站/平台名称）」。后处理节点需维护一份 `forbiddenCategorySet`（`["APP", "社交媒体", "短视频", "长视频", "问政平台", "互动栏目", "电视直播", "纸媒", "广播直播", "网站"]`），若模型误吐出上述大类名称则直接剔除；仅保留具体的网站或平台名称（长度 1~30 字、大小写去重，上限 3~4 个，如 `抖音`、`快手`、`懂车帝`、`小红书`、`百度贴吧`）。前端试跑过滤时按具体站点别名表（如 `B站 <-> 哔哩哔哩`、`微博 <-> 新浪微博`、`贴吧 <-> 百度贴吧`）精准匹配 `publisher` 来源字段。
2. **时间格式规范化**：利用正则校核日期时间；若模型只返回 `YYYY-MM-DD`，自动补全开始时间为 `00:00:00`、结束时间为 `23:59:59`；若时间倒置或非法则回落至默认推断窗口。
3. **关键词去重清洗**：剔除空字符串及与 `existingKeywords` 完全一致的表达式，单次保留 `4~5` 组。
4. **领域启发式兜底**：当 API Key 不可用、上游超时或 JSON 解析异常时，按关键词正则自动匹配「教育校园」「新能源智驾」「民生应急」「文旅经贸」及「通用事件」模板兜底产出具体来源平台排除建议，保证页面永远不因模型波动而挂死。

---

## 四、 预设提示词工程（Prompt 模板库 · 直接复制使用）

### 4.1 System Prompt（系统级规则提示词）

```text
你是一位资深的中文舆情研判与话题监测架构师。你的唯一职责是根据输入的事件背景描述、长篇文章正文或网页采编原文，设计可直接用于企业级舆情检索系统的「话题汇总提词方案」。

请严格遵守以下 7 条工程准则：
1. 【布尔语法规范】：system 中的单组关键词使用「单个空格」连接多个共现词（空格代表 AND 逻辑，例如 "西安 地铁 延时运营" 表示信息必须同时包含这三个词）。单组内建议 2~4 个词，避免单一宽泛大词导致全网海量误采，也避免 5 个以上生僻长词导致零命中。
2. 【词组四维分层】：`keywordGroups` 固定输出 4~5 组高质量词组，尽量立体覆盖以下维度：
   - 维度 A（核心事件与官方回应）：如 "主体 事件 通报"、"主体 部门 回应"
   - 维度 B（现场动态与媒体追踪）：如 "主体 现场 进展"、"地名 主体 原因"
   - 维度 C（公众反馈与痛点争议）：如 "主体 吐槽 维权"、"群体 诉求 体验"
   - 维度 D（整改落实与次生风险）：如 "主体 整改 落实"、"主体 安全 隐患"
   禁止输出与「用户已添加关键词」完全重复的词组。
3. 【歧义与商业噪点排除】：`excludeKeywords` 输出 2~4 个最容易引发跨界误采的高频干扰词（如商业营销词 "加盟/代理/促销"、资本盘面词 "概念股/涨停"、同名影视小说游戏词、招聘广告词等），并简要说明排除理由。不要把核心事件正常讨论词放入排除词。
4. 【具体来源网站/平台降噪建议】：系统中的「排除平台」指的是**具体的来源网站或内容平台名称**（例如：`抖音`、`快手`、`懂车帝`、`汽车之家`、`小红书`、`新浪微博`、`知乎`、`哔哩哔哩`、`百度贴吧`、`今日头条`、`雪球`、`虎扑` 等具体站点/App 名称），**严禁输出「APP、社交媒体、短视频、长视频、问政平台、互动栏目、电视直播、纸媒、广播直播、网站」这类系统宏观媒体大类名称**（十大分类仅用于中栏数据分布统计）。请结合当前事件特性，仅推荐 1~3 个商业营销搬运多、同质化切片泛滥或与当前议题主战场偏离的具体来源网站/平台，并简述排除理由；若全站均需监测可返回空数组。
5. 【时间窗口研判规则】：结合「当前系统日期」与正文时间线索推算 `suggestedStartTime`（YYYY-MM-DD HH:mm:ss）与 `suggestedEndTime`（YYYY-MM-DD HH:mm:ss）：
   - 突发事件/事故/热点争议：通常从首发日期（或当前前溯 7 天 00:00:00）起，向后延展 7 天 23:59:59 跟踪次生舆情。
   - 政策口碑/行业周期/常态民生治理：通常前溯 14~30 天建立历史基线，向后延展 7~14 天观察落地反响。
6. 【标准命名规范】：`suggestedTitle` 控制在 8~18 个汉字，客观、规范、凝练（例如 "西安地铁暑运客流拥堵与疏导监测"），不使用感叹号或网络情绪化用语。
7. 【忠于事实严禁幻觉】：所有主体名称、地名、政策名与事实线索必须严格源自输入正文或用户描述；严禁自行捏造原文未提及的具体涉事机构或人物。最终仅输出符合 JSON Schema 的合法 JSON，不要附带任何 Markdown 代码块以外的多余解释文本。
```

### 4.2 User Prompt（运行时变量拼接模板）

```text
【当前系统日期】：{{current_date}}
【输入信息形态】：{{source_kind_label}}
（说明：可选值为 "基于原文链接抓取的正文内容（来源：xxx）" / "用户粘贴的完整文章正文提炼" / "根据自然语言事件描述结构化解析"）
【用户已填写的话题名称参考】：{{topic_name_or_empty}}
【用户已配置的检索词组（请避免重复输出）】：{{existing_keywords_or_none}}
【概念边界提示】：「排除平台」请输出具体来源网站或平台名称（如 抖音、快手、懂车帝、小红书、百度贴吧 等），不要输出 APP/短视频/网站 等十大媒体大类。

【待分析原文 / 事件描述内容】：
"""
{{effective_description}}
"""

请严格按照 JSON Schema 输出结构化提词方案。
```

---

### 4.3 典型场景提示词测试基准（Few-Shot 参考样例）

为确保在 Dify / Prompt 调优平台测试稳定，以下提供 4 类高频业务的理想输出标杆：

#### 场景 A：突发城市民生/交通拥堵事件（短描述）
- **输入**：`监测近期西安地铁暑运客流拥堵、安检排队及官方疏导进展，排除招聘和房地产广告`
- **期望核心产出**：
  - `suggestedTitle`：`西安地铁暑运客流疏导舆情监测`
  - `suggestedStartTime` / `EndTime`：前溯 7 天 `00:00:00` ~ 后延 7 天 `23:59:59`
  - `keywordGroups`：
    1. `西安地铁 客流 拥堵`（捕获核心出行拥堵投诉）
    2. `西安 地铁 安检 排队`（追踪站口通行效率痛点）
    3. `西安地铁 疏导 延时运营`（监测官方运力调度与回应）
    4. `西安 暑运 地铁 吐槽`（覆盖游客及市民社交情绪）
  - `excludeKeywords`：`地铁盘楼盘`、`地铁招聘`、`地产广告`
  - `recommendedExcludePlatforms`：`小红书`（探店打卡帖偏多）、`快手`（同城配音搬运偏多）、`懂车帝`（非汽车垂类议题无关噪音）

#### 场景 B：行业口碑与安全风险（新能源汽车/智驾）
- **输入**：`跟踪某品牌新能源车高架辅助驾驶误识别急刹事件，重点看车主实测反馈与车企回应`
- **期望核心产出**：
  - `keywordGroups`：`新能源 辅助驾驶 急刹`、`智驾 误识别 隐患`、`车企 回应 OTA 升级`、`车主 维权 实测`
  - `excludeKeywords`：`二手车过户`、`概念股涨停`、`车模写真`
  - `recommendedExcludePlatforms`：`快手`（二手车引流切片偏多）、`小红书`（外观打卡种草偏多）、`百度贴吧`（水军旧帖混杂）
  - *注：汽车垂类站点如「懂车帝」「汽车之家」在本场景属核心口碑阵地应予保留；若针对纯金融/突发市政事件，则可推荐排除「懂车帝」。*

#### 场景 C：高校/校园治理长文采编（网页抓取成功）
- **输入**：（从新闻站成功采编 1,400 字高校食堂后勤整改报道）
- **期望核心产出**：
  - 自动从长文中精准抽取涉事高校全称与简称、整改部门名称、具体时间节点。
  - `excludeKeywords`：自动规避 `专升本培训`、`校园招聘会`、`青春校园剧`。
  - `recommendedExcludePlatforms`：`抖音`、`快手`、`小红书`（规避校园段子切片与选课打卡笔记稀释）。

#### 场景 D：已知标题但正文补充较少（仅靠事件简述扩词）
- **输入**：`陕西省老旧小区供水管道排查整治市民反馈监测`
- **期望核心产出**：
  - 自动向周边语义扩展：`老旧小区 供水 排查`、`二次供水 停水 抢修`、`住建 供水 整改 回应`、`小区 水质 问政 投诉`。
  - `recommendedExcludePlatforms`：`小红书`、`快手`（聚焦本地问政与主流媒体通报）。

---

## 五、 全场景异常与前端交互验收清单（QA Checklist）

在后端工作流联调与前端验收时，请逐项核对以下 10 条规则：

| 用例编号 | 测试输入 | 预期阶段 1（点击前提示） | 预期阶段 2（点击按钮后响应） | 下方表单与草案状态 |
| :--- | :--- | :--- | :--- | :--- |
| **TC-01** | 粘贴单个微信链接 `https://mp.weixin.qq.com/s/test` | 仅提示“已识别原文链接，点击后前往采集”**（不剧透不支持）** | `skippedGeneration=true`，`errorCode=unsupported_platform`，琥珀阻断卡「暂不支持此平台（微信）」 | 旧草案被置空；下方表单完整保留 |
| **TC-02** | 粘贴微信链接 + 附带描述 `西安地铁拥堵` + 表单已填标题 | 同上 | **依然严格阻断**；阻断卡额外显示 **「仅移除链接并保留文字」** 按钮 | 不出词；点该按钮后自动删掉链接保留 `西安地铁拥堵` |
| **TC-03** | 粘贴单个快手链接 `https://v.kuaishou.com/test` | 仅提示“已识别原文链接，点击后前往采集”**（不剧透已删除）** | `skippedGeneration=true`，`errorCode=deleted_or_not_found`，朱砂红阻断卡「原文已删除或已失效下架（快手）」 | 旧草案被置空；不展示无意义的“重试采集”按钮 |
| **TC-04** | 粘贴 2 条及以上链接混排 | 实时提示“检测到多链接混排（共 N 条）”，提供 **「仅保留首条链接」** | 若未清理直接点击，返回 `errorCode=multi_url_ambiguous` 阻断卡 | 阻断出词；点击「仅保留首条链接」一键清理 |
| **TC-05** | 输入极短文本 `测试` 或纯数字 `12345` | 温和提示“当前输入偏短，建议补充事件经过” | `errorCode=short_or_empty_text`，阻断出词，提供「继续补充事件描述」 | 不出幻觉词；点击按钮直接聚焦框尾继续打字 |
| **TC-06** | 输入视频站/纯图集页面链接（正文 $< 60$ 字） | 提示已识别原文链接 | `errorCode=media_only_no_text` 琥珀阻断卡「纯视频或纯图文页面，暂无可解析正文」 | 引导改贴视频标题或口播摘要 |
| **TC-07** | 输入正文极短网页链接（去导航后 $< 60$ 字） | 提示已识别原文链接 | `errorCode=short_or_empty_text` 琥珀阻断卡「采集到的原文正文过短」 | 引导直接粘贴完整正文 |
| **TC-08** | 输入正常新闻报道 URL 并采集成功 | 提示已识别原文链接 | 展开草案抽屉，顶部显示绿色回执「已从原文站点采集正文并完成提词 · 提取 X 字」 | 草案隔离展示，等待人工二次确认采纳 |
| **TC-09** | 人工采纳草案 + 表单微调 + 批量排除词/平台 | — | 点击「+ 采纳」或「一键全部填入表单」进入正式规则；支持点击已加词组原地修改 | 仅在用户点击「匹配数据」后才刷新中栏信息预览 |
| **TC-10** | 中栏预览样本反向降噪 | — | 点击文章卡片「+ 排除此词」，自动回填至左栏「排除关键字」并刷新中栏命中分布 | 实现“边看预览边排噪”闭环 |
