const fs = require('fs');

let content = fs.readFileSync('src/components/SchemeAnalyticsDashboard.tsx', 'utf8');

// 1. Remove MODULE 2 (weibo) and MODULE 3 (heat) blocks from JSX
const weiboStartIdx = content.indexOf('{/* ======================================================== */}\n      {/* MODULE 2: 微博分析 (Weibo Analysis)');
if (weiboStartIdx !== -1) {
  const modalStartIdx = content.indexOf('{/* Export Report Modal */}', weiboStartIdx);
  if (modalStartIdx !== -1) {
    content = content.slice(0, weiboStartIdx) + content.slice(modalStartIdx);
  }
}

fs.writeFileSync('src/components/SchemeAnalyticsDashboard.tsx', content);
console.log('Successfully removed Weibo and Heat tabs.');
