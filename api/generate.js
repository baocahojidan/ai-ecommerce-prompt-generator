const MODEL = "gpt-4.1";

const OUTPUT_SCHEMA = {
  name: "ecommerce_prompt_pack",
  schema: {
    type: "object",
    additionalProperties: false,
    required: [
      "productAnalysis",
      "mainImagePrompt",
      "modelImagePrompt",
      "sizeChartPrompt",
      "detailPagePrompt",
      "tiktokScript",
      "productTitle",
    ],
    properties: {
      productAnalysis: {
        type: "string",
        description: "Concise product analysis based on the uploaded image and user inputs.",
      },
      mainImagePrompt: { type: "string" },
      modelImagePrompt: { type: "string" },
      sizeChartPrompt: { type: "string" },
      detailPagePrompt: { type: "string" },
      tiktokScript: { type: "string" },
      productTitle: { type: "string" },
    },
  },
  strict: true,
};

const FIELD_LABELS = [
  ["主图 Prompt", "mainImagePrompt"],
  ["模特图 Prompt", "modelImagePrompt"],
  ["尺寸图 Prompt", "sizeChartPrompt"],
  ["详情页 Prompt", "detailPagePrompt"],
  ["TikTok 脚本", "tiktokScript"],
  ["商品标题", "productTitle"],
];

module.exports = async function handler(req, res) {
  if (req.method !== "POST") {
    return sendJson(res, 405, { error: "Method not allowed" });
  }

  try {
    const env = getEnv();
    const body = await readJsonBody(req);
    const productType = cleanText(body.productType);
    const country = cleanText(body.country);
    const style = cleanText(body.style);
    const image = normalizeImage(body.productImage);

    if (!productType || !country || !style) {
      return sendJson(res, 400, { error: "产品类型、国家和风格都是必填项。" });
    }

    const isVercelRuntime = env.VERCEL === "1" || env.VERCEL === "true";
    const requestWantsMock = req.headers?.["x-openai-mock"] === "true";

    if (env.OPENAI_MOCK === "true" || (!isVercelRuntime && requestWantsMock)) {
      return sendJson(res, 200, buildResponse(buildMockResult({ productType, country, style, image }), "mock"));
    }

    if (!env.OPENAI_API_KEY) {
      return sendJson(res, 500, {
        error: "服务端未配置 OPENAI_API_KEY。请在本地 .env 或 Vercel Environment Variables 中配置。",
      });
    }

    const result = await generateWithOpenAI({ productType, country, style, image, apiKey: env.OPENAI_API_KEY });
    return sendJson(res, 200, buildResponse(result, "openai"));
  } catch (error) {
    const message = error instanceof Error ? error.message : "未知错误";
    return sendJson(res, 500, { error: message });
  }
};

async function generateWithOpenAI({ productType, country, style, image, apiKey }) {
  const { default: OpenAI } = await import("openai");
  const client = new OpenAI({ apiKey, timeout: 60_000 });

  const userContent = [
    {
      type: "text",
      text: [
        "请分析上传的产品图片，并为电商营销生成一套中文内容。",
        `产品类型：${productType}`,
        `目标国家：${country}`,
        `用户指定风格：${style}`,
        "整体视觉方向：高级极简、黑白配色、类似 ChatGPT UI 的干净克制质感。",
        "输出必须可直接用于图片生成、详情页制作、短视频脚本和电商标题。",
        "不要编造无法从图片或用户输入判断的品牌、认证、参数和功效。",
      ].join("\n"),
    },
  ];

  if (image?.dataUrl) {
    userContent.push({
      type: "image_url",
      image_url: {
        url: image.dataUrl,
        detail: "high",
      },
    });
  }

  const completion = await client.chat.completions.create({
    model: MODEL,
    messages: [
      {
        role: "system",
        content:
          "你是资深跨境电商创意总监和 Amazon / TikTok 内容策略师。你擅长从产品图片中提取材质、造型、使用场景和卖点，并输出清晰、可执行、高转化的中文 Prompt 与脚本。",
      },
      {
        role: "user",
        content: userContent,
      },
    ],
    response_format: {
      type: "json_schema",
      json_schema: OUTPUT_SCHEMA,
    },
  });

  const content = completion.choices?.[0]?.message?.content;
  if (!content) {
    throw new Error("OpenAI 未返回内容。");
  }

  return JSON.parse(content);
}

