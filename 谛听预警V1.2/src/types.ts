export interface ArticleCommentItem {
  id: string;
  tonal: 'positive' | 'neutral' | 'negative';
  content: string;
  source: string;
  ipRegion: string;
  timestamp: string;
  likeCount: number;
  viewpointMatched?: boolean;
}

export interface Article {
  id: string;
  tonal: 'positive' | 'neutral' | 'negative';
  sourceTag: string;
  sourceTypeTag?: string; // e.g. "省级 新闻媒体"
  mediaLevel?: string;
  mediaAttribute?: string;
  publicationType?: string;
  title: string;
  snippet: string;
  image?: string;
  videoUrl?: string;
  audioUrl?: string;
  mediaType?: 'image' | 'video' | 'short_video' | 'audio' | 'long_text' | 'newspaper' | 'epaper';
  timestamp: string;
  time?: string;
  publisher: string;
  authorId: string;
  authorUid?: string;
  ipRegion?: string;
  ipProvince?: string;
  isAlerted?: boolean;
  isOriginal?: boolean;
  isDuplicate?: boolean;
  duplicateCount?: number;
  dataType?: string;
  isSuspectedAi?: boolean;
  inDatabase?: boolean;
  originalUrl?: string;
  url?: string;
  tags?: string[];
  keyword?: string;
  ipCoordinates?: string;
  ipAddressDesc?: string;
  speechRecognition?: string;
  involvedKeywords?: string[];
  aiSummary?: string;
  disposalSuggestion?: string;
  aiRecognitionTags?: string[];
  readCount?: number;
  commentCount?: number;
  commentsList?: ArticleCommentItem[];
  likeCount?: number;
  forwardCount?: number;
  author?: string;
  domain?: string;
  ipCity?: string;
  accountProfile?: {
    name: string;
    platform: string;
    uid: string;
    avatar?: string;
    fansCount?: string;
    certInfo?: string;
    postCount?: number;
    agency?: string;
    riskLevel?: 'low' | 'medium' | 'high';
    isVerified?: boolean;
  };
}

export interface Topic {
  id: string;
  name: string;
  status: 'updating' | 'historical' | 'closed';
  totalCount: number;
  isExpert?: boolean;
  isPropagation?: boolean;
  startDate: string;
  endDate: string;
  updateTime: string;
  createdAt?: string;
  sourceBreakdown: {
    app: number;
    social: number;
    web: number;
    video?: number;
    longVideo?: number;
    print?: number;
    interaction?: number;
    interactive?: number;
    tvLive?: number;
    radioLive?: number;
  };
}

export interface AlertInfo {
  id: string;
  tag: string;
  content: string;
  title: string;
  timestamp: string;
}
