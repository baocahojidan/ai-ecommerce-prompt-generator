const { Readable } = require("node:stream");
const handler = require("../api/generate");

async function run() {
  const payload = {
    productType: "女士真皮托特包",
    country: "美国",
    style: "高级极简，黑白配色",
    productImage: {
      name: "bag.png",
      dataUrl: "data:image/png;base64,iVBORw0KGgo=",
    },
  };

  const req = Readable.from([JSON.stringify(payload)]);
  req.method = "POST";
  req.url = "/api/generate";
  req.headers = { "content-type": "application/json", "x-openai-mock": "true" };

  const response = await callHandler(req);
  const body = JSON.parse(response.body);

  assert(response.statusCode === 200, `Expected 200, got ${response.statusCode}`);
  assert(body.source === "mock", "Expected mock response source");
  assert(Array.isArray(body.results), "Expected results array");
  assert(body.results.length === 6, `Expected 6 results, got ${body.results.length}`);
  assert(body.results.some((item) => item.label === "尺寸图 Prompt"), "Expected size chart prompt");
  assert(body.productAnalysis.includes("女士真皮托特包"), "Expected product analysis to include product type");

  console.log("API test passed: /api/generate returned 6 prompt outputs.");
}

function callHandler(req) {
  return new Promise((resolve) => {
    const chunks = [];
    const res = {
      statusCode: 200,
      headers: {},
      setHeader(name, value) {
        this.headers[name.toLowerCase()] = value;
      },
      end(chunk) {
        if (chunk) chunks.push(Buffer.from(chunk));
        resolve({
          statusCode: this.statusCode,
          headers: this.headers,
          body: Buffer.concat(chunks).toString("utf8"),
        });
      },
    };

    handler(req, res);
  });
}

function assert(condition, message) {
  if (!condition) throw new Error(message);
}

run().catch((error) => {
  console.error(error);
  process.exit(1);
});
