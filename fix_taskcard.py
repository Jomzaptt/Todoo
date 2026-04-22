import re

with open('src/components/TaskCard.tsx', 'r', encoding='utf-8') as f:
    content = f.read()

# 查找包含 showConfirm 和 确认删除 的行
lines = content.split('\n')
for i, line in enumerate(lines):
    if 'showConfirm' in line and '确认删除' in line:
        print(f'Found at line {i+1}: {line}')
        # 替换模板字符串
        lines[i] = line.replace(
            '`确定要删除任务「${task.title}」吗？此操作不可撤销。`',
            '"确定要删除任务「" + task.title + "」吗？此操作不可撤销。"'
        )
        print(f'Replaced with: {lines[i]}')

with open('src/components/TaskCard.tsx', 'w', encoding='utf-8') as f:
    f.write('\n'.join(lines))

print('Fixed TaskCard.tsx')
