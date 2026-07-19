import "dotenv/config";
import express from "express";
import { createServer as createHttpServer } from "node:http";
import { createServer as createViteServer } from "vite";

const app = express();
const port = Number(process.env.PORT || 5173);
const baseUrl = process.env.DEEPSEEK_BASE_URL || "https://api.deepseek.com";
const model = process.env.DEEPSEEK_MODEL || "deepseek-v4-flash";

app.use(express.json({ limit: "64kb" }));

function getApiKey(overrideKey) {
  const key = overrideKey?.trim() || process.env.DEEPSEEK_API_KEY?.trim();
  if (!key || key === "sk-your-key-here") {
    const error = new Error(
      "尚未配置 DEEPSEEK_API_KEY，请先创建 .env 文件。\n",
    );
    error.status = 503;
    throw error;
  }
  return key;
}

function getBaseUrl(overrideUrl) {
  const value = (overrideUrl || baseUrl).trim().replace(/\/$/, "");
  let parsed;
  try {
    parsed = new URL(value);
  } catch {
    const error = new Error("请求地址不是有效的网址。\n");
    error.status = 400;
    throw error;
  }
  const localHttp =
    parsed.protocol === "http:" &&
    ["localhost", "127.0.0.1"].includes(parsed.hostname);
  if (parsed.protocol !== "https:" && !localHttp) {
    const error = new Error(
      "请求地址必须使用 HTTPS；本地 localhost 可使用 HTTP。\n",
    );
    error.status = 400;
    throw error;
  }
  if (parsed.username || parsed.password) {
    const error = new Error("请求地址不能包含用户名或密码。\n");
    error.status = 400;
    throw error;
  }
  return value;
}

