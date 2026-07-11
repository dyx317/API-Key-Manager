const fs = require('fs');
const path = require('path');

const checks = [];
function check(name, condition) {
  checks.push({ name, condition: Boolean(condition) });
  console.log(`${condition ? 'PASS' : 'FAIL'} ${name}`);
}

const requiredFiles = [
  'main.js', 'preload.js', 'src/main/key-store.js', 'src/main/security.js',
  'src/main/ipc.js', 'src/renderer/index.html', 'src/renderer/styles.css', 'src/renderer/app.js'
];
requiredFiles.forEach(file => check(`存在 ${file}`, fs.existsSync(path.join(__dirname, file))));

const main = fs.readFileSync(path.join(__dirname, 'main.js'), 'utf8');
const preload = fs.readFileSync(path.join(__dirname, 'preload.js'), 'utf8');
const renderer = fs.readFileSync(path.join(__dirname, 'src/renderer/app.js'), 'utf8');
const html = fs.readFileSync(path.join(__dirname, 'src/renderer/index.html'), 'utf8');
const packageJson = require('./package.json');

check('主窗口关闭 Node 集成', /nodeIntegration:\s*false/.test(main));
check('主窗口启用上下文隔离', /contextIsolation:\s*true/.test(main));
check('主窗口使用 preload', /preload:\s*path\.join/.test(main));
check('preload 使用 contextBridge', /contextBridge\.exposeInMainWorld/.test(preload));
check('渲染进程不使用 require', !/\brequire\s*\(/.test(renderer));
check('界面使用 UTF-8', /charset="UTF-8"/.test(html));
check('界面包含内容安全策略', /Content-Security-Policy/.test(html));
check('测试脚本已配置', packageJson.scripts?.test === 'node --test tests/*.test.js');

const failed = checks.filter(item => !item.condition);
console.log(`\n${checks.length - failed.length}/${checks.length} checks passed`);
if (failed.length) process.exit(1);
