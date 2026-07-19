import { createServer } from "node:http";

const port = Number(process.env.MOCK_DEEPSEEK_PORT || 5199);

const moduleBase = {
  width: "normal",
  paragraphs: [],
  bullets: [],
  nodes: [],
  items: [],
  branches: [],
  columns: [],
  rows: [],
  groups: [],
};

function healthPlan() {
  return {
    schemaVersion: 1,
    planType: "health_routine",
    layout: "protocol",
    title: "晚决定，也能吃得健康",
    subtitle: "适合晚餐较晚、不想计算热量，又经常临时加班的生活节奏。",
    thesis: "不要求你少吃，而是把临时决定变成有准备的选择。",
    evidence: [
      {
        answerId: "q4",
        label: "回答 04",
        quote: "晚餐常在 20:30 后",
        impact: "方案把提前决定放在傍晚，而不是强迫提前吃饭。",
      },
      {
        answerId: "q11",
        label: "回答 11",
        quote: "不喜欢计算热量",
        impact: "使用餐盘组合公式替代精确数字。",
      },
    ],
    immediateAction: {
      title: "准备明天早餐",
      detail: "把鸡蛋、牛奶和一份水果放到冰箱同一层。",
      duration: "15 分钟",
      completion: "三种食材已经放在一起，明早无需再决定。",
    },
    modules: [
      {
        ...moduleBase,
        id: "daily-rhythm",
        type: "rhythm",
        title: "一天节奏",
        intro: "先有节奏，后有选择。",
        width: "wide",
        items: [
          { label: "07:30", title: "早餐", detail: "蛋白质与复合碳水" },
          { label: "12:30", title: "午餐", detail: "一荤两素一主食" },
          { label: "18:00", title: "提前决定", detail: "从备选方案中选择" },
          { label: "20:30", title: "晚餐", detail: "吃得满足但不过量" },
        ],
        branches: [
          { label: "工作日", detail: "按计划准备或选择" },
          { label: "加班日", detail: "直接启用应急方案" },
        ],
      },
      {
        ...moduleBase,
        id: "plate-formula",
        type: "prose",
        title: "不用计算的餐盘公式",
        intro: "用容易记住的比例代替热量计算。",
        paragraphs: [
          "每餐优先保证一种蛋白质、两种蔬菜，再按饥饿程度加入主食。",
        ],
        bullets: ["蛋白质约一掌心", "蔬菜约两拳", "主食约一拳"],
      },
      {
        ...moduleBase,
        id: "busy-rules",
        type: "if_then",
        title: "忙碌时，不靠意志力",
        intro: "预设规则，减少临时决策。",
        rows: [
          {
            trigger: "临时加班",
            response: "选择一荤两素，不加甜饮",
            example: "平台筛选清淡口味",
          },
          {
            trigger: "家里没准备",
            response: "使用 15 分钟应急餐",
            example: "鸡蛋、香蕉和牛奶",
          },
        ],
      },
      {
        ...moduleBase,
        id: "shopping",
        type: "checklist",
        title: "一周采购清单",
        intro: "只购买能组合成多顿饭的基础食材。",
        groups: [
          { title: "蛋白质", items: ["鸡蛋", "鸡胸或鱼", "无糖酸奶"] },
          { title: "蔬果", items: ["两种绿叶菜", "番茄", "香蕉或苹果"] },
        ],
      },
      {
        ...moduleBase,
        id: "weekly-check",
        type: "metrics",
        title: "每周只检查三件事",
        intro: "不是追求完美，而是确认方案能否持续。",
        items: [
          {
            title: "提前决定",
            target: "每周至少 4 天",
            method: "傍晚简单记录",
          },
          {
            title: "应急方案",
            target: "临时外卖少于 2 次",
            method: "周末回顾",
          },
          { title: "身体感受", target: "晚饭后不过撑", method: "主观 1–5 分" },
        ],
      },
    ],
    followUps: [
      { label: "生成 7 天菜单", prompt: "根据方案生成 7 天菜单" },
      { label: "生成采购清单", prompt: "根据预算生成采购清单" },
      { label: "调整为外卖方案", prompt: "把方案调整为外卖为主" },
    ],
    disclaimer: "饮食建议用于生活规划，不替代医生或营养师的个体诊断。",
  };
}