async function callDeepSeek(messages, options = {}) {
  const config = options.config || {};
  const requestBaseUrl = getBaseUrl(config.baseUrl);
  const configuredBaseUrl = getBaseUrl(baseUrl);
  if (requestBaseUrl !== configuredBaseUrl && !config.apiKey?.trim()) {
    const error = new Error(
      "使用自定义请求地址时必须同时填写 API Key，以免服务端密钥被发送到其他地址。\n",
    );
    error.status = 400;
    throw error;
  }
  const requestModel = config.model?.trim() || model;
  const response = await fetch(`${requestBaseUrl}/chat/completions`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${getApiKey(config.apiKey)}`,
    },
    body: JSON.stringify({
      model: requestModel,
      messages,
      stream: false,
      thinking: { type: options.thinking ? "enabled" : "disabled" },
      ...(options.thinking ? { reasoning_effort: "high" } : {}),
      max_tokens: options.maxTokens || 1600,
      ...(options.json ? { response_format: { type: "json_object" } } : {}),
    }),
  });

  const data = await response.json().catch(() => ({}));
  if (!response.ok) {
    const error = new Error(
      data?.error?.message || `DeepSeek 请求失败（HTTP ${response.status}）`,
    );
    error.status = response.status;
    throw error;
  }

  return data;
}

function sendApiError(res, error) {
  const status = Number(error.status) || 500;
  res.status(status).json({
    ok: false,
    error: error.message || "连接 DeepSeek 时发生未知错误。",
  });
}

app.get("/api/deepseek/status", (_req, res) => {
  const configured = Boolean(
    process.env.DEEPSEEK_API_KEY &&
    process.env.DEEPSEEK_API_KEY !== "sk-your-key-here",
  );
  res.json({ configured, model, baseUrl });
});

app.post("/api/deepseek/test", async (_req, res) => {
  const startedAt = Date.now();
  try {
    const data = await callDeepSeek(
      [
        {
          role: "system",
          content: "你是连接测试助手，只回答：连接成功。",
        },
        { role: "user", content: "测试连接" },
      ],
      { maxTokens: 24, config: _req.body?.config },
    );

    res.json({
      ok: true,
      model: data.model || model,
      latencyMs: Date.now() - startedAt,
      message: data.choices?.[0]?.message?.content || "连接成功",
    });
  } catch (error) {
    res.json({
      ok: false,
      error: error.message || "连接 DeepSeek 时发生未知错误。",
    });
  }
});

const questionSchema = {
  questions: [
    {
      id: "stable-short-id",
      category: "基本情况",
      type: "single | multiple | text | number",
      title: "一个具体、自然、可回答的问题",
      hint: "解释为什么需要知道这个信息",
      required: true,
      allowCustom: true,
      placeholder: "仅 text 或 number 类型需要",
      unit: "仅 number 类型可选，例如 kg",
      options: [{ id: "option-a", label: "选项标题", description: "简短说明" }],
    },
  ],
};

function normalizeQuestionCount(value) {
  const count = Number(value) || 30;
  return Math.min(50, Math.max(20, count));
}

function parseQuestionResponse(data, expectedCount) {
  const content = data.choices?.[0]?.message?.content;
  const parsed = JSON.parse(content);
  if (!Array.isArray(parsed.questions)) {
    throw new SyntaxError("questions 字段不存在");
  }
  const seen = new Set();
  const questions = parsed.questions
    .filter((item) => item && typeof item.title === "string")
    .map((item, index) => {
      const rawId = String(item.id || `question-${index + 1}`)
        .toLowerCase()
        .replace(/[^a-z0-9-_]/g, "-");
      const id = seen.has(rawId) ? `${rawId}-${index + 1}` : rawId;
      seen.add(id);
      const type = ["single", "multiple", "text", "number"].includes(item.type)
        ? item.type
        : "text";
      const options = Array.isArray(item.options)
        ? item.options.slice(0, 8).map((option, optionIndex) => ({
            id: String(option.id || `option-${optionIndex + 1}`),
            label: String(option.label || `选项 ${optionIndex + 1}`),
            description: String(option.description || ""),
          }))
        : [];
      return {
        id,
        category: String(item.category || "进一步了解"),
        type,
        title: item.title.trim(),
        hint: String(item.hint || "这会帮助 AI 给出更贴合你的建议。"),
        required: item.required !== false,
        allowCustom: Boolean(item.allowCustom),
        placeholder: String(item.placeholder || "请输入你的回答"),
        unit: String(item.unit || ""),
        options,
      };
    })
    .filter((item) => {
      if (["single", "multiple"].includes(item.type)) {
        return item.options.length >= 2;
      }
      return true;
    });

  if (questions.length < expectedCount) {
    throw new SyntaxError(
      `模型只返回了 ${questions.length} 个有效问题，少于要求的 ${expectedCount} 个`,
    );
  }
  return questions.slice(0, expectedCount);
}

function questionSystemPrompt(count, refreshMode = false) {
  return `你是一位善于澄清需求的中文顾问。先认真分析用户真正需要解决的问题，再生成${count}个高度量身定制的访谈问题。问题必须直接服务于最终方案，不能套用固定商业问卷。

如果用户说“我想吃点健康的”，你应自然询问年龄、身高体重、健康目标、过敏和禁忌、已有疾病、运动量、作息、用餐时间、烹饪条件、预算、口味、常吃食物、无法接受的食物等；其他主题应使用同等程度的领域适配。

混合使用四种题型：single 单选、multiple 多选、text 自由填写、number 数字填写。单选和多选提供 3–7 个不重叠的具体选项，部分题目 allowCustom=true 允许“其他/自己填写”。不要索取姓名、手机号、精确住址等无关隐私。健康、法律、财务等高风险主题要询问必要边界，但不得做诊断或保证结果。

${refreshMode ? "这是换题请求。新问题不得重复当前问题，必须参考已有回答，补足仍缺少的信息。" : "问题顺序应从容易回答的基本情况开始，逐渐深入目标、偏好、约束、资源、风险和成功标准。"}

只输出合法 JSON，不要 Markdown，不要解释。严格使用这个结构：${JSON.stringify(questionSchema)}`;
}

app.post("/api/deepseek/questions", async (req, res) => {
  const { idea, count: requestedCount, config } = req.body || {};
  const count = normalizeQuestionCount(requestedCount);
  if (!idea || typeof idea !== "string" || idea.trim().length < 2) {
    return res
      .status(400)
      .json({ ok: false, error: "请先写下一句完整的想法。" });
  }

  try {
    const data = await callDeepSeek(
      [
        { role: "system", content: questionSystemPrompt(count) },
        {
          role: "user",
          content: `用户的原始想法：${idea.trim()}\n请生成 ${count} 个问题。`,
        },
      ],
      { json: true, thinking: true, maxTokens: 7000, config },
    );
    const questions = parseQuestionResponse(data, count);
    res.json({
      ok: true,
      model: data.model || model,
      questions,
      reasoningSeconds: null,
      usage: data.usage,
    });
  } catch (error) {
    if (error instanceof SyntaxError) {
      error.message = "DeepSeek 返回的问题格式无法解析，请换一批重试。";
      error.status = 502;
    }
    sendApiError(res, error);
  }
});

app.post("/api/deepseek/questions/refresh", async (req, res) => {
  const {
    idea,
    answers,
    currentQuestions,
    count: rawCount,
    config,
  } = req.body || {};
  const count = Math.min(8, Math.max(1, Number(rawCount) || 5));
  try {
    const data = await callDeepSeek(
      [
        { role: "system", content: questionSystemPrompt(count, true) },
        {
          role: "user",
          content: `原始想法：${String(idea || "").trim()}\n\n已有回答：\n${JSON.stringify(
            answers || [],
          )}\n\n不要重复这些问题：\n${JSON.stringify(
            currentQuestions || [],
          )}\n\n请生成 ${count} 个新的替换问题。`,
        },
      ],
      { json: true, thinking: true, maxTokens: 2600, config },
    );
    const questions = parseQuestionResponse(data, count);
    res.json({
      ok: true,
      model: data.model || model,
      questions,
      usage: data.usage,
    });
  } catch (error) {
    if (error instanceof SyntaxError) {
      error.message = "DeepSeek 返回的换题结果无法解析，请重试。";
      error.status = 502;
    }
    sendApiError(res, error);
  }
});

const planModuleTypes = new Set([
  "prose",
  "path",
  "timeline",
  "rhythm",
  "matrix",
  "checklist",
  "if_then",
  "milestones",
  "metrics",
  "risk_table",
]);

const planModuleCatalog = {
  prose: "判断、背景或原则；使用 paragraphs 与 bullets",
  path: "因果、验证或依赖路径；使用 nodes",
  timeline: "按先后发生的行动；使用 items",
  rhythm: "一天或一周的重复节奏；使用 items，可使用 branches",
  matrix: "范围、比较或优先级矩阵；使用 columns 与 rows.cells",
  checklist: "按组归类的可勾选事项；使用 groups.items",
  if_then: "情境触发与应对规则；使用 rows.trigger/response/example",
  milestones: "有明确周期和完成标准的阶段；使用 items",
  metrics: "衡量是否有效的指标；使用 items.target/method",
  risk_table: "风险触发器、预防和应对；使用 rows",
};

const planSchemaExample = {
  schemaVersion: 1,
  planType:
    "health_routine | product_validation | learning | event | decision | workflow | travel | open",
  layout: "protocol | experiment | roadmap | decision | playbook | journey",
  title: "针对用户的具体方案标题",
  subtitle: "一句话说明方案适用场景",
  thesis: "有立场、能直接指导行动的核心判断",
  evidence: [
    {
      answerId: "question-id",
      label: "回答 04",
      quote: "用户回答的简短原文",
      impact: "它如何改变了方案",
    },
  ],
  immediateAction: {
    title: "今天先做什么",
    detail: "具体动作",
    duration: "15 分钟",
    completion: "可判断的完成标准",
  },
  modules: [
    {
      id: "stable-module-id",
      type: "path | timeline | rhythm | matrix | checklist | if_then | milestones | metrics | risk_table | prose",
      title: "领域化标题",
      intro: "为什么需要这一部分",
      width: "normal | wide",
      paragraphs: ["prose 专用"],
      bullets: ["prose 专用"],
      nodes: [{ title: "path 节点", detail: "说明", state: "current" }],
      items: [
        {
          label: "时间或阶段",
          title: "动作",
          detail: "完成方式",
          target: "可选目标",
          method: "可选衡量方式",
        },
      ],
      branches: [{ label: "分支名称", detail: "分支策略" }],
      columns: ["必须有", "稍后再做", "暂时不做"],
      rows: [
        {
          label: "行标题",
          cells: ["列内容一", "列内容二", "列内容三"],
          trigger: "触发情境",
          response: "具体应对",
          example: "可选示例",
          prevention: "可选预防",
        },
      ],
      groups: [{ title: "分组", items: ["事项一", "事项二"] }],
    },
  ],
  followUps: [
    { label: "生成 7 天菜单", prompt: "基于当前方案继续生成 7 天菜单" },
  ],
  disclaimer: "必要时提供健康、法律或财务边界提示",
};

function cleanText(value, fallback = "", maxLength = 500) {
  return String(value ?? fallback)
    .trim()
    .slice(0, maxLength);
}

function cleanStringArray(value, maxItems = 12, maxLength = 260) {
  return Array.isArray(value)
    ? value
        .map((item) => cleanText(item, "", maxLength))
        .filter(Boolean)
        .slice(0, maxItems)
    : [];
}

function cleanPlanModule(module, index) {
  if (!module || !planModuleTypes.has(module.type)) return null;
  const id = cleanText(module.id || `module-${index + 1}`, "", 80)
    .toLowerCase()
    .replace(/[^a-z0-9-_]/g, "-");
  const items = Array.isArray(module.items)
    ? module.items.slice(0, 16).map((item) => ({
        label: cleanText(item?.label, "", 80),
        title: cleanText(item?.title, "", 140),
        detail: cleanText(item?.detail, "", 360),
        target: cleanText(item?.target, "", 120),
        method: cleanText(item?.method, "", 180),
      }))
    : [];
  const rows = Array.isArray(module.rows)
    ? module.rows.slice(0, 16).map((row) => ({
        label: cleanText(row?.label, "", 120),
        cells: cleanStringArray(row?.cells, 6, 220),
        trigger: cleanText(row?.trigger, "", 160),
        response: cleanText(row?.response, "", 260),
        example: cleanText(row?.example, "", 180),
        prevention: cleanText(row?.prevention, "", 220),
      }))
    : [];
  const nodes = Array.isArray(module.nodes)
    ? module.nodes.slice(0, 12).map((node) => ({
        title: cleanText(node?.title, "", 120),
        detail: cleanText(node?.detail, "", 260),
        state: ["done", "current", "future", "decision"].includes(node?.state)
          ? node.state
          : "future",
      }))
    : [];
  const groups = Array.isArray(module.groups)
    ? module.groups.slice(0, 8).map((group) => ({
        title: cleanText(group?.title, "", 100),
        items: cleanStringArray(group?.items, 14, 180),
      }))
    : [];
  const branches = Array.isArray(module.branches)
    ? module.branches.slice(0, 6).map((branch) => ({
        label: cleanText(branch?.label, "", 100),
        detail: cleanText(branch?.detail, "", 220),
      }))
    : [];
  return {
    id: id || `module-${index + 1}`,
    type: module.type,
    title: cleanText(module.title, "方案模块", 140),
    intro: cleanText(module.intro, "", 320),
    width: module.width === "wide" ? "wide" : "normal",
    paragraphs: cleanStringArray(module.paragraphs, 8, 600),
    bullets: cleanStringArray(module.bullets, 16, 280),
    columns: cleanStringArray(module.columns, 6, 100),
    items,
    rows,
    nodes,
    groups,
    branches,
  };
}

function parsePlanResponse(data) {
  const content = data.choices?.[0]?.message?.content;
  const parsed = JSON.parse(content);
  const modules = Array.isArray(parsed.modules)
    ? parsed.modules.map(cleanPlanModule).filter(Boolean).slice(0, 9)
    : [];
  if (modules.length < 5) {
    throw new SyntaxError("方案模块少于 5 个");
  }
  const seen = new Set();
  modules.forEach((module, index) => {
    if (seen.has(module.id)) module.id = `${module.id}-${index + 1}`;
    seen.add(module.id);
  });
  const evidence = Array.isArray(parsed.evidence)
    ? parsed.evidence.slice(0, 6).map((item, index) => ({
        answerId: cleanText(item?.answerId, `answer-${index + 1}`, 100),
        label: cleanText(item?.label, `回答 ${index + 1}`, 80),
        quote: cleanText(item?.quote, "", 220),
        impact: cleanText(item?.impact, "", 260),
      }))
    : [];
  const immediateAction = parsed.immediateAction || {};
  const followUps = Array.isArray(parsed.followUps)
    ? parsed.followUps.slice(0, 6).map((item) => ({
        label: cleanText(item?.label, "继续完善", 100),
        prompt: cleanText(item?.prompt, "", 300),
      }))
    : [];
  return {
    schemaVersion: 1,
    planType: cleanText(parsed.planType, "open", 60)
      .toLowerCase()
      .replace(/[^a-z0-9-_]/g, "-"),
    layout: cleanText(parsed.layout, "playbook", 60)
      .toLowerCase()
      .replace(/[^a-z0-9-_]/g, "-"),
    title: cleanText(parsed.title, "你的专属方案", 180),
    subtitle: cleanText(parsed.subtitle, "", 260),
    thesis: cleanText(parsed.thesis, "", 600),
    evidence,
    immediateAction: {
      title: cleanText(immediateAction.title, "今天先做", 120),
      detail: cleanText(immediateAction.detail, "", 320),
      duration: cleanText(immediateAction.duration, "", 80),
      completion: cleanText(immediateAction.completion, "", 220),
    },
    modules,
    followUps,
    disclaimer: cleanText(parsed.disclaimer, "", 420),
  };
}

function planSystemPrompt() {
  return `你是一位资深中文方案架构师。根据用户的一句话想法与 20–50 个真实访谈回答，生成一份完整、具体、可执行，并且在信息结构上针对主题自适应的方案。

禁止使用固定的“目标—策略—路线—风险—下一步”模板。先判断 planType 和 layout，再从模块目录中选择真正适合主题的 5–9 个模块。模块目录：${JSON.stringify(planModuleCatalog)}

健康与生活主题优先使用 rhythm、if_then、checklist、timeline；产品与创业主题优先使用 path、matrix、milestones、metrics；活动主题优先使用 timeline、checklist、risk_table；学习主题优先使用 path、rhythm、milestones、metrics；购买或重大决策优先使用 matrix、risk_table、prose。必须根据内容选择，不能机械照抄此推荐。至少使用 3 种不同模块类型，不能所有模块都长成列表或卡片。

核心 thesis 必须有立场并直接指导行动，不复述用户原话。evidence 必须引用用户实际回答并说明它如何改变方案，禁止虚构回答。immediateAction 必须能在今天 15–30 分钟内完成，并提供可判断的完成标准。模块标题必须领域化，例如“忙碌时，不靠意志力”或“MVP 边界”，不要写“核心策略一”。followUps 必须来自当前内容，例如生成七天菜单、采购清单、两周任务或排班表。

不要输出 HTML、CSS、JavaScript、Markdown 或思维链。只输出合法 JSON。严格遵守该 JSON 结构，未使用的模块字段返回空数组：${JSON.stringify(planSchemaExample)}`;
}

app.post("/api/deepseek/plan", async (req, res) => {
  const { idea, answers, config } = req.body || {};
  if (!idea || typeof idea !== "string" || idea.trim().length < 2) {
    return res
      .status(400)
      .json({ ok: false, error: "请先提供有效的一句话想法。" });
  }
  if (!Array.isArray(answers) || answers.length < 20 || answers.length > 50) {
    return res.status(400).json({
      ok: false,
      error: "生成完整方案需要 20–50 个问题的回答。",
    });
  }

  try {
    const data = await callDeepSeek(
      [
        {
          role: "system",
          content: planSystemPrompt(),
        },
        {
          role: "user",
          content: `用户想法：${idea.trim()}\n\n以下是完整访谈回答 JSON，每项包含问题、答案和稳定 ID。只能引用其中真实存在的内容：\n${JSON.stringify(answers, null, 2)}\n\n请根据主题选择不同的方案结构并输出合法 JSON。`,
        },
      ],
      { json: true, thinking: true, maxTokens: 12000, config },
    );

    const plan = parsePlanResponse(data);
    res.json({ ok: true, model: data.model || model, plan, usage: data.usage });
  } catch (error) {
    if (error instanceof SyntaxError) {
      error.message = "DeepSeek 返回的方案格式无法解析，请重试。";
      error.status = 502;
    }
    sendApiError(res, error);
  }
});

const httpServer = createHttpServer(app);
const vite = await createViteServer({
  server: { middlewareMode: true, hmr: { server: httpServer } },
  appType: "spa",
});

app.use(vite.middlewares);

httpServer.listen(port, "127.0.0.1", () => {
  console.log(`构想已启动：http://127.0.0.1:${port}`);
  console.log(`DeepSeek 模型：${model}`);
});
