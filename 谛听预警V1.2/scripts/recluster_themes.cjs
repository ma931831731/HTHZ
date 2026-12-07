const fs = require('fs');

let file = fs.readFileSync('src/components/SchemeAnalyticsDashboard.tsx', 'utf8');

// Extract all 12 JSX section strings cleanly by comments
function getSection(startComment, endComment) {
  const startIdx = file.indexOf(startComment);
  if (startIdx === -1) throw new Error('Could not find start: ' + startComment);
  
  let endIdx;
  if (endComment) {
    endIdx = file.indexOf(endComment, startIdx);
    if (endIdx === -1) throw new Error('Could not find end: ' + endComment);
  } else {
    endIdx = file.length;
  }
  return file.slice(startIdx, endIdx);
}

// Locate key markers
const top5CardsStart = file.indexOf('{/* 第一行：该方案内的整体指标信息（5个核心指标） */}');
const overallTrendStart = file.indexOf('{/* 第二行：舆情总体的趋势分析');
const sentimentStart = file.indexOf('{/* 第三行：情感倾向的分布');
const platformTrendStart = file.indexOf('{/* 第四行：平台分布与平台走势');
const mediaTrendStart = file.indexOf('{/* 第五行：媒体分布与媒体走势');
const mediaAttrStart = file.indexOf('{/* 新增：媒体属性分布');
const releaseRegionStart = file.indexOf('{/* 第六行：信息发布地域分布');
const keyMediaStart = file.indexOf('{/* 第七行：重点媒体 (1:1 严格还原 Image.png)');
const activePlatformsStart = file.indexOf('{/* 第八行：活跃平台');
const activeAuthorsStart = file.indexOf('{/* 第九行：活跃作者');
const authorTerritoryStart = file.indexOf('{/* 第十行：作者属地分布');
const hotWordsStart = file.indexOf('{/* 方案热词分布');
const modalStart = file.indexOf('{/* Export Report Modal */}');

// Slices
const top5CardsCode = file.slice(top5CardsStart, overallTrendStart);
const overallTrendCode = file.slice(overallTrendStart, sentimentStart);
const sentimentCode = file.slice(sentimentStart, platformTrendStart);
const platformTrendCode = file.slice(platformTrendStart, mediaTrendStart);
const mediaTrendCode = file.slice(mediaTrendStart, mediaAttrStart);
const mediaAttrCode = file.slice(mediaAttrStart, releaseRegionStart);
const releaseRegionCode = file.slice(releaseRegionStart, keyMediaStart);
const keyMediaCode = file.slice(keyMediaStart, activePlatformsStart);
const activePlatformsCode = file.slice(activePlatformsStart, activeAuthorsStart);
const activeAuthorsCode = file.slice(activeAuthorsStart, authorTerritoryStart);
const authorTerritoryCode = file.slice(authorTerritoryStart, hotWordsStart);
const hotWordsCode = file.slice(hotWordsStart, modalStart - 20); // up to before export report modal

// Construct the 4 Theme Blocks

const theme1Overview = `
      {/* ======================================================== */}
      {/* 主题分类 1: 全景态势 (Overview Theme)                     */}
      {/* ======================================================== */}
      {(activeTab === "overview" || activeTab === "all") && (
        <div className="flex flex-col gap-5">
          {activeTab === "all" && (
            <div className="flex items-center gap-2 pt-2 pb-1 border-b border-gray-200">
              <TrendingUp className="w-4 h-4 text-[#8C6B39]" />
              <h2 className="text-sm font-bold text-gray-900">一、全景态势分析 (核心指标大盘、总体走势与方案热词)</h2>
            </div>
          )}
          ${top5CardsCode.trim()}

          ${overallTrendCode.trim()}

          ${hotWordsCode.trim()}
        </div>
      )}
`;

const theme2SentimentMedia = `
      {/* ======================================================== */}
      {/* 主题分类 2: 情感与媒体 (Sentiment & Media Theme)         */}
      {/* ======================================================== */}
      {(activeTab === "sentiment_media" || activeTab === "all") && (
        <div className="flex flex-col gap-5 mt-2">
          {activeTab === "all" && (
            <div className="flex items-center gap-2 pt-4 pb-1 border-b border-gray-200">
              <Award className="w-4 h-4 text-blue-600" />
              <h2 className="text-sm font-bold text-gray-900">二、情感与媒体分析 (情感倾向、媒体层级、属性走势与重点媒体)</h2>
            </div>
          )}
          ${sentimentCode.trim()}

          ${mediaTrendCode.trim()}

          ${mediaAttrCode.trim()}

          ${keyMediaCode.trim()}
        </div>
      )}
`;

const theme3Platform = `
      {/* ======================================================== */}
      {/* 主题分类 3: 平台与渠道 (Platform & Channel Theme)        */}
      {/* ======================================================== */}
      {(activeTab === "platform" || activeTab === "all") && (
        <div className="flex flex-col gap-5 mt-2">
          {activeTab === "all" && (
            <div className="flex items-center gap-2 pt-4 pb-1 border-b border-gray-200">
              <Layers className="w-4 h-4 text-purple-600" />
              <h2 className="text-sm font-bold text-gray-900">三、平台与渠道分析 (平台分布、活跃平台构成与核心作者)</h2>
            </div>
          )}
          ${platformTrendCode.trim()}

          ${activePlatformsCode.trim()}

          ${activeAuthorsCode.trim()}
        </div>
      )}
`;

const theme4Spatial = `
      {/* ======================================================== */}
      {/* 主题分类 4: 地域与属地 (Spatial & Territory Theme)       */}
      {/* ======================================================== */}
      {(activeTab === "spatial" || activeTab === "all") && (
        <div className="flex flex-col gap-5 mt-2">
          {activeTab === "all" && (
            <div className="flex items-center gap-2 pt-4 pb-1 border-b border-gray-200">
              <MapPin className="w-4 h-4 text-emerald-600" />
              <h2 className="text-sm font-bold text-gray-900">四、地域与属地分析 (全国发布 GIS 空间热力与作者属地分布)</h2>
            </div>
          )}
          ${releaseRegionCode.trim()}

          ${authorTerritoryCode.trim()}
        </div>
      )}
`;

// Replace from top5CardsStart to modalStart
const beforeThemes = file.slice(0, file.indexOf('{(activeTab === "overview" || activeTab === "all") && ('));
const afterThemes = file.slice(modalStart);

const newFileContent = beforeThemes + theme1Overview + '\n' + theme2SentimentMedia + '\n' + theme3Platform + '\n' + theme4Spatial + '\n\n      ' + afterThemes;

fs.writeFileSync('src/components/SchemeAnalyticsDashboard.tsx', newFileContent);
console.log('Successfully reclustered all dashboard sections into 4 theme blocks.');
