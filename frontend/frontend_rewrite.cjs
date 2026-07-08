const fs = require('fs');
const path = require('path');

const srcDir = path.join(__dirname, 'src');

const getOptionsStr = `, { headers: { 'Content-Type': 'application/json', 'x-salon-id': 'PASTE_YOUR_UUID_HERE' } }`;

function replaceInFile(filePath) {
  let content = fs.readFileSync(filePath, 'utf8');
  let original = content;

  // 1. For GET queries with template strings (no options object yet)
  content = content.replace(/fetch\(\`([^`]+)\`\)/g, "fetch(`$1`" + getOptionsStr + ")");
  content = content.replace(/fetch\(\`([^`]+)\`\)\.then/g, "fetch(`$1`" + getOptionsStr + ").then");
  
  // 2. For GET queries with normal strings (no options object yet)
  content = content.replace(/fetch\('([^']+)'\)/g, "fetch('$1'" + getOptionsStr + ")");
  content = content.replace(/fetch\('([^']+)'\)\.then/g, "fetch('$1'" + getOptionsStr + ").then");

  // 3. For POST/PATCH with existing options object
  // Find cases where it uses headers object directly
  content = content.replace(/headers:\s*\{\s*'Content-Type':\s*'application\/json'\s*\}/g, "headers: { 'Content-Type': 'application/json', 'x-salon-id': 'PASTE_YOUR_UUID_HERE' }");
  
  if (content !== original) {
    fs.writeFileSync(filePath, content);
    console.log(`Updated ${path.basename(filePath)}`);
  }
}

const files = fs.readdirSync(srcDir).filter(f => f.endsWith('.jsx'));
for (const file of files) {
  replaceInFile(path.join(srcDir, file));
}
