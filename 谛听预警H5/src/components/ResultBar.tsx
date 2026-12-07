/**
 * 信息列表结果条：只保留左侧「共 N 条信息」+ 可选 note。
 * 对齐 PC 的 cd-result-bar；移动端压成一行、总高 30px，不给内容区增加吸顶负担。
 * v3.42：全站去掉「时间 / 相关度」排序切换——数据列表按数据层原有顺序（时间倒序）展示，
 * 不再提供排序入口，也不再保留排序状态。
 */
interface ResultBarProps {
  total: number;
  /** 可选补充说明，例如「已生效 N 项」，窄屏会自动截断 */
  note?: string;
}

export default function ResultBar({ total, note }: ResultBarProps) {
  return (
    <div
      id="feed-result-bar"
      className="flex items-center justify-between gap-2 select-none"
    >
      <div className="flex items-baseline gap-1 min-w-0">
        <span className="text-[11px] font-medium text-neutral-500 shrink-0">共</span>
        <span
          id="feed-result-count"
          className="text-[16px] font-extrabold text-[#8c6a2f] tabular-nums leading-none"
        >
          {total}
        </span>
        <span className="text-[11px] font-medium text-neutral-500 shrink-0">条信息</span>
        {note && (
          <span className="ml-1 text-[10px] text-neutral-400 truncate">{note}</span>
        )}
      </div>
    </div>
  );
}
