import assert from "node:assert/strict";
import { createServer } from "vite";

const vite = await createServer({
  appType: "custom",
  logLevel: "silent",
  server: { middlewareMode: true, hmr: false },
});

try {
  const { serializeAnswers } = await vite.ssrLoadModule(
    "/src/questionnaire.jsx",
  );
  const questions = Array.from({ length: 20 }, (_, index) => ({
    id: `q${index + 1}`,
    title: `问题 ${index + 1}`,
    type: "single",
    required: index !== 7,
    options: [{ id: "a", label: "答案 A" }],
  }));
  const answers = Object.fromEntries(
    questions
      .filter((question) => question.required)
      .map((question) => [
        question.id,
        { selection: "a", selections: [], custom: "", text: "" },
      ]),
  );

  const answeredOnly = serializeAnswers(questions, answers);
  assert.equal(answeredOnly.length, 19, "换题上下文默认只应包含已经回答的问题");

  const completeInterview = serializeAnswers(questions, answers, {
    includeUnanswered: true,
  });
  assert.equal(
    completeInterview.length,
    20,
    "提交方案时必须保留已展示但跳过的可选题",
  );
  assert.deepEqual(completeInterview[7], {
    id: "q8",
    question: "问题 8",
    answer: "未回答（可选题）",
  });

  console.log("answers regression: passed");
} finally {
  await vite.close();
}