function buildResponse(result, source) {
  return {
    source,
    model: source === "openai" ? MODEL : "mock",
    productAnalysis: result.productAnalysis,
    results: FIELD_LABELS.map(([label, key]) => ({
      label,
      key,
      text: result[key],
    })),
  };
}

function buildMockResult({ productType, country, style, image }) {
  const imageNote = image?.name
    ? `已收到产品图：${image.name}。根据图片识别产品轮廓、材质、颜色与关键卖点。`
    : "未上传产品图，先根据用户输入生成通用电商方向。";

  return {
    productAnalysis: `${imageNote} 产品类型为 ${productType}，目标市场为 ${country}，视觉方向为 ${style}。`,
    mainImagePrompt: `为 ${country} 电商平台生成 ${productType} 主图。参考上传产品图，保持产品结构、材质、颜色与比例一致。风格：${style}，高级极简，黑白配色，纯净背景，柔和阴影，产品占画面 75%-85%，真实商业摄影质感，无文字，无水印。`,
    modelImagePrompt: `生成 ${productType} 模特图，面向 ${country} 消费者。模特自然使用产品，姿态松弛自信，环境干净，光线柔和。风格：${style}，黑白高级极简，突出尺寸、质感、使用场景，不改变产品核心外观。`,
    sizeChartPrompt: `为 ${productType} 生成尺寸图 Prompt。参考产品图片，使用黑白极简信息图风格，清晰展示长宽高、容量、佩戴或使用比例。保留充足留白，线条细腻，标注区域整洁，适合 ${country} 电商详情页。`,
    detailPagePrompt: `为 ${country} Amazon / Shopify 详情页生成 ${productType} A+ 页面视觉 Prompt。模块包括核心卖点 Hero、材质细节、使用场景、尺寸规格、对比优势。风格：${style}，高级黑白极简，信息层级清晰，预留文案区，转化导向。`,
    tiktokScript: `0-3 秒：用 ${country} 用户常见痛点开场，展示 ${productType}。\n4-9 秒：切到产品细节，突出材质、设计和使用便利性。\n10-15 秒：真实场景演示，强调 ${style} 带来的高级感。\n16-20 秒：总结购买理由，加入自然 CTA。字幕简洁，口播自然，画面黑白高级极简。`,
    productTitle: `${productType} for ${country} Market, Minimalist Black and White Premium Style, Elegant Everyday Use, Clean Modern Design`,
  };
}

function cleanText(value) {
  return typeof value === "string" ? value.trim().replace(/\s+/g, " ") : "";
}

function normalizeImage(value) {
  if (!value || typeof value !== "object") return null;

  const name = cleanText(value.name);
  const dataUrl = typeof value.dataUrl === "string" ? value.dataUrl : "";

  if (!dataUrl) return name ? { name } : null;
  if (!dataUrl.startsWith("data:image/")) {
    throw new Error("产品图片必须是 image data URL。");
  }

  return { name, dataUrl };
}

async function readJsonBody(req) {
  if (req.body && typeof req.body === "object") return req.body;
  if (typeof req.body === "string") return JSON.parse(req.body || "{}");

  const chunks = [];
  for await (const chunk of req) chunks.push(chunk);
  const raw = Buffer.concat(chunks.map((chunk) => (Buffer.isBuffer(chunk) ? chunk : Buffer.from(chunk)))).toString("utf8");
  return raw ? JSON.parse(raw) : {};
}

function sendJson(res, status, payload) {
  res.statusCode = status;
  res.setHeader("Content-Type", "application/json; charset=utf-8");
  res.end(JSON.stringify(payload));
}

function getEnv() {
  const env = {
    ...(globalThis.__LOCAL_ENV || {}),
    ...((typeof process !== "undefined" && process.env) || {}),
  };

  if (!env.OPENAI_API_KEY || env.OPENAI_API_KEY.includes("这里替换")) {
    Object.assign(env, readLocalEnvFile());
  }

  return env;
}

function readLocalEnvFile() {
  try {
    const fs = require("node:fs");
    const path = require("node:path");
    const envPath = path.join(process.cwd(), ".env.local");
    if (!fs.existsSync(envPath)) return {};

    return Object.fromEntries(
      fs
        .readFileSync(envPath, "utf8")
        .split(/\r?\n/)
        .map((line) => line.trim())
        .filter((line) => line && !line.startsWith("#") && line.includes("="))
        .map((line) => {
          const index = line.indexOf("=");
          return [line.slice(0, index).trim(), line.slice(index + 1).trim().replace(/^["']|["']$/g, "")];
        }),
    );
  } catch {
    return {};
  }
}