function productPlan() {
  return {
    ...healthPlan(),
    planType: "product_validation",
    layout: "experiment",
    title: "先验证反馈整理，而不是先做完整平台",
    subtitle: "面向独立设计师的两周产品验证方案。",
    thesis: "两周内证明：设计师愿意把散落的客户意见交给一个入口。",
    evidence: [
      {
        answerId: "q3",
        label: "当前渠道",
        quote: "反馈散落在微信、邮件和文档里",
        impact: "验证重点应放在统一入口和归类效率，而不是功能数量。",
      },
      {
        answerId: "q8",
        label: "可投入时间",
        quote: "每周最多投入 3 小时",
        impact: "实验必须压缩在两周内，并优先使用可点击原型。",
      },
      {
        answerId: "q14",
        label: "最大损失",
        quote: "最怕漏掉客户的修改意见",
        impact: "成功标准要包含遗漏率，而不只是整理速度。",
      },
    ],
    followUps: [
      { label: "拆成 14 天任务", prompt: "把验证方案拆成每日任务" },
      { label: "生成访谈提纲", prompt: "生成 30 分钟用户访谈提纲" },
      { label: "收紧 MVP 边界", prompt: "重新评估并收紧 MVP 功能边界" },
    ],
    disclaimer: "产品判断应以真实访谈和行为证据为准，不以口头好评替代。",
    immediateAction: {
      title: "联系 3 位设计师",
      detail: "发送一句访谈邀请并附上可选时间。",
      duration: "20 分钟",
      completion: "至少约到 2 次访谈。",
    },
    modules: [
      {
        ...moduleBase,
        id: "validation-path",
        type: "path",
        title: "验证路径",
        intro: "先获得证据，再决定是否开发。",
        width: "wide",
        nodes: [
          { title: "假设", detail: "愿意统一收集反馈", state: "done" },
          { title: "可点击原型", detail: "验证入口与分类", state: "current" },
          { title: "访谈 5 人", detail: "观察真实使用意愿", state: "future" },
          { title: "判断门", detail: "继续、调整或停止", state: "decision" },
        ],
      },
      {
        ...moduleBase,
        id: "mvp-scope",
        type: "matrix",
        title: "MVP 边界",
        intro: "只做验证必须的内容。",
        width: "wide",
        columns: ["必须有", "稍后再做", "暂时不做"],
        rows: [
          { label: "收集", cells: ["统一链接", "邮件导入", "多渠道同步"] },
          { label: "处理", cells: ["反馈归类", "自动提醒", "复杂工作流"] },
        ],
      },
      {
        ...moduleBase,
        id: "experiment",
        type: "milestones",
        title: "两周验证实验",
        intro: "每个阶段都产生可判断的证据。",
        items: [
          {
            label: "第 1–2 天",
            title: "准备原型",
            detail: "完成入口和反馈列表",
            target: "可完成一次演示",
          },
          {
            label: "第 3–9 天",
            title: "访谈与收集",
            detail: "访谈 5 位设计师",
            target: "获得 5 份记录",
          },
          {
            label: "第 10–14 天",
            title: "分析与判断",
            detail: "对照停止条件",
            target: "做出继续或停止决定",
          },
        ],
      },
      {
        ...moduleBase,
        id: "success",
        type: "metrics",
        title: "判断标准",
        intro: "不以赞美判断，而以实际意愿判断。",
        items: [
          {
            title: "使用意愿",
            target: "3/5 愿意试用",
            method: "访谈末直接询问",
          },
          {
            title: "核心价值",
            target: "能节省 1 小时/周",
            method: "对比当前整理时间",
          },
        ],
      },
      {
        ...moduleBase,
        id: "risks",
        type: "risk_table",
        title: "停止与调整条件",
        intro: "提前约定什么时候不再继续投入。",
        rows: [
          {
            trigger: "用户不愿改变入口",
            prevention: "先测试转发链接",
            response: "转向邮件聚合",
          },
          {
            trigger: "整理频率太低",
            prevention: "筛选高频设计师",
            response: "停止独立产品方向",
          },
        ],
      },
    ],
  };
}

function questionPayload(count) {
  return {
    questions: Array.from({ length: count }, (_, index) => {
      const type = ["single", "multiple", "text", "number", "single"][
        index % 5
      ];
      return {
        id: `q${index + 1}`,
        category: index < 7 ? "基本情况" : index < 14 ? "明确偏好" : "确认边界",
        type,
        title: `测试问题 ${index + 1}`,
        hint: "用于验证完整动态方案流程。",
        required: index !== 7,
        allowCustom: ["single", "multiple"].includes(type),
        placeholder: type === "number" ? "例如 30" : "写下会影响方案的信息…",
        unit: type === "number" ? "分钟" : "",
        options: [
          {
            id: "a",
            label: "符合我的情况",
            description: "选择这个测试选项",
          },
          { id: "b", label: "不太符合", description: "使用另一个测试选项" },
        ],
      };
    }),
  };
}

createServer((req, res) => {
  let raw = "";
  req.on("data", (chunk) => (raw += chunk));
  req.on("end", () => {
    const body = raw ? JSON.parse(raw) : {};
    const messages = body.messages || [];
    const system =
      messages.find((message) => message.role === "system")?.content || "";
    const user =
      messages.find((message) => message.role === "user")?.content || "";
    let content = "连接成功";
    if (system.includes("方案架构师")) {
      content = JSON.stringify(
        user.includes("设计师") || user.includes("PRODUCT_CASE")
          ? productPlan()
          : healthPlan(),
      );
    } else if (system.includes("访谈问题")) {
      const count = Number(system.match(/生成(\d+)个/)?.[1] || 20);
      content = JSON.stringify(questionPayload(count));
    }
    res.writeHead(200, { "Content-Type": "application/json" });
    res.end(
      JSON.stringify({
        id: "mock-response",
        model: "deepseek-mock",
        choices: [
          { message: { role: "assistant", content }, finish_reason: "stop" },
        ],
        usage: { prompt_tokens: 1, completion_tokens: 1, total_tokens: 2 },
      }),
    );
  });
}).listen(port, "127.0.0.1", () => {
  console.log(`Mock DeepSeek listening on http://127.0.0.1:${port}`);
});
