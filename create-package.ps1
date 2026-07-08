Write-Host 'Creating package.json...'

\ = @'
{
  "name": "api-key-manager-electron",
  "version": "1.0.0",
  "description": "API Key Manager - 本地安全存储和管理API密钥的桌面应用",
  "main": "main.js",
  "scripts": {
    "start": "electron .",
    "build": "node build.js"
  },
  "keywords": [
    "api-key",
    "manager",
    "electron",
    "security"
  ],
  "author": "",
  "license": "MIT",
  "devDependencies": {
    "electron": "^28.0.0",
    "electron-builder": "^24.9.1"
  },
  "build": {
    "appId": "com.apikey.manager",
    "productName": "API Key Manager",
    "directories": {
      "output": "dist"
    },
    "files": [
      "**/*",
      "!**/*.map",
      "!**/*.ts"
    ],
    "win": {
      "target": [
        {
          "target": "nsis",
          "arch": ["x64"]
        }
      ],
      "icon": "assets/icon.ico"
    },
    "nsis": {
      "oneClick": false,
      "allowToChangeInstallationDirectory": true,
      "createDesktopShortcut": true,
      "createStartMenuShortcut": true,
      "shortcutName": "API Key Manager"
    }
  }
}
'@

[System.IO.File]::WriteAllText('package.json', \, [System.Text.Encoding]::UTF8)
Write-Host 'package.json created successfully!'
