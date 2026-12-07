import { Article } from "../types";
import { initialArticles } from "../data";

let cachedPool: Article[] | null = null;

function deriveEngagementStats(
  art: Pick<
    Article,
    | "sourceTag"
    | "mediaType"
    | "publisher"
    | "readCount"
    | "forwardCount"
    | "likeCount"
    | "commentCount"
  >,
  idx: number,
): Pick<Article, "readCount" | "forwardCount" | "likeCount" | "commentCount"> {
  const tag = art.sourceTag || "";
  const pub = art.publisher || "";
  const isTraditional =
    art.mediaType === "newspaper" ||
    art.mediaType === "epaper" ||
    art.mediaType === "audio" ||
    tag === "纸媒" ||
    tag === "电视" ||
    tag === "广播" ||
    tag === "电视直播" ||
    tag === "广播直播";

  if (isTraditional) {
    return {
      readCount: art.readCount,
      forwardCount: art.forwardCount,
      likeCount: art.likeCount,
      commentCount: art.commentCount,
    };
  }

  const baseRead = ((idx * 4817 + 1293) % 280000) + 860;
  const baseLike = ((idx * 389 + 125) % 9500) + 45;
  const baseForward = ((idx * 73 + 19) % 1400) + 6;
  const baseComment = ((idx * 137 + 42) % 1800) + 12;

  let readCount: number | undefined;
  let forwardCount: number | undefined;
  let likeCount: number | undefined;
  let commentCount: number | undefined;

  if (tag === "社交媒体" || pub.includes("微博") || pub.includes("微信")) {
    const slot = idx % 7;
    if (slot === 1 || slot === 2) {
      readCount = baseRead;
      forwardCount = baseForward;
      likeCount = baseLike;
      commentCount = baseComment;
    } else if (slot === 3 || slot === 4) {
      forwardCount = baseForward;
      likeCount = baseLike;
      commentCount = baseComment;
    } else if (slot === 5) {
      readCount = baseRead;
      likeCount = baseLike;
    } else if (slot === 6) {
      likeCount = baseLike;
      commentCount = baseComment;
    }
  } else if (
    tag === "短视频" ||
    tag === "长视频" ||
    art.mediaType === "short_video" ||
    art.mediaType === "video"
  ) {
    const slot = idx % 6;
    if (slot === 1 || slot === 2) {
      readCount = baseRead;
      forwardCount = baseForward;
      likeCount = baseLike;
      commentCount = baseComment;
    } else if (slot === 3 || slot === 4) {
      forwardCount = baseForward;
      likeCount = baseLike;
      commentCount = baseComment;
    } else if (slot === 5) {
      readCount = baseRead;
      likeCount = baseLike;
    }
  } else {
    const slot = idx % 5;
    if (slot === 1 || slot === 2) {
      readCount = baseRead;
      commentCount = baseComment;
    } else if (slot === 3) {
      readCount = baseRead;
      likeCount = baseLike;
      commentCount = baseComment;
    } else if (slot === 4) {
      readCount = baseRead;
    }
  }

  return {
    readCount: art.readCount ?? readCount,
    forwardCount: art.forwardCount ?? forwardCount,
    likeCount: art.likeCount ?? likeCount,
    commentCount: art.commentCount ?? commentCount,
  };
}

/**
 * Deterministically generates an expanded corpus of 10,000 articles.
 * The first entries are the high-fidelity initialArticles from data.ts,
 * followed by realistically distributed items across diverse platforms,
 * publishers, regions, and timestamps.
 */
