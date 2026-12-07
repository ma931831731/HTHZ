import { useState, useEffect } from "react";

export interface PlatformSourceItem {
  id: string;
  name: string;
  channel: string;
  channelLabel: string;
  enabled: boolean;
  isPreset: boolean; // true = 系统内置, false = 机构添加
  updatedBy: string;
  updatedAt: string;
  createdAt?: string;
  description?: string;
}

export const PRESET_CHANNELS = [
  { id: "social", label: "社交媒体" },
  { id: "short_video", label: "短视频" },
  { id: "app", label: "APP" },
  { id: "web", label: "网站" },
  { id: "long_video", label: "长视频" },
  { id: "gov_platform", label: "问政平台" },
  { id: "interactive", label: "互动栏目" },
  { id: "print", label: "纸媒" },
  { id: "tv_live", label: "电视直播" },
  { id: "radio_live", label: "广播直播" },
];

// 关键词监测 & 定向监测通用平台分类字典（全量 10 类）
export const STANDARD_MEDIA_CHANNEL_OPTIONS = [
  { id: "app", label: "APP" },
  { id: "social", label: "社交媒体" },
  { id: "short_video", label: "短视频" },
  { id: "long_video", label: "长视频" },
  { id: "gov_platform", label: "问政平台" },
  { id: "interactive", label: "互动栏目" },
  { id: "print", label: "纸媒" },
  { id: "web", label: "网站" },
  { id: "tv_live", label: "电视直播" },
  { id: "radio_live", label: "广播直播" },
];

// 定位监测专属平台分类字典（仅保留具备定位信息的 4 类：APP、社交媒体、短视频、长视频）
export const LOCATION_CAPABLE_CHANNEL_IDS = new Set([
  "app",
  "social",
  "short_video",
  "long_video",
]);

export const LOCATION_MEDIA_CHANNEL_OPTIONS = STANDARD_MEDIA_CHANNEL_OPTIONS.filter(
  (ch) => LOCATION_CAPABLE_CHANNEL_IDS.has(ch.id)
);

// 定位监测专属常见来源字典（仅保留具备定位信息的 7 个平台：抖音、微信、视频号、快手、哔哩哔哩、今日头条、小红书）
export const LOCATION_CAPABLE_SOURCE_IDS = new Set([
  "douyin",
  "wechat",
  "channels",
  "kuaishou",
  "bilibili",
  "toutiao",
  "xiaohongshu",
  "lg-douyin",
  "lg-wechat",
  "lg-channels",
  "lg-kuaishou",
  "lg-bilibili",
  "lg-toutiao",
  "lg-xiaohongshu",
]);

export const LOCATION_CAPABLE_SOURCE_NAMES = new Set([
  "抖音",
  "微信",
  "微信公众号",
  "微信视频号",
  "视频号",
  "快手",
  "哔哩哔哩",
  "b站",
  "今日头条",
  "小红书",
]);

export const LOCATION_CAPABLE_ACCOUNT_PLATFORMS = [
  "抖音",
  "微信公众号",
  "微信视频号",
  "快手",
  "哔哩哔哩",
  "今日头条",
  "小红书",
];

export function isLocationMonitoringScheme(schemeType?: string): boolean {
  return schemeType === "定位监测" || schemeType === "location";
}

export function isLocationCapableSource(item: {
  id?: string;
  ledgerId?: string;
  name?: string;
  standardName?: string;
  label?: string;
}): boolean {
  const id = (item.id || item.ledgerId || "").trim().toLowerCase();
  const name = (item.name || item.standardName || item.label || "").trim().toLowerCase();
  if (id && LOCATION_CAPABLE_SOURCE_IDS.has(id)) return true;
  if (name && LOCATION_CAPABLE_SOURCE_NAMES.has(name)) return true;
  return false;
}

