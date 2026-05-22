# GitHub + Vercel 部署指南

本项目是一个可部署到 Vercel 的 AI 电商 Prompt Generator。

## 项目结构

```text
.
├─ api/
│  └─ generate.js          # Vercel Serverless API: /api/generate
├─ tests/
│  └─ api-generate.test.js # 本地 mock API 测试
├─ index.html              # 前端页面
├─ styles.css              # 黑白高级 UI 样式
├─ script.js               # 前端交互，调用 /api/generate
├─ server.js               # 本地预览服务
├─ package.json            # Node/Vercel 依赖配置
├─ vercel.json             # Vercel 路由与函数配置
├─ .env.example            # 环境变量示例
├─ .gitignore              # Git 忽略规则
├─ .vercelignore           # Vercel 忽略规则
└─ README.md
```

## 不要上传的文件

这些文件或目录已经被 `.gitignore` / `.vercelignore` 忽略：

```text
.env
.env.local
.env.*.local
node_modules/
.vercel/
```

`.env.local` 里有真实 API Key，必须只保留在本机或 Vercel 环境变量中。

## 1. 创建 GitHub 仓库

1. 打开 https://github.com
2. 登录你的账号
3. 点击右上角 `+`
4. 选择 `New repository`
5. Repository name 填：

```text
ai-ecommerce-prompt-generator
```

6. 选择 `Public` 或 `Private`
7. 不要勾选 `Add a README file`
8. 不要勾选 `.gitignore`
9. 不要添加 License
10. 点击 `Create repository`

## 2. 上传项目到 GitHub

在项目文件夹中打开终端：

```bash
cd C:\Users\Administrator\Documents\Codex\2026-05-21\ai-prompt-generator-1-2-3
```

初始化 Git：

```bash
git init
git add .
git commit -m "Initial commit"
```

连接你的 GitHub 仓库：

```bash
git branch -M main
git remote add origin https://github.com/YOUR_USERNAME/ai-ecommerce-prompt-generator.git
git push -u origin main
```

把 `YOUR_USERNAME` 替换成你的 GitHub 用户名。

## 3. 连接 Vercel

1. 打开 https://vercel.com
2. 使用 GitHub 登录
3. 点击 `Add New...`
4. 选择 `Project`
5. 找到刚才的 GitHub 仓库
6. 点击 `Import`
7. Framework Preset 保持 `Other`
8. Build Command 留空或保持默认
9. Output Directory 留空
10. Install Command 使用默认即可

## 4. 添加 Vercel 环境变量

在 Vercel 导入项目页面或项目 Settings 中添加：

```env
OPENAI_API_KEY=你的真实 OpenAI API Key
OPENAI_MOCK=false
```

添加路径：

1. 进入 Vercel 项目
2. 点击 `Settings`
3. 点击 `Environment Variables`
4. 添加 `OPENAI_API_KEY`
5. 粘贴真实 OpenAI API Key
6. Environment 选择 `Production`，建议同时选择 `Preview`
7. 添加 `OPENAI_MOCK`
8. Value 填 `false`
9. Environment 选择 `Production`，建议同时选择 `Preview`
10. 保存

## 5. 自动部署

Vercel 连接 GitHub 后会自动部署：

- 推送到 `main` 分支，会触发 Production 部署
- 创建 Pull Request，会触发 Preview 部署
- 每次修改代码后执行 `git push`，Vercel 会自动重新部署

常用提交命令：

```bash
git add .
git commit -m "Update prompt generator"
git push
```

## 6. 部署后测试

打开 Vercel 生成的网址：

```text
https://your-project.vercel.app
```

在页面中填写产品类型、国家、风格，上传产品图，然后点击 `生成 Prompt`。

也可以直接测试 API：

```bash
curl -X POST https://your-project.vercel.app/api/generate ^
  -H "Content-Type: application/json" ^
  -d "{\"productType\":\"女士真皮托特包\",\"country\":\"美国\",\"style\":\"高级极简，黑白配色\"}"
```

如果 API 返回 6 个结果，说明 Vercel 到 OpenAI 的真实调用成功。
