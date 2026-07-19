async function request(path, options = {}) {
  const controller = new AbortController();
  const timeout = setTimeout(
    () => controller.abort(),
    options.timeoutMs || 45000,
  );
  const { timeoutMs: _timeoutMs, ...fetchOptions } = options;
  let response;
  try {
    response = await fetch(path, {
      signal: controller.signal,
      headers: { "Content-Type": "application/json" },
      ...fetchOptions,
    });
  } catch (error) {
    if (error.name === "AbortError") {
      throw new Error("AI 思考超过 5 分钟，请重试或切换更快的模型。\n");
    }
    throw error;
  } finally {
    clearTimeout(timeout);
  }
  const data = await response.json().catch(() => ({}));
  if (!response.ok) {
    throw new Error(data.error || `请求失败（HTTP ${response.status}）`);
  }
  return data;
}

export function generateQuestions(idea, count, config) {
  return request("/api/deepseek/questions", {
    method: "POST",
    body: JSON.stringify({ idea, count, config }),
    timeoutMs: 300000,
  });
}

export function refreshQuestions(payload) {
  return request("/api/deepseek/questions/refresh", {
    method: "POST",
    body: JSON.stringify(payload),
    timeoutMs: 300000,
  });
}

export function getDeepSeekStatus() {
  return request("/api/deepseek/status");
}

export async function testDeepSeekConnection(config) {
  const data = await request("/api/deepseek/test", {
    method: "POST",
    body: JSON.stringify({ config }),
  });
  if (!data.ok) {
    throw new Error(data.error || "DeepSeek 连接测试失败。\n");
  }
  return data;
}

export function generatePlan(idea, answers, config) {
  return request("/api/deepseek/plan", {
    method: "POST",
    body: JSON.stringify({ idea, answers, config }),
    timeoutMs: 300000,
  });
}