export function isLocationCapableAccountPlatform(platform: string): boolean {
  const p = (platform || "").trim().toLowerCase();
  return LOCATION_CAPABLE_SOURCE_NAMES.has(p);
}

export interface SourceLedgerEntry {
  ledgerId: string;
  standardName: string;
  domain?: string;
  channel: string;
  channelLabel: string;
  aliases?: string[];
}

export interface SourceLedgerMatchResult extends SourceLedgerEntry {
  matchType: "exact" | "close" | "similar";
  score: number;
}

function makeLedger(
  ledgerId: string,
  standardName: string,
  channel: string,
  domain?: string,
  aliases?: string[]
): SourceLedgerEntry {
  const ch = PRESET_CHANNELS.find((c) => c.id === channel) || {
    id: "web",
    label: "网站",
  };
  return {
    ledgerId,
    standardName,
    domain,
    channel: ch.id,
    channelLabel: ch.label,
    aliases,
  };
}

/**
 * 标准媒体与网站来源台账库（用于添加常见来源时的名称对齐与比对）
 */
export const SOURCE_LEDGER_CATALOG: SourceLedgerEntry[] = [
  // 陕西及西北重点媒体矩阵
  makeLedger("lg-huashang-web", "华商网", "web", "hsw.cn", ["华商", "hsw"]),
  makeLedger("lg-huashang-paper", "华商报", "print", "ehsb.hsw.cn", ["华商", "华商报社"]),
  makeLedger("lg-huashang-app", "华商头条", "app", "toutiao.hsw.cn", ["华商", "华商客户端"]),
  makeLedger("lg-huashang-bbs", "华商论坛", "interactive", "bbs.hsw.cn", ["华商"]),
  makeLedger("lg-cnwest", "西部网", "web", "cnwest.com", ["陕西西部网", "cnwest"]),
  makeLedger("lg-sxdaily-paper", "陕西日报", "print", "esb.sxdaily.com.cn", ["陕报"]),
  makeLedger("lg-sxdaily-web", "群众新闻网", "web", "sxdaily.com.cn", ["群众新闻", "陕西日报网"]),
  makeLedger("lg-qidian-app", "起点新闻", "app", "qidian.sxdaily.com.cn", ["陕西广电", "起点客户端"]),
  makeLedger("lg-sanqin-paper", "三秦都市报", "print", "epaper.sanqin.com", ["三秦"]),
  makeLedger("lg-sanqin-web", "三秦网", "web", "sanqin.com", ["三秦"]),
  makeLedger("lg-xiancn", "西安新闻网", "web", "xiancn.com", ["西安网", "xiancn"]),
  makeLedger("lg-xian-daily", "西安日报", "print", "epaper.xiancn.com", ["西安报业"]),
  makeLedger("lg-xian-evening", "西安晚报", "print", "epaper.xiancn.com", ["西安报业"]),
  makeLedger("lg-yangguang", "阳光网", "web", "iygw.cn", ["阳光报"]),
  makeLedger("lg-ishaanxi", "陕西网", "web", "ishaanxi.com", ["陕网"]),
  makeLedger("lg-ixian", "荣耀西安网", "interactive", "ixian.cn", ["荣耀西安"]),
  makeLedger("lg-hshan", "华山网", "web", "hshan.com", ["渭南华山网"]),
  makeLedger("lg-baojinews", "宝鸡新闻网", "web", "baojinews.com", ["宝鸡网"]),
  makeLedger("lg-sxxynews", "咸阳新闻网", "web", "sxxynews.com", ["咸阳网"]),
  makeLedger("lg-ylrb", "榆林网", "web", "ylrb.com", ["榆林日报"]),
  makeLedger("lg-yanan", "延安新闻网", "web", "yanews.cn", ["延安日报"]),

  // 央级重点权威媒体
  makeLedger("lg-people-web", "人民网", "web", "people.com.cn", ["人民", "people"]),
  makeLedger("lg-people-paper", "人民日报", "print", "paper.people.com.cn", ["人民日报客户端"]),
  makeLedger("lg-people-liuyan", "领导留言板", "gov_platform", "liuyan.people.com.cn", ["人民网领导留言板", "地方领导留言板"]),
  makeLedger("lg-xinhua-web", "新华网", "web", "xinhuanet.com", ["新华", "xinhua"]),
  makeLedger("lg-xinhua-agency", "新华社", "app", "news.cn", ["新华社客户端", "新华"]),
  makeLedger("lg-cctv-web", "央视网", "web", "cctv.com", ["央视", "cctv"]),
  makeLedger("lg-cctv-app", "央视新闻", "app", "content.cctv.com", ["央视", "央视新闻客户端"]),
  makeLedger("lg-chinanews", "中国新闻网", "web", "chinanews.com.cn", ["中新网", "中新社"]),
  makeLedger("lg-gmw", "光明网", "web", "gmw.cn", ["光明日报"]),
  makeLedger("lg-ce", "中国经济网", "web", "ce.cn", ["经济日报", "中经网"]),
  makeLedger("lg-chinadaily", "中国日报网", "web", "chinadaily.com.cn", ["中国日报", "chinadaily"]),
  makeLedger("lg-youth", "中国青年网", "web", "youth.cn", ["中青网", "中国青年报", "中青在线"]),
  makeLedger("lg-legaldaily", "法治网", "web", "legaldaily.com.cn", ["法治日报", "法制网"]),
  makeLedger("lg-huanqiu", "环球网", "web", "huanqiu.com", ["环球时报"]),
  makeLedger("lg-gov", "中国政府网", "gov_platform", "gov.cn", ["国务院客户端"]),

  // 全国主流新媒体与省市融媒
  makeLedger("lg-thepaper", "澎湃新闻", "app", "thepaper.cn", ["澎湃", "thepaper"]),
  makeLedger("lg-jiemian", "界面新闻", "app", "jiemian.com", ["界面"]),
  makeLedger("lg-jimu", "极目新闻", "app", "ctdsb.net", ["极目", "楚天都市报"]),
  makeLedger("lg-redstar", "红星新闻", "app", "cdsb.com", ["红星", "成都商报"]),
  makeLedger("lg-thecover", "封面新闻", "app", "thecover.cn", ["封面", "华西都市报"]),
  makeLedger("lg-shangyou", "上游新闻", "app", "cqcb.com", ["上游", "重庆晨报"]),
  makeLedger("lg-southcn", "南方网", "web", "southcn.com", ["南方", "南方日报"]),
  makeLedger("lg-nddaily", "南方都市报", "print", "oeeee.com", ["南都", "奥一网", "南方"]),
  makeLedger("lg-infzm", "南方周末", "print", "infzm.com", ["南周", "南方"]),
  makeLedger("lg-ycwb", "金羊网", "web", "ycwb.com", ["羊城晚报", "羊晚"]),
  makeLedger("lg-bjnews", "新京报", "app", "bjnews.com.cn", ["新京报网", "贝壳财经"]),
  makeLedger("lg-bjd", "北京日报", "print", "bjd.com.cn", ["京报网"]),
  makeLedger("lg-shobserver", "上观新闻", "app", "shobserver.com", ["解放日报", "上观"]),
  makeLedger("lg-xinmin", "新民晚报", "print", "xinmin.cn", ["新民网"]),
  makeLedger("lg-tidenews", "潮新闻", "app", "tidenews.com.cn", ["浙江在线", "钱江晚报"]),
  makeLedger("lg-yangtse", "扬子晚报", "print", "yangtse.com", ["紫牛新闻"]),
  makeLedger("lg-xhby", "新华报业网", "web", "xhby.net", ["新华日报", "交汇点"]),
  makeLedger("lg-dahe", "大河网", "web", "dahe.cn", ["大河报"]),
  makeLedger("lg-topnews", "顶端新闻", "app", "topnews.cn", ["河南日报"]),
  makeLedger("lg-dzwww", "海报新闻", "app", "dzwww.com", ["大众网", "齐鲁晚报"]),
  makeLedger("lg-ahwang", "大皖新闻", "app", "ahwang.cn", ["新安晚报", "安徽网"]),
  makeLedger("lg-xxcb", "潇湘晨报", "app", "xxcb.cn", ["晨视频"]),
  makeLedger("lg-rednet", "红网", "web", "rednet.cn", ["时刻新闻"]),
  makeLedger("lg-benliu", "奔流新闻", "app", "gansudaily.com.cn", ["每日甘肃网"]),

  // 财经商业与科技垂直媒体
  makeLedger("lg-yicai", "第一财经", "app", "yicai.com", ["一财", "yicai"]),
  makeLedger("lg-caixin", "财新网", "web", "caixin.com", ["财新", "caixin"]),
  makeLedger("lg-cls", "财联社", "app", "cls.cn", ["电报"]),
  makeLedger("lg-stcn", "证券时报网", "web", "stcn.com", ["证券时报"]),
  makeLedger("lg-cnstock", "上海证券报", "print", "cnstock.com", ["中国证券网", "上证报"]),
  makeLedger("lg-nbd", "每日经济新闻", "app", "nbd.com.cn", ["每经", "每经网"]),
  makeLedger("lg-21jingji", "21世纪经济报道", "app", "21jingji.com", ["21财经"]),
  makeLedger("lg-eeo", "经济观察网", "web", "eeo.com.cn", ["经济观察报"]),
  makeLedger("lg-huxiu", "虎嗅网", "web", "huxiu.com", ["虎嗅"]),
  makeLedger("lg-36kr", "36氪", "web", "36kr.com", ["36kr"]),
  makeLedger("lg-tmtpost", "钛媒体", "web", "tmtpost.com", ["钛媒体APP"]),
  makeLedger("lg-ithome", "IT之家", "web", "ithome.com", ["ithome"]),
  makeLedger("lg-guancha", "观察者网", "web", "guancha.cn", ["观察者", "风闻社区"]),

  // 综合门户、社交、短视频与社区平台
  makeLedger("lg-weibo", "新浪微博", "social", "weibo.com", ["微博", "weibo"]),
  makeLedger("lg-sina-web", "新浪网", "web", "sina.com.cn", ["新浪", "新浪新闻"]),
  makeLedger("lg-sina-finance", "新浪财经", "web", "finance.sina.com.cn", ["新浪"]),
  makeLedger("lg-wechat", "微信", "social", "mp.weixin.qq.com", ["微信公众号", "公众号", "weixin"]),
  makeLedger("lg-channels", "微信视频号", "short_video", "channels.weixin.qq.com", ["视频号"]),
  makeLedger("lg-qq-web", "腾讯网", "web", "qq.com", ["腾讯", "腾讯新闻"]),
  makeLedger("lg-163-web", "网易网", "web", "163.com", ["网易", "网易新闻"]),
  makeLedger("lg-sohu-web", "搜狐网", "web", "sohu.com", ["搜狐", "搜狐新闻"]),
  makeLedger("lg-ifeng", "凤凰网", "web", "ifeng.com", ["凤凰新闻", "ifeng"]),
  makeLedger("lg-douyin", "抖音", "short_video", "douyin.com", ["douyin"]),
  makeLedger("lg-kuaishou", "快手", "short_video", "kuaishou.com", ["kuaishou"]),
  makeLedger("lg-xiaohongshu", "小红书", "social", "xiaohongshu.com", ["红书", "xhs"]),
  makeLedger("lg-toutiao", "今日头条", "app", "toutiao.com", ["头条", "toutiao"]),
  makeLedger("lg-bilibili", "哔哩哔哩", "long_video", "bilibili.com", ["B站", "b站", "bilibili"]),
  makeLedger("lg-zhihu", "知乎", "social", "zhihu.com", ["zhihu"]),
  makeLedger("lg-baijiahao", "百度百家号", "app", "baijiahao.baidu.com", ["百家号", "百度"]),
  makeLedger("lg-tieba", "百度贴吧", "interactive", "tieba.baidu.com", ["贴吧", "百度"]),
  makeLedger("lg-douban", "豆瓣", "social", "douban.com", ["豆瓣小组"]),

  // 台账库已收录地方与行业站点同步对齐
  makeLedger("lg-ribao", "日报网", "web", "ribao.com", ["日报网新媒体中心"]),
  makeLedger("lg-glwanbao", "桂林晚报网", "web", "glwanbao.com", ["桂林日报社", "桂林晚报"]),
  makeLedger("lg-hezeribao", "菏泽日报网", "web", "hezeribao.com", ["菏泽日报社", "菏泽日报"]),
];

