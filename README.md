# Keynest · API Key Manager

一个面向开发者的本地 API Key 管理桌面应用。使用 Electron 构建，以供应商卡片作为主要入口，支持密钥的加密存储、搜索筛选、临时显示、复制、导入和导出。

## 功能

- 供应商卡片总览与快速访问
- API Key 新增、编辑、停用和删除
- 按名称、用途、备注、状态和环境筛选
- 密钥默认遮罩，主动显示后自动恢复
- 复制后按设置尝试清理剪贴板
- 本地活动记录，不包含密钥内容
- 加密备份导入和导出
- 旧版明文数据首次启动自动迁移

## 安全模型

- 密钥通过 Electron `safeStorage` 调用操作系统安全能力加密后保存。
- 渲染进程关闭 Node.js 集成，并通过隔离的 `preload.js` 调用受限 IPC 接口。
- 明文密钥不会写入活动记录、日志或备份文件。
- 密钥仅在用户主动显示、复制或编辑时临时解密。

`safeStorage` 的保护能力取决于当前操作系统和用户账户。本应用当前不提供独立主密码，也不提供云同步。

## 环境要求

- Windows 10 或 Windows 11
- Node.js 18 或更高版本
- npm

## 开发

```bash
npm install
npm start
```

运行自动化测试：

```bash
npm test
node test-app.js
```

生成 Windows 安装包：

```bash
npm run build
```

构建产物位于 `dist` 目录。

## 使用流程

1. 在总览页选择供应商，或点击“添加密钥”。
2. 填写名称、API Key、环境、用途、状态和备注。
3. 在供应商详情或“全部密钥”中搜索和筛选。
4. 使用显示按钮短暂查看密钥，或使用复制按钮写入剪贴板。
5. 在设置中调整显示时长和剪贴板清理时间。

## 加密备份

工具栏中的导入和导出按钮用于备份。备份包含版本信息、供应商元数据、设置和加密后的凭据，不包含明文 API Key。导入前会完整校验格式；无效文件不会覆盖现有数据。遇到重复记录时，应用会要求确认是否覆盖。

由于 `safeStorage` 使用操作系统安全能力，加密备份主要用于同一操作系统用户环境下恢复，不应视为跨设备通用密码文件。

## 项目结构

```text
main.js                    Electron 主进程与服务组装
preload.js                 隔离的渲染进程 API
src/main/contracts.js      数据契约与导入校验
src/main/security.js       safeStorage 适配器
src/main/key-store.js      加密存储、迁移和活动记录
src/main/ipc.js            IPC 处理与原生对话框
src/renderer/index.html    应用界面结构
src/renderer/styles.css    Provider Gallery 视觉系统
src/renderer/app.js        页面状态和交互
tests/                     Node.js 自动化测试
```

## 数据迁移

旧版本中的 `apiKeys` 明文记录会在首次启动时验证并转换为加密记录。只有完整迁移成功后才会更新数据版本；迁移失败时不会用不完整数据覆盖原记录。

## License

MIT
