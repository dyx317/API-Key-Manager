# API Key Manager

一个简单易用的本地API Key管理工具，基于Electron开发，安全地存储和管理您的API密钥。

## 功能特性

- ✨ 安全存储：使用本地加密存储API Key
- 🔍 搜索功能：快速搜索和查找API Key
- 📝 管理功能：添加、编辑、删除API Key
- 🎨 美观界面：现代化的用户界面设计
- 📊 统计信息：实时显示API Key数量

## 系统要求

- Windows 10 或更高版本
- Node.js 16.x 或更高版本

## 安装

### 方式一：从源码运行

1. 克隆或下载项目到本地
2. 进入项目目录
3. 安装依赖：

\\\ash
npm install
\\\

4. 启动应用：

\\\ash
npm start
\\\

### 方式二：打包安装

1. 安装依赖：

\\\ash
npm install
\\\

2. 运行打包脚本：

\\\ash
npm run build
\\\

3. 打包完成后，在 \dist\ 目录下找到安装包：
   - \API Key Manager Setup 1.0.0.exe\ - 安装程序
   - \pi-key-manager-electron-1.0.0-x64.nsis.7z\ - 压缩包

4. 运行安装程序安装应用

## 使用说明

### 添加API Key

1. 点击"添加API Key"按钮
2. 填写名称、API Key和描述
3. 点击"保存"按钮

### 查看API Key

所有已保存的API Key会显示在主界面，API Key会自动掩码显示。

### 搜索API Key

在搜索框中输入关键词，可以快速筛选匹配的API Key。

### 编辑API Key

点击API Key卡片上的"编辑"按钮，可以修改名称、API Key或描述。

### 删除API Key

点击API Key卡片上的"删除"按钮，确认后即可删除。

## 技术栈

- **Electron** - 桌面应用框架
- **electron-store** - 本地数据存储
- **Node.js** - 后端运行环境
- **HTML/CSS/JavaScript** - 前端界面

## 安全性说明

- API Key仅存储在本地，不会上传到任何服务器
- 使用系统默认的加密方式存储数据
- 建议妥善保管您的API Key，不要分享给他人

## 开发

### 开发环境搭建

\\\ash
# 安装依赖
npm install

# 启动开发模式（带开发者工具）
npm start -- --dev
\\\

### 打包应用

\\\ash
npm run build
\\\

## 项目结构

\\\
api-key-manager-electron/
├── main.js              # Electron 主进程
├── index.html           # 应用界面
├── package.json         # 项目配置
├── start.bat            # 启动脚本
├── build.bat            # 打包脚本
├── README.md            # 说明文档
└── dist/                # 打包输出
    ├── API Key Manager Setup 1.0.0.exe
    ├── api-key-manager-electron-1.0.0-x64.nsis.7z
    └── win-unpacked/    # 未打包版本
\\\

## 许可证

MIT

## 贡献

欢迎提交Issue和Pull Request！
