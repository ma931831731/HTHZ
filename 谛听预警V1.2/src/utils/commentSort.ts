import { ArticleCommentItem } from "../types";

export type CommentSortOption = "likeDesc" | "timeDesc" | "timeAsc";

export const COMMENT_SORT_OPTIONS: Array<{
  value: CommentSortOption;
  label: string;
}> = [
  { value: "likeDesc", label: "点赞量降序" },
  { value: "timeDesc", label: "评论时间降序" },
  { value: "timeAsc", label: "评论时间升序" },
];

export function sortArticleComments(
  comments: ArticleCommentItem[],
  sortOption: CommentSortOption = "likeDesc",
): ArticleCommentItem[] {
  const list = [...comments];
  list.sort((a, b) => {
    const likesA = typeof a.likeCount === "number" && Number.isFinite(a.likeCount) ? a.likeCount : 0;
    const likesB = typeof b.likeCount === "number" && Number.isFinite(b.likeCount) ? b.likeCount : 0;
    const timeA = a.timestamp || "";
    const timeB = b.timestamp || "";

    switch (sortOption) {
      case "timeDesc": {
        const cmp = timeB.localeCompare(timeA);
        return cmp !== 0 ? cmp : likesB - likesA;
      }
      case "timeAsc": {
        const cmp = timeA.localeCompare(timeB);
        return cmp !== 0 ? cmp : likesB - likesA;
      }
      case "likeDesc":
      default: {
        if (likesB !== likesA) {
          return likesB - likesA;
        }
        return timeB.localeCompare(timeA);
      }
    }
  });
  return list;
}
