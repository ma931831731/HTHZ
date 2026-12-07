/**
 * 评论数据（v3.47）
 *
 * 话题「全部信息」里的每条信息都带评论。原型不接真实接口，评论按 `item.id` 稳定派生：
 * 同一条信息每次打开看到的条数、作者、点赞都一致，不会刷新跳变。
 *
 * 六个字段对应 PC 端评论列表：调性 / 内容 / 作者 / 作者 IP 属地 / 发布时间 / 点赞量。
 */

export type CommentSentiment = '正' | '中' | '负';

export interface FeedComment {
  id: string;
  /** 调性：正面 / 中性 / 负面 */
  sentiment: CommentSentiment;
  content: string;
  author: string;
  /** 作者 IP 属地 */
  ipLocation: string;
  /** 发布时间，形如 2026-11-12 10:22 */
  time: string;
  /** 点赞量 */
  likes: number;
}

/** 评论语料：覆盖支持、质疑、求证、情绪、建议五类，调性随之标注 */
const CONTENT_POOL: { text: string; sentiment: CommentSentiment }[] = [
  { text: '视频里那一下确实突然，不过还是等完整通报，别只看十几秒的剪辑。', sentiment: '中' },
  { text: '通报发得算快了，处置过程也说得清楚，比含糊其辞强。', sentiment: '正' },
  { text: '同城的，事发路段我常走，那几天确实在查，不是摆拍。', sentiment: '正' },
  { text: '造谣的号早该处理，一条假消息能让多少人白跑一趟。', sentiment: '正' },
  { text: '伤者情况到底怎么样？通报里只写了「无生命危险」，后续能不能再细一点。', sentiment: '中' },
  { text: '这种标题一看就是拿来引流的，点进去全是猜测。', sentiment: '负' },
  { text: '希望别过两天就没下文了，处理结果才是关键。', sentiment: '中' },
  { text: '本地人表示，现场当时围了很多人，视频传得比通报快多了。', sentiment: '中' },
  { text: '有些账号为了流量把旧视频翻出来重发，平台该管管了。', sentiment: '负' },
  { text: '支持依法处理，也希望能把执法记录仪的画面公开一部分。', sentiment: '正' },
  { text: '评论区比正文还热闹，一半人在吵架，没人看通报原文。', sentiment: '负' },
  { text: '孩子就在附近上学，这几天接送都提心吊胆，希望能加强巡逻。', sentiment: '中' },
  { text: '通报里把时间线列出来了，这个做法值得其他单位学。', sentiment: '正' },
  { text: '别急着站队，等调查结论，反转的事今年还少吗。', sentiment: '中' },
  { text: '每次都是「已介入调查」，然后就没有然后了。', sentiment: '负' },
  { text: '看到辟谣了，转给家里群，别再传那个拼接视频。', sentiment: '正' },
];

const AUTHOR_POOL: { name: string; ip: string }[] = [
  { name: '钱多多', ip: '江苏' },
  { name: '长安街坊', ip: '陕西' },
  { name: '陕A老张', ip: '陕西' },
  { name: '秦岭脚下', ip: '陕西' },
  { name: '晚风记事', ip: '广东' },
  { name: '北漂十年', ip: '北京' },
  { name: '江畔观察', ip: '湖北' },
  { name: '小镇做题家', ip: '河南' },
  { name: '海边的卡夫卡', ip: '浙江' },
  { name: '一碗胡辣汤', ip: '河南' },
  { name: '巴蜀闲人', ip: '四川' },
  { name: '鲁地书生', ip: '山东' },
];

function hashCode(s: string): number {
  let h = 0;
  for (let i = 0; i < s.length; i += 1) {
    h = (h * 31 + s.charCodeAt(i)) >>> 0;
  }
  return h;
}

function pad(n: number): string {
  return n < 10 ? `0${n}` : `${n}`;
}

/** 从 "2026-11-12 10:30:15" 里取出基准时间；解析失败退回 2026-11-12 09:00 */
function parseBase(time?: string): Date {
  if (time) {
    const m = time.match(/(\d{4})-(\d{2})-(\d{2})[ T](\d{2}):(\d{2})/);
    if (m) {
      return new Date(
        Number(m[1]),
        Number(m[2]) - 1,
        Number(m[3]),
        Number(m[4]),
        Number(m[5]),
        0,
      );
    }
  }
  return new Date(2026, 10, 12, 9, 0, 0);
}

function formatTime(d: Date): string {
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())} ${pad(d.getHours())}:${pad(d.getMinutes())}`;
}

/**
 * 取某条信息的评论列表：条数 5~9，按点赞降序（热门在前）。
 * 评论时间在发布时间之后逐条递增，避免出现「评论早于发文」。
 */
export function commentsOf(itemId: string, publishedAt?: string): FeedComment[] {
  const h = hashCode(itemId + 'cmt');
  const count = 5 + (h % 5);
  const base = parseBase(publishedAt);
  const offset = h % CONTENT_POOL.length;
  const authorOffset = (h >>> 3) % AUTHOR_POOL.length;
  const likeBase = 60 + (h % 640);

  const rows: FeedComment[] = Array.from({ length: count }, (_, i) => {
    const content = CONTENT_POOL[(offset + i * 3) % CONTENT_POOL.length];
    const author = AUTHOR_POOL[(authorOffset + i * 5) % AUTHOR_POOL.length];
    // 每条评论比上一条晚 26~48 分钟
    const minutes = (i + 1) * (26 + ((h >>> i) % 22));
    const at = new Date(base.getTime() + minutes * 60 * 1000);
    const jitter = (hashCode(itemId + i) % 23) - 11;
    const likes = Math.max(3, Math.round(likeBase * (1 - i * 0.12)) + jitter);
    return {
      id: `${itemId}-cmt-${i + 1}`,
      sentiment: content.sentiment,
      content: content.text,
      author: author.name,
      ipLocation: author.ip,
      time: formatTime(at),
      likes,
    };
  });

  return rows.sort((a, b) => b.likes - a.likes);
}
