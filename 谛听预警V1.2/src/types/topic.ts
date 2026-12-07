import { Topic, Article, ArticleCommentItem } from "../types";

export type { Topic, Article, ArticleCommentItem };

export type ReportType = "快报" | "速报" | "简析" | "专报" | "日报" | "周报" | "月报";
export type EventReportType = "快报" | "速报" | "简析" | "专报";

export interface ReportItem {
  id: string;
  title: string;
  type: ReportType;
  sourceType: "topic" | "monitor";
  sourceName: string;
  periodText: string;
  generatedTime: string;
  creator: string;
  fileSize: string;
  downloads: number;
}

export interface Candidate {
  id: string;
  name: string;
  type: "expert" | "propagation";
  reason: string;
  articleCount: number;
  startDate: string;
  endDate: string;
  keywords: string[];
}

export interface OpinionSnapshot {
  opinion: string;
  stance: string;
  percentage: number;
  count: number;
  keywords: string[];
  summary: string;
  representativeTitles: string[];
}

export interface TopicAiAnalysisResult {
  detectedKeywords: string[];
  suggestedName: string;
  suggestedDateRange: {
    start: string;
    end: string;
  };
  reasoning: string;
}
