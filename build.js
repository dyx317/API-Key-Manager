const builder = require('electron-builder');

builder.build({
  config: {
    appId: 'com.apikey.manager',
    productName: 'API Key Manager',
    directories: {
      output: 'dist'
    },
    files: [
      '**/*',
      '!**/*.map',
      '!**/*.ts'
    ],
    win: {
      target: [
        {
          target: 'nsis',
          arch: ['x64']
        }
      ],
      icon: null,
      sign: null,
      certificateFile: null,
      certificatePassword: null
    },
    nsis: {
      oneClick: false,
      allowToChangeInstallationDirectory: true,
      createDesktopShortcut: true,
      createStartMenuShortcut: true,
      shortcutName: 'API Key Manager'
    }
  }
}).then(() => {
  console.log('✓ 打包完成！');
  console.log('输出目录: dist');
}).catch((error) => {
  console.error('打包失败:', error);
  process.exit(1);
});
