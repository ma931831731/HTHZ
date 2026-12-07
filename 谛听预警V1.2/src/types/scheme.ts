export interface AssignedUser {
  id: string;
  name: string;
  nickname: string;
  remarkName: string;
  avatar: string;
  department: string;
}

export type SchemeType = "精准方案" | "实时方案" | "定向方案" | "定位方案";

export type SchemeDataType = "精准" | "精选" | "优选" | "实时" | "AI" | "实时全量" | "定位";

export interface SchemeLog {
  id: string;
  operator: string;
  time: string;
  action: string;
  details?: string;
  snapshot?: {
    name: string;
    type: SchemeType | string;
    dataType: SchemeDataType;
    visibility: "all" | "private" | "custom";
    keywords?: string;
    description?: string;
  };
}

export interface SchemeItem {
  id: string;
  name: string;
  shortName?: string;
  count: number;
  todayCount?: number;
  type: SchemeType | string;
  dataType: SchemeDataType;
  editStatus: "可编辑" | "只读";
  enabled: boolean;
  runningDays: number;
  createdAt: string;
  visibility: "all" | "private" | "custom";
  assignedUsers?: AssignedUser[];
  creator: string;
  keywords?: string;
  description?: string;
  logs?: SchemeLog[];
}

export const MOCK_ORG_USERS: AssignedUser[] = [
  {
    id: "u-1",
    name: "罗啸",
    nickname: "LuoXiao_Echo",
    remarkName: "罗啸 (监测主管)",
    avatar: "https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=100&auto=format&fit=crop&q=80",
    department: "舆情研判部",
  },
  {
    id: "u-2",
    name: "王晓明",
    nickname: "Ming_WX",
    remarkName: "王晓明 (数据分析师)",
    avatar: "https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?w=100&auto=format&fit=crop&q=80",
    department: "数据挖掘组",
  },
  {
    id: "u-3",
    name: "刘敏",
    nickname: "Min_Liu",
    remarkName: "刘敏 (应急专员)",
    avatar: "https://images.unsplash.com/photo-1494790108377-be9c29b29330?w=100&auto=format&fit=crop&q=80",
    department: "应急响应部",
  },
  {
    id: "u-4",
    name: "张建国",
    nickname: "Jianguo_Z",
    remarkName: "张建国 (风控总监)",
    avatar: "https://images.unsplash.com/photo-1500648767791-00dcc994a43e?w=100&auto=format&fit=crop&q=80",
    department: "合规风控中心",
  },
  {
    id: "u-5",
    name: "陈思雨",
    nickname: "Rain_Chen",
    remarkName: "陈思雨 (内容运营)",
    avatar: "https://images.unsplash.com/photo-1438761681033-6461ffad8d80?w=100&auto=format&fit=crop&q=80",
    department: "宣传企划组",
  },
  {
    id: "u-6",
    name: "周鹏飞",
    nickname: "Pengfei_Fly",
    remarkName: "周鹏飞 (技术架构)",
    avatar: "https://images.unsplash.com/photo-1472099645785-5658abf4ff4e?w=100&auto=format&fit=crop&q=80",
    department: "技术保障部",
  },
];


export interface GroupTranslatedLanguageItem {
  langId: string;
  langName: string;
  mainKeywords: string[];
  subKeywords: string[];
  secondaryKeywords: string[];
}

export interface KeywordGroup {
  id: string;
  name: string;
  enableLatinKeywords?: boolean;
  groupPacks?: string[];
  groupPacksRelation?: "and" | "or";
  translatedLanguages?: GroupTranslatedLanguageItem[];
  mainKeywords: string[];
  subKeywords: string[];
  secondaryKeywords: string[];
  ignoreKeywords: string[];
  excludeKeywords?: string[];
}
