const fs = require('fs');
const path = require('path');

function walk(dir) {
  let results = [];
  const list = fs.readdirSync(dir);
  list.forEach(function(file) {
    file = path.join(dir, file);
    const stat = fs.statSync(file);
    if (stat && stat.isDirectory()) { 
      results = results.concat(walk(file));
    } else { 
      if (file.endsWith('.jsx')) results.push(file);
    }
  });
  return results;
}

const files = walk('./src/pages');
let count = 0;

files.forEach(file => {
  const content = fs.readFileSync(file, 'utf8');
  if (content.includes("color: 'var(--border-strong)'")) {
    const newContent = content.replace(/color:\s*'var\(--border-strong\)'/g, "color: 'var(--text-muted)'");
    fs.writeFileSync(file, newContent);
    count++;
    console.log(`Updated ${file}`);
  }
});

console.log(`Finished updating ${count} files.`);