function stripSourceGenericSuffix(text: string): string {
  return text
    .replace(/(官方网站|官方微博|官方客户端|全媒体|新媒体中心|客户端|报业网|新闻网|政务网|网站|日报社|晚报社|报社|论坛|频道|网|报)$/g, "")
    .trim();
}

function cleanQueryHost(raw: string): string {
  return raw
    .trim()
    .toLowerCase()
    .replace(/^https?:\/\//, "")
    .replace(/^www\./, "")
    .split("/")[0];
}

/**
 * 将用户输入的来源名称/简称/域名与标准媒体台账库及当前已存来源做相似度比对：
 * - 返回按匹配优先级排序的全部相似标准来源列表（exact -> close -> similar）
 * - 若无任何相似项则返回空数组 `[]`
 */
export function matchSourceLedger(rawQuery: string): SourceLedgerMatchResult[] {
  const q = rawQuery.trim();
  if (!q) return [];

  const qLower = q.toLowerCase();
  const qHost = cleanQueryHost(q);
  const qCore = stripSourceGenericSuffix(qLower);

  // 同时合并机构已添加至字典但不在预设台账中的有效站点，确保台账比对完备
  const storedCustom = getStoredPlatformSources().filter(
    (s) =>
      !SOURCE_LEDGER_CATALOG.some(
        (lg) => lg.standardName.toLowerCase() === s.name.toLowerCase()
      )
  );
  const mergedCatalog: SourceLedgerEntry[] = [
    ...SOURCE_LEDGER_CATALOG,
    ...storedCustom.map((s) => ({
      ledgerId: `stored-${s.id}`,
      standardName: s.name,
      channel: s.channel || "web",
      channelLabel: s.channelLabel || "网站",
    })),
  ];

  const results: SourceLedgerMatchResult[] = [];

  for (const entry of mergedCatalog) {
    const stdLower = entry.standardName.toLowerCase();
    const stdCore = stripSourceGenericSuffix(stdLower);
    const domainLower = (entry.domain || "").toLowerCase();
    const aliasesLower = (entry.aliases || []).map((a) => a.toLowerCase());

    // 1. 完全一致（标准名相等或主域名相等）
    if (
      stdLower === qLower ||
      (domainLower && qHost.length >= 4 && domainLower === qHost)
    ) {
      results.push({ ...entry, matchType: "exact", score: 100 });
      continue;
    }

    // 1.5 子域名精准归属匹配（如输 https://m.thepaper.cn/... 或 news.cctv.com 命中主站）
    if (
      domainLower &&
      qHost.length > domainLower.length &&
      /^[a-z0-9.-]+$/.test(qHost) &&
      qHost.endsWith(`.${domainLower}`)
    ) {
      results.push({ ...entry, matchType: "close", score: 95 });
      continue;
    }

    // 2. 前缀或简称精确命中（如输 "华商" 命中 "华商网"/"华商报"/"华商头条"）
    if (
      stdLower.startsWith(qLower) ||
      aliasesLower.some((a) => a === qLower) ||
      (stdCore.length >= 2 && stdCore === qLower) ||
      (qCore.length >= 2 && stdCore.length >= 2 && stdCore === qCore)
    ) {
      const extraLen = Math.max(0, stdLower.length - qLower.length);
      results.push({
        ...entry,
        matchType: "close",
        score: Math.max(75, 94 - extraLen * 2),
      });
      continue;
    }

    // 3. 包含匹配、反向核心词包含（如输 "陕西华商网站" 仍可命中 "华商网"）或域名片段匹配
    const nameContains = stdLower.includes(qLower);
    const aliasContains = aliasesLower.some(
      (a) => a.includes(qLower) || (qLower.length >= 2 && qLower.includes(a) && a.length >= 2)
    );
    const coreCrossMatch =
      qCore.length >= 2 &&
      stdCore.length >= 2 &&
      (qCore.includes(stdCore) || stdCore.includes(qCore));
    const domainContains =
      Boolean(domainLower) &&
      qHost.length >= 3 &&
      /^[a-z0-9.-]+$/.test(qHost) &&
      domainLower.includes(qHost);

    if (nameContains || aliasContains || coreCrossMatch || domainContains) {
      const score = nameContains
        ? 72 - Math.min(12, Math.abs(stdLower.length - qLower.length) * 2)
        : domainContains
        ? 68
        : 62;
      results.push({
        ...entry,
        matchType: "similar",
        score,
      });
    }
  }

  return results.sort((a, b) => b.score - a.score);
}

export function formatNowDateTime(): string {
  const pad = (n: number) => n.toString().padStart(2, "0");
  const now = new Date();
  return `${now.getFullYear()}-${pad(now.getMonth() + 1)}-${pad(
    now.getDate()
  )} ${pad(now.getHours())}:${pad(now.getMinutes())}:${pad(now.getSeconds())}`;
}

export const DEFAULT_PLATFORM_SOURCES: PlatformSourceItem[] = [
  {
    id: "org_source_huashang",
    name: "华商网",
    channel: "web",
    channelLabel: "网站",
    enabled: true,
    isPreset: false,
    updatedBy: "罗啸",
    updatedAt: "2026-11-10 15:24:12",
    createdAt: "2026-11-10 15:24:12",
  },
  {
    id: "org_source_cnwest",
    name: "西部网",
    channel: "web",
    channelLabel: "网站",
    enabled: true,
    isPreset: false,
    updatedBy: "王骁",
    updatedAt: "2026-11-08 09:42:05",
    createdAt: "2026-11-08 09:42:05",
  },
  {
    id: "weibo",
    name: "新浪微博",
    channel: "social",
    channelLabel: "社交媒体",
    enabled: true,
    isPreset: true,
    updatedBy: "系统管理员",
    updatedAt: "2026-01-01 00:00:00",
    createdAt: "2026-01-01 00:00:00",
  },
  {
    id: "douyin",
    name: "抖音",
    channel: "short_video",
    channelLabel: "短视频",
    enabled: true,
    isPreset: true,
    updatedBy: "系统管理员",
    updatedAt: "2026-01-01 00:00:00",
    createdAt: "2026-01-01 00:00:00",
  },
  {
    id: "wechat",
    name: "微信",
    channel: "social",
    channelLabel: "社交媒体",
    enabled: true,
    isPreset: true,
    updatedBy: "系统管理员",
    updatedAt: "2026-01-01 00:00:00",
    createdAt: "2026-01-01 00:00:00",
  },
  {
    id: "kuaishou",
    name: "快手",
    channel: "short_video",
    channelLabel: "短视频",
    enabled: true,
    isPreset: true,
    updatedBy: "系统管理员",
    updatedAt: "2026-01-01 00:00:00",
    createdAt: "2026-01-01 00:00:00",
  },
  {
    id: "xiaohongshu",
    name: "小红书",
    channel: "social",
    channelLabel: "社交媒体",
    enabled: true,
    isPreset: true,
    updatedBy: "系统管理员",
    updatedAt: "2026-01-01 00:00:00",
    createdAt: "2026-01-01 00:00:00",
  },
  {
    id: "toutiao",
    name: "今日头条",
    channel: "app",
    channelLabel: "APP",
    enabled: true,
    isPreset: true,
    updatedBy: "系统管理员",
    updatedAt: "2026-01-01 00:00:00",
    createdAt: "2026-01-01 00:00:00",
  },
  {
    id: "bilibili",
    name: "哔哩哔哩",
    channel: "long_video",
    channelLabel: "长视频",
    enabled: true,
    isPreset: true,
    updatedBy: "系统管理员",
    updatedAt: "2026-01-01 00:00:00",
    createdAt: "2026-01-01 00:00:00",
  },
  {
    id: "channels",
    name: "微信视频号",
    channel: "short_video",
    channelLabel: "短视频",
    enabled: true,
    isPreset: true,
    updatedBy: "系统管理员",
    updatedAt: "2026-01-01 00:00:00",
    createdAt: "2026-01-01 00:00:00",
  },
  {
    id: "zhihu",
    name: "知乎",
    channel: "social",
    channelLabel: "社交媒体",
    enabled: true,
    isPreset: true,
    updatedBy: "系统管理员",
    updatedAt: "2026-01-01 00:00:00",
    createdAt: "2026-01-01 00:00:00",
  },
  {
    id: "thepaper",
    name: "澎湃新闻",
    channel: "app",
    channelLabel: "APP",
    enabled: true,
    isPreset: true,
    updatedBy: "系统管理员",
    updatedAt: "2026-01-01 00:00:00",
    createdAt: "2026-01-01 00:00:00",
  },
  {
    id: "people_daily",
    name: "人民网",
    channel: "web",
    channelLabel: "网站",
    enabled: true,
    isPreset: true,
    updatedBy: "系统管理员",
    updatedAt: "2026-01-01 00:00:00",
    createdAt: "2026-01-01 00:00:00",
  },
  {
    id: "xinhua",
    name: "新华网",
    channel: "web",
    channelLabel: "网站",
    enabled: true,
    isPreset: true,
    updatedBy: "系统管理员",
    updatedAt: "2026-01-01 00:00:00",
    createdAt: "2026-01-01 00:00:00",
  },
];

const LEGACY_STORAGE_KEY = "yq_platform_sources_config_v1";
const STORAGE_KEY = "yq_platform_sources_config_v2";
const EVENT_NAME = "yq_platform_sources_changed";

function normalizeSourceItem(rawItem: Partial<PlatformSourceItem>): PlatformSourceItem {
  const isPreset = Boolean(rawItem.isPreset);
  const fallbackTime = rawItem.updatedAt || rawItem.createdAt || "2026-01-01 00:00:00";
  return {
    id: rawItem.id || `source_${Date.now()}`,
    name: rawItem.name || "",
    channel: rawItem.channel || "web",
    channelLabel: rawItem.channelLabel || "网站",
    enabled: rawItem.enabled !== undefined ? rawItem.enabled : true,
    isPreset,
    updatedBy: rawItem.updatedBy || (isPreset ? "系统管理员" : "罗啸"),
    updatedAt: fallbackTime,
    createdAt: rawItem.createdAt || fallbackTime,
    description: rawItem.description || "",
  };
}

export function getStoredPlatformSources(): PlatformSourceItem[] {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) {
      // 迁移 v1 中机构自定义添加的来源
      const legacyRaw = localStorage.getItem(LEGACY_STORAGE_KEY);
      let merged = [...DEFAULT_PLATFORM_SOURCES];
      if (legacyRaw) {
        const legacyParsed = JSON.parse(legacyRaw);
        if (Array.isArray(legacyParsed)) {
          const customLegacy = legacyParsed
            .filter((item) => item && !item.isPreset && item.name)
            .map((item) => normalizeSourceItem(item))
            .filter(
              (item) =>
                !merged.some(
                  (m) => m.name.toLowerCase() === item.name.toLowerCase()
                )
            );
          merged = [...customLegacy, ...merged];
        }
      }
      localStorage.setItem(STORAGE_KEY, JSON.stringify(merged));
      return merged;
    }
    const parsed = JSON.parse(raw);
    if (Array.isArray(parsed) && parsed.length > 0) {
      return parsed.map((item) => normalizeSourceItem(item));
    }
  } catch (e) {
    console.error("Failed to load platform sources from localStorage:", e);
  }
  return DEFAULT_PLATFORM_SOURCES;
}

