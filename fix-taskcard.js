const fs = require('fs');

const filePath = 'src/components/TaskCard.tsx';
let content = fs.readFileSync(filePath, 'utf8');

// 替换模板字符串为字符串拼接
const oldStr = '`确定要删除任务「${task.title}」吗？此操作不可撤销。`';
const newStr = '"确定要删除任务「" + task.title + "」吗？此操作不可撤销。"';

if (content.includes(oldStr)) {
  content = content.replace(oldStr, newStr);
  fs.writeFileSync(filePath, content, 'utf8');
  console.log('Fixed TaskCard.tsx');
} else {
  console.log('Pattern not found, trying alternative...');
  // 尝试另一种方式
  const lines = content.split('\n');
  for (let i = 0; i < lines.length; i++) {
    if (lines[i].includes('showConfirm') && lines[i].includes('确认删除')) {
      console.log(`Found at line ${i + 1}: ${lines[i]}`);
      lines[i] = lines[i].replace(/`确定要删除任务「\$\{task\.title\}」吗？此操作不可撤销。`/, '"确定要删除任务「" + task.title + "」吗？此操作不可撤销。"');
    }
  }
  fs.writeFileSync(filePath, lines.join('\n'), 'utf8');
  console.log('Fixed TaskCard.tsx (alternative method)');
}
