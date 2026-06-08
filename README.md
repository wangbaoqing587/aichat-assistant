# AI 聊天助手

基于 React + TypeScript + Vite 构建的 AI 对话应用，接入智谱 AI API，提供类似微信的聊天体验。

## 功能特性

- 多轮对话，AI 可记住上下文
- 流式输出，AI 回答逐字显示
- Markdown 渲染，代码块支持语法高亮
- 对话历史自动保存到 LocalStorage，刷新页面不丢失
- 一键复制 AI 回答
- 友好的错误提示与加载状态

## 技术栈

- React 19 + TypeScript
- Vite 8
- Tailwind CSS 4
- 智谱 AI Chat Completions API
- react-markdown + react-syntax-highlighter

## 环境要求

- Node.js 18+
- npm 9+（或 pnpm / yarn）

## 快速开始

### 1. 安装依赖

```bash
npm install
```

### 2. 配置环境变量

复制示例配置文件并填入你的 API Key：

```bash
cp .env.example .env
```

编辑 `.env` 文件：

```env
VITE_ZHIPU_API_KEY=your_api_key_here
```

API Key 可在 [智谱 AI 开放平台](https://open.bigmodel.cn/) 获取。

可选配置：

```env
# API 地址（默认值如下，一般无需修改）
VITE_ZHIPU_API_URL=https://open.bigmodel.cn/api/paas/v4/chat/completions

# 模型名称（默认 glm-4-flash）
VITE_ZHIPU_MODEL=glm-4-flash
```

### 3. 启动开发服务器

```bash
npm run dev
```

浏览器访问终端输出的本地地址（通常为 `http://localhost:5173`）。

### 4. 构建生产版本

```bash
npm run build
```

构建产物输出到 `dist/` 目录。本地预览：

```bash
npm run preview
```

## 使用说明

1. 在底部输入框中输入问题，点击「发送」或按 `Enter` 发送消息
2. 按 `Shift + Enter` 可换行
3. AI 回复会以流式方式逐字显示在左侧气泡中
4. 点击 AI 消息下方的「复制」按钮，可复制完整回答
5. 点击顶部「清空对话」可清除当前会话及 LocalStorage 中的历史记录
6. 发送消息期间输入框会禁用，并显示「思考中...」

## 项目结构

```
src/
├── api.ts                    # 智谱 AI API 封装（流式调用）
├── types.ts                  # Message 类型定义
├── components/
│   ├── ChatInterface.tsx     # 聊天主界面
│   └── MarkdownContent.tsx   # Markdown 渲染与代码高亮
├── utils/
│   ├── storage.ts            # LocalStorage 读写
│   └── errorMessage.ts       # 友好错误提示
├── constants/
│   └── storage.ts            # 存储键名
├── App.tsx
└── main.tsx
```

## 可用脚本

| 命令 | 说明 |
|------|------|
| `npm run dev` | 启动开发服务器 |
| `npm run build` | 构建生产版本 |
| `npm run preview` | 预览构建结果 |
| `npm run lint` | 运行 ESLint 检查 |

## 注意事项

- 请勿将 `.env` 文件或 API Key 提交到版本控制系统
- 对话数据保存在浏览器 LocalStorage 中，清除浏览器数据会导致历史记录丢失
- 如遇 API 调用失败，请检查网络连接和 API Key 是否有效