export function saveStoredPlatformSources(items: PlatformSourceItem[]) {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(items));
    window.dispatchEvent(new CustomEvent(EVENT_NAME, { detail: items }));
  } catch (e) {
    console.error("Failed to save platform sources to localStorage:", e);
  }
}

export function addPlatformSource(
  name: string,
  channel: string = "web",
  description: string = "",
  operator: string = "罗啸"
): PlatformSourceItem {
  const current = getStoredPlatformSources();
  const trimmed = name.trim();
  const existing = current.find(
    (s) => s.name.toLowerCase() === trimmed.toLowerCase()
  );
  if (existing) {
    return existing;
  }

  const channelObj = PRESET_CHANNELS.find((c) => c.id === channel) || {
    id: channel,
    label: "网站",
  };

  const timeStr = formatNowDateTime();

  const newItem: PlatformSourceItem = {
    id: `org_source_${Date.now()}_${Math.random().toString(36).substring(2, 6)}`,
    name: trimmed,
    channel: channelObj.id,
    channelLabel: channelObj.label,
    enabled: true,
    isPreset: false,
    updatedBy: operator,
    updatedAt: timeStr,
    createdAt: timeStr,
    description: description.trim(),
  };

  const nextList = [newItem, ...current];
  saveStoredPlatformSources(nextList);
  return newItem;
}

