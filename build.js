const builder = require('electron-builder');

builder.build().then(() => {
  console.log('打包完成，输出目录：dist');
}).catch(error => {
  console.error('打包失败：', error);
  process.exit(1);
});
