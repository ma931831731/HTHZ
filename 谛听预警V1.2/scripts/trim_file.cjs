const fs = require('fs');

let file = fs.readFileSync('src/components/SchemeAnalyticsDashboard.tsx', 'utf8');

const lastIdx = file.indexOf('  );\n};');
if (lastIdx !== -1) {
  file = file.slice(0, lastIdx + '  );\n};'.length);
  fs.writeFileSync('src/components/SchemeAnalyticsDashboard.tsx', file);
  console.log('Trimmed file to exact length.');
} else {
  console.log('Could not find end pattern.');
}