export function getExpandedArticlesPool(targetSize = 10000): Article[] {
  if (cachedPool && cachedPool.length >= targetSize) {
    return cachedPool;
  }

  const pool: Article[] = initialArticles.map((art, idx) => ({
    ...art,
    ...deriveEngagementStats(art, idx + 1),
  }));

  const platforms = [
    { sourceTag: "问政平台", publisherPrefix: "地方领导留言板 · " },
    { sourceTag: "网站", publisherPrefix: "新华网 · " },
    { sourceTag: "社交媒体", publisherPrefix: "新浪微博 · " },
    { sourceTag: "互动栏目", publisherPrefix: "知乎热议 · " },
    { sourceTag: "APP", publisherPrefix: "今日头条 · " },
    { sourceTag: "短视频", publisherPrefix: "抖音 · " },
    { sourceTag: "长视频", publisherPrefix: "哔哩哔哩 · " },
    { sourceTag: "纸媒", publisherPrefix: "陕西日报 · " },
    { sourceTag: "电视", publisherPrefix: "央视新闻 · " },
    { sourceTag: "广播", publisherPrefix: "陕西交通广播 · " },
  ];

  const authors = [
    "海峡新观察",
    "两岸青年之声",
    "西安发布",
    "陕视新闻",
    "华商网",
    "懂车帝汽车圈",
    "第一财经车研所",
    "高校科创联盟",
    "中国舆情监测中心",
    "陕西都市快报",
    "法治进行时",
    "西部网",
    "西安交警支队",
    "秦岭生态观察",
    "全国高校直通车",
    "涉台经贸观察",
    "新能源前沿动态",
    "新智驾先锋",
    "民生关注",
    "高校青年之声",
  ];

  const domainSchemesData = [
    // 1. 涉台重点监测
    {
      schemeKey: "涉台重点监测",
      titles: [
        "第十六届两岸经贸创新合作研讨会在闽闭幕达成多项倡议 #两岸青年交流#",
        "首批台湾青年体验大陆便民政务生活获广泛点赞认同 #两岸青年非遗传承#",
        "两岸青年非遗文化传承周在苏州开幕两岸学子共谱华章 #两岸交流新契机#",
        "针对境外某反华智库恶意编造散布涉台虚假信息的通报澄清 #网络涉台谣言治理#",
        "个别岛内名嘴在绿媒政论节目中歪曲惠台便民新政实施细则 #涉台舆情动态#",
        "多位台青自媒体博主在短视频平台分享居住证办理真实体验 #两岸青年交流#",
        "海峡两岸集成电路与人工智能赋能产业链对接洽谈会举行 #两岸经贸合作#",
        "网信监管部门依法处置一批在社交平台煽动两岸对立的境外账号 #涉台净网专项行动#",
      ],
      region: "台湾",
    },
    // 2. 陕西省精准舆情
    {
      schemeKey: "陕西省精准舆情",
      titles: [
        "西安市住建局推进老旧管网与水质排查保障群众饮水安全 #老旧小区供水改造#",
        "陕西全省各高校开展后勤餐饮与自习室环境专项整治 #高校宿舍自习室#",
        "秦岭北麓生态环境保护与农家乐污水直排暗访督查 #秦岭生态保护#",
        "西安交警全城联动开展冬季电动车违法行为专项整治行动 #西安全城联动#",
        "陕西省卫健委发布冬季流感防护提示与基层发热门诊统筹 #冬季呼吸道疾病防治#",
        "西咸新区优化政务服务推行‘一件事一次办’便民改革 #西咸营商环境优化#",
        "西安市市场监管局对部分外卖骑手交通安全隐患开展约谈 #校园安全隐患排查#",
        "陕南三市多举措防范冬季低温雨雪冰冻灾害确保交通畅通 #陕南防寒保供#",
        "西安绕城高速南段发生多车追尾事故交警启动应急分流预案 #西安交警联动#",
        "雁塔区某大型老旧小区管网二次供水水质排查与保障方案公布 #老旧小区供水改造#",
        "第八届丝绸之路国际博览会在西安浐灞圆满闭幕签约创新高 #丝博会盛况#",
        "陕西省气象台发布强对流天气预警：陕南局地伴有短时暴雨 #气象预警防汛#",
        "秦岭北麓生态环境保护专项督查督导组下沉一线开展核查 #秦岭生态保护#",
        "城市轨道交通延时运营服务保障广大旅客夜间出行畅通 #西安地铁延时#",
        "关于推进西安咸阳一体化政务便民互联互通重点行动的通报 #西咸一体化#",
        "多部门联合排查消除老旧小区消防安全与燃气管道风险隐患 #校园安全隐患排查#",
      ],
      region: "陕西",
    },
    // 3. 全国高校舆情监控
    {
      schemeKey: "全国高校舆情监控",
      titles: [
        "高校联合实验室在量子纠缠拓扑计算领域取得重大技术突破 #高校科研突破#",
        "多所重点高校发布秋季学期学术规范与学位论文抽检通报 #学术规范严抓#",
        "部分高校新学期食堂饭菜涨价引发热议后勤部门约谈保供 #高校后勤整改#",
        "全国高校秋季毕业生大型专场网络双选会提供数万优质岗位 #高校毕业生就业#",
        "高校校园论坛与社交平台关于宿舍自习区空调安装诉求回应 #高校宿舍自习室#",
        "重点高校科研团队在新能源电池固态电解质领域登上顶刊 #前沿科技创新#",
        "教育部直属高校开展校园安全生产与实验室危化品专项大检查 #校园安全隐患排查#",
        "多所高校启动数字校园AI助教赋能本科教学改革试点示范 #AI赋能教育改革#",
      ],
      region: "北京",
    },
    // 4. 新能源汽车品牌口碑
    {
      schemeKey: "新能源汽车品牌口碑",
      titles: [
        "最新乘联会月度榜单：中国新能源品牌在欧洲单月交付破万 #国产新能源出海#",
        "某知名品牌高端纯电轿车雨夜高架自动辅助驾驶误识别事故通报 #智驾安全实测#",
        "多家汽车评测机构对国产高压超充与智能座舱给予五星安全评级 #智能座舱评测#",
        "车主在懂车帝及车友圈发帖探讨智驾感知冗余与黑匣子数据 #新能源车主热议#",
        "全国多地高速服务区增设超级充电桩助力车主假日绿色出行 #高速充电设施保障#",
        "造车新势力某旗舰SUV通过中保研碰撞测试全优评级引发关注 #汽车安全碰撞测试#",
        "车规级芯片自主可控率稳步提升保障新能源车企交付周期 #车规级芯片突破#",
        "某电动车品牌回应用户关于冬季电池续航与热泵空调功耗反馈 #冬季电动车续航热议#",
      ],
      region: "上海",
    },
  ];

  const regions = [
    "陕西",
    "台湾",
    "北京",
    "上海",
    "广东",
    "四川",
    "江苏",
    "浙江",
    "山东",
    "河南",
  ];

  const tonals: ("positive" | "neutral" | "negative")[] = [
    "positive",
    "neutral",
    "negative",
    "neutral",
    "positive",
    "negative",
    "neutral",
  ];

  const mediaLevels = ["中央级", "省级", "地市级", "商业媒体"];
  const mediaAttributes = ["政务发布", "新闻媒体", "商业媒体"];

  let idCounter = pool.length + 1;

  while (pool.length < targetSize) {
    const i = pool.length;
    const plat = platforms[i % platforms.length];
    const author = authors[i % authors.length];
    const publisher = `${plat.publisherPrefix}${author}`;
    
    // Pick from domain schemes in rotation
    const domainObj = domainSchemesData[i % domainSchemesData.length];
    const baseTitle = domainObj.titles[(i + Math.floor(i / domainSchemesData.length)) % domainObj.titles.length];
    const region = domainObj.region || regions[i % regions.length];
    const tonal = tonals[i % tonals.length];
    const mediaLevel = mediaLevels[i % mediaLevels.length];
    const mediaAttribute = mediaAttributes[i % mediaAttributes.length];

    // Distribute timestamps:
    // Some on today (2026-09-20) distributed across hours 00:00 ~ 23:59
    // Some on past week (2026-09-14 ~ 2026-09-19)
    // Some in early September and August
    let timestamp = "";
    if (i % 3 === 0) {
      // Today: 2026-09-20
      const hour = (i * 4) % 24;
      const min = (i * 11) % 60;
      const sec = (i * 17) % 60;
      timestamp = `2026-09-20 ${String(hour).padStart(2, "0")}:${String(min).padStart(2, "0")}:${String(sec).padStart(2, "0")}`;
    } else if (i % 3 === 1) {
      // Past week: 2026-09-14 ~ 2026-09-19
      const day = 14 + (i % 6);
      const hour = (i * 5) % 24;
      const min = (i * 13) % 60;
      const sec = (i * 19) % 60;
      timestamp = `2026-09-${String(day).padStart(2, "0")} ${String(hour).padStart(2, "0")}:${String(min).padStart(2, "0")}:${String(sec).padStart(2, "0")}`;
    } else {
      // August / Early September
      const isSept = (i % 4 === 0);
      const month = isSept ? "09" : "08";
      const day = 1 + (i % (isSept ? 13 : 28));
      const hour = (i * 7) % 24;
      const min = (i * 13) % 60;
      const sec = (i * 23) % 60;
      timestamp = `2026-${month}-${String(day).padStart(2, "0")} ${String(hour).padStart(2, "0")}:${String(min).padStart(2, "0")}:${String(sec).padStart(2, "0")}`;
    }

    const isAlerted = tonal === "negative" && i % 2 === 0;

    const hasInitialSummary = i % 4 === 0 || i % 4 === 1;
    const hasInitialDisposal = i % 4 === 0 || i % 4 === 2;

    const headlineStyles = [
      baseTitle,
      `${baseTitle}：多方最新回应与进展`,
      `${author}：${baseTitle}`,
      `关注｜${baseTitle}`,
      `${region}动态：${baseTitle}`,
      `热议｜${baseTitle}引发公众关注`,
      `现场直击：${baseTitle}`,
      `深度观察：${baseTitle}背后细节梳理`,
    ];
    const title =
      headlineStyles[
        (i + Math.floor(i / domainSchemesData.length)) % headlineStyles.length
      ];

    const snippetStyles = [
      `据${author}消息，近期“${baseTitle}”在网络平台引发持续关注，${region}相关单位已对公众关切作出积极回应，后续落地情况备受瞩目。`,
      `【${plat.sourceTag}热议】围绕“${baseTitle}”，多位网友与博主结合切身经历分享看法，讨论聚焦服务效率、治理细节与长效保障机制。`,
      `${region}一线报道：关于“${baseTitle}”的最新推进情况公布后，多家媒体跟进解读具体举措与实际成效，评论区互动活跃。`,
      `在${plat.publisherPrefix.replace(" · ", "")}等平台，“${baseTitle}”相关话题热度攀升，舆论普遍关注责任主体落实进展与公开透明沟通。`,
    ];
    const snippet = snippetStyles[i % snippetStyles.length];

    const generatedArticle: Article = {
      id: `gen-art-${idCounter}`,
      tonal,
      sourceTag: plat.sourceTag,
      sourceTypeTag: `${mediaLevel} ${mediaAttribute}`,
      mediaLevel,
      mediaAttribute,
      publicationType: i % 2 === 0 ? "原创" : "转发",
      title,
      snippet,
      timestamp,
      publisher,
      authorId: `author_${(i * 1117) % 999999 + 100000}`,
      authorUid: `9876543${(i * 37) % 900000 + 100000}`,
      ipRegion: region,
      isAlerted,
      isOriginal: i % 2 === 0,
      inDatabase: i % 5 === 0,
      keyword: domainObj.schemeKey.slice(0, 4),
      ipCoordinates: "108.9398, 34.3416",
      ipAddressDesc: `${region}省相关联网终端接入点`,
      ...deriveEngagementStats(
        {
          sourceTag: plat.sourceTag,
          mediaType: undefined,
          publisher,
        },
        i,
      ),
      aiSummary: hasInitialSummary
        ? `【AI摘要】围绕“${baseTitle}”，${author}发布跟踪报道，聚焦${region}地区相关热点议题与公共服务落实进展，目前舆论反响总体可控。`
        : undefined,
      disposalSuggestion: hasInitialDisposal
        ? tonal === "negative"
          ? `1. 【快速核实溯源】：建议联合${region}相关业务主管部门在2小时内对“${baseTitle}”涉及的具体诉求与风险点进行事实核查。\n2. 【舆论引导与回应】：主动对接首发平台（${plat.sourceTag} · ${author}），适时发布权威情况通报，防止次生舆情发酵。`
          : `1. 【常态化监测】：当前关于“${baseTitle}”的讨论以客观报道与正面互动为主，建议保持常规声量跟踪。\n2. 【正面宣传转化】：可组织政务新媒体矩阵适度转发优质内容，巩固${region}相关领域良好舆论形象。`
        : undefined,
      accountProfile: {
        name: author,
        platform: plat.sourceTag,
        uid: `9876543${(i * 37) % 900000 + 100000}`,
        avatar: "📰",
        fansCount: `${((i * 17) % 800 + 50) / 10}万`,
        certInfo: `${region}重点舆情监测收录主体`,
        postCount: 1200 + (i % 5000),
        agency: `${region}有关综合治理机构`,
        riskLevel: tonal === "negative" ? "medium" : "low",
      },
    };

    pool.push(generatedArticle);
    idCounter++;
  }

  cachedPool = pool;
  return pool;
}
