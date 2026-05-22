# AI 电商 Prompt Generator

一个可部署到 Vercel 的 GPT-4.1 电商 Prompt 生成工具。

## 本地开发

本地网络无法访问 OpenAI 时，可以使用 mock 模式验证前端和 `/api/generate` 接口结构。

```bash
OPENAI_MOCK=true npm run serve
```

打开：

```text
http://127.0.0.1:5173/
```

## Vercel 环境变量

线上环境必须在 Vercel 中配置：

```env
OPENAI_API_KEY=sk-your-real-openai-api-key
OPENAI_MOCK=false
```

不要把 `.env.local` 上传到 GitHub 或 Vercel。

## 部署

GitHub 上传与 Vercel 自动部署步骤见：

```text
DEPLOYMENT.md
```

## API

前端会请求：

```text
POST /api/generate
```

请求体：

```json
{
  "productType": "女士真皮托特包",
  "country": "美国",
  "style": "高级极简，黑白配色",
  "productImage": {
    "name": "product.png",
    "dataUrl": "data:image/png;base64,..."
  }
}
```

返回内容包含：

- 产品分析
- 主图 Prompt
- 模特图 Prompt
- 尺寸图 Prompt
- 详情页 Prompt
- TikTok 脚本
- 商品标题
