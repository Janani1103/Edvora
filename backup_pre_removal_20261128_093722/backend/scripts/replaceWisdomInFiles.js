import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const targetDirs = [
  path.resolve(__dirname, '../../frontendAdmin/src'),
  path.resolve(__dirname, '../../frontendAdmin/index.html'),
  path.resolve(__dirname, '../../frontend/src'),
  path.resolve(__dirname, '../../frontend/index.html')
];

const extensions = ['.js', '.jsx', '.css', '.html', '.json'];

function replaceInString(str) {
  let res = str;
  // Specific phrases first
  res = res.replace(/Wisdom Institute of Higher Education/gi, (m) => m === m.toUpperCase() ? 'EDUCO INSTITUTE OF HIGHER EDUCATION' : 'Educo Institute of Higher Education');
  res = res.replace(/Wisdom Institute/gi, (m) => m === m.toUpperCase() ? 'EDUCO INSTITUTE' : 'Educo Institute');
  res = res.replace(/Wisdom LMS/gi, (m) => m === m.toUpperCase() ? 'EDUCO LMS' : 'Educo LMS');
  res = res.replace(/Wisdom Admin/gi, (m) => m === m.toUpperCase() ? 'EDUCO ADMIN' : 'Educo Admin');
  res = res.replace(/Wisdom User/gi, (m) => m === m.toUpperCase() ? 'EDUCO USER' : 'Educo User');
  res = res.replace(/Wisdom Lecturer/gi, (m) => m === m.toUpperCase() ? 'EDUCO LECTURER' : 'Educo Lecturer');
  res = res.replace(/wisdominstitute\.lk/gi, 'educoinstitute.lk');
  res = res.replace(/wisdom\.lk/gi, 'educo.lk');
  
  // Generic case-preserving replacements
  res = res.replace(/WISDOM/g, 'EDUCO');
  res = res.replace(/Wisdom/g, 'Educo');
  res = res.replace(/wisdom/g, 'educo');
  return res;
}

let changedCount = 0;

function processFile(filePath) {
  try {
    const content = fs.readFileSync(filePath, 'utf8');
    if (/wisdom/i.test(content)) {
      const newContent = replaceInString(content);
      if (newContent !== content) {
        fs.writeFileSync(filePath, newContent, 'utf8');
        console.log(`Updated: ${filePath}`);
        changedCount++;
      }
    }
  } catch (err) {
    console.error(`Error processing ${filePath}:`, err.message);
  }
}

function walkDir(dir) {
  if (fs.statSync(dir).isFile()) {
    processFile(dir);
    return;
  }
  const files = fs.readdirSync(dir);
  for (const file of files) {
    const fullPath = path.join(dir, file);
    const stat = fs.statSync(fullPath);
    if (stat.isDirectory()) {
      if (file !== 'node_modules' && file !== '.git' && file !== 'dist') {
        walkDir(fullPath);
      }
    } else {
      const ext = path.extname(file).toLowerCase();
      if (extensions.includes(ext)) {
        processFile(fullPath);
      }
    }
  }
}

for (const target of targetDirs) {
  if (fs.existsSync(target)) {
    walkDir(target);
  }
}

console.log(`Replacement complete! Total files updated: ${changedCount}`);