export function updatePlatformSource(
  id: string,
  updates: Partial<PlatformSourceItem>,
  operator: string = "罗啸"
) {
  const current = getStoredPlatformSources();
  const timeStr = formatNowDateTime();
  const nextList = current.map((item) => {
    if (item.id === id) {
      return {
        ...item,
        ...updates,
        updatedBy: updates.updatedBy || operator,
        updatedAt: updates.updatedAt || timeStr,
      };
    }
    return item;
  });
  saveStoredPlatformSources(nextList);
}

export function deletePlatformSource(id: string) {
  const current = getStoredPlatformSources();
  const nextList = current.filter((item) => item.id !== id);
  saveStoredPlatformSources(nextList);
}

export function resetPlatformSourcesToDefault() {
  saveStoredPlatformSources(DEFAULT_PLATFORM_SOURCES);
}

// React Hook 用于跨组件实时监听常见来源字典
export function usePlatformSources() {
  const [sources, setSources] = useState<PlatformSourceItem[]>(() =>
    getStoredPlatformSources()
  );

  useEffect(() => {
    const handleUpdate = () => {
      setSources(getStoredPlatformSources());
    };
    window.addEventListener(EVENT_NAME, handleUpdate);
    window.addEventListener("storage", handleUpdate);
    return () => {
      window.removeEventListener(EVENT_NAME, handleUpdate);
      window.removeEventListener("storage", handleUpdate);
    };
  }, []);

  return {
    sources,
    addSource: addPlatformSource,
    updateSource: updatePlatformSource,
    deleteSource: deletePlatformSource,
    resetSources: resetPlatformSourcesToDefault,
  };
}
