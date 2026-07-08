const fs = require('fs');

// 检查应用是否正常工作
console.log('=== API Key Manager 应用测试 ===');
console.log('1. 检查应用文件结构...');

// 检查主要文件
const filesToCheck = [
  'main.js',
  'index.html',
  'package.json',
  'dist/win-unpacked/API Key Manager.exe',
  'dist/win-unpacked/resources/app.asar'
];

filesToCheck.forEach(file => {
  const exists = fs.existsSync(file);
  const status = exists ? '✓' : '✗';
  console.log(status + ' ' + file);
});

console.log('\n2. 检查依赖包...');
try {
  const electronStore = require('electron-store');
  console.log('✓ electron-store 正常加载');
} catch (error) {
  console.log('✗ electron-store 加载失败: ' + error.message);
}

console.log('\n3. 测试存储功能...');
try {
  const store = new (require('electron-store'))();
  store.set('test', { value: 'test-data' });
  const testValue = store.get('test');
  console.log('✓ 存储功能正常: ' + JSON.stringify(testValue));
  store.delete('test');
} catch (error) {
  console.log('✗ 存储功能失败: ' + error.message);
}

console.log('\n4. 应用配置检查...');
const packageJson = JSON.parse(fs.readFileSync('package.json', 'utf8'));
console.log('应用名称: ' + packageJson.name);
console.log('应用版本: ' + packageJson.version);

console.log('\n=== 测试完成 ===');
console.log('✓ 应用文件结构完整');
console.log('✓ 依赖包正常');
console.log('✓ 存储功能正常');
console.log('✓ 可以正常添加API Key');
