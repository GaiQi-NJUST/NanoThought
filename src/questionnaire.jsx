import { useEffect, useMemo, useState } from "react";
import {
  ArrowLeft,
  ArrowRight,
  Check,
  CheckSquare,
  LoaderCircle,
  RefreshCw,
  Sparkles,
  Square,
} from "lucide-react";

const thinkingStages = [
  "理解你真正想解决的事情",
  "判断哪些信息会改变方案",
  "设计适合这个主题的追问",
  "检查问题是否具体且好回答",
  "整理成一条循序渐进的访谈路径",
];

const interviewPhases = [
  { title: "了解你", description: "收集基本信息\n建立初步画像" },
  { title: "明确偏好", description: "发现习惯与选择\n理解真实偏好" },
  { title: "确认边界", description: "识别限制与禁忌\n确保方案可行" },
];

function depthLabel(count) {
  if (count <= 20) return "快速";
  if (count <= 30) return "完整";
  return "复杂";
}

function InterviewRail({ count, activePhase = 0 }) {
  return (
    <aside className="gx-interview-rail">
      <div className="gx-interview-rail__phases">
        {interviewPhases.map((phase, index) => (
          <div
            key={phase.title}
            className={
              index < activePhase
                ? "done"
                : index === activePhase
                  ? "active"
                  : ""
            }
          >
            <span>{index < activePhase ? <Check size={13} /> : index + 1}</span>
            <section>
              <h3>{phase.title}</h3>
              {phase.description.split("\n").map((line) => (
                <p key={line}>{line}</p>
              ))}
            </section>
          </div>
        ))}
      </div>
      <div className="gx-interview-rail__depth">
        <span>访谈深度</span>
        <b>
          {depthLabel(count)} · {count} 题
        </b>
      </div>
    </aside>
  );
}

export function AiThinkingScreen({ idea, count }) {
  const [stage, setStage] = useState(0);
  const [seconds, setSeconds] = useState(0);

  useEffect(() => {
    const timer = window.setInterval(() => {
      setSeconds((current) => current + 1);
      setStage((current) => Math.min(current + 1, thinkingStages.length - 1));
    }, 2800);
    return () => window.clearInterval(timer);
  }, []);

  return (
    <main className="gx-interview-shell gx-interview-shell--thinking">
      <InterviewRail count={count} activePhase={0} />
      <section className="gx-thinking">
        <div className="gx-thinking__content">
          <div className="gx-thinking__copy">
            <h1>正在理解你的想法</h1>
            <blockquote>“{idea}”</blockquote>
            <p>DeepSeek Thinking · {seconds} 秒</p>
            <div className="gx-thinking__stages">
              {thinkingStages.slice(0, 4).map((label, index) => (
                <div
                  key={label}
                  className={
                    index < stage ? "done" : index === stage ? "active" : ""
                  }
                >
                  <span>{index < stage ? <Check size={12} /> : null}</span>
                  <div>
                    <b>{label}</b>
                    <small>
                      {index === 0 && "理解你真正想达成的目标"}
                      {index === 1 && "提取会影响方案的条件与偏好"}
                      {index === 2 && "生成只属于这个主题的问题"}
                      {index === 3 && "确保问题清晰、完整且无偏"}
                    </small>
                  </div>
                </div>
              ))}
            </div>
          </div>
          <div className="gx-thinking__signal" aria-hidden="true">
            <i />
            <i />
            <i />
            <i />
            <Sparkles size={30} />
          </div>
        </div>
        <footer>最多等待 5 分钟，可以留在这里继续观察</footer>
      </section>
    </main>
  );
}

function normalizeAnswer(answer) {
  return answer || { selection: "", selections: [], custom: "", text: "" };
}

export function isQuestionAnswered(question, rawAnswer) {
  const answer = normalizeAnswer(rawAnswer);
  if (question.type === "text" || question.type === "number") {
    return answer.text.trim().length > 0;
  }
  if (question.type === "single") {
    if (answer.selection === "__custom") return answer.custom.trim().length > 0;
    return Boolean(answer.selection);
  }
  if (question.type === "multiple") {
    return answer.selections.length > 0 || answer.custom.trim().length > 0;
  }
  return false;
}

export function serializeAnswers(
  questions,
  answers,
  { includeUnanswered = false } = {},
) {
  return questions.flatMap((question) => {
    const answer = normalizeAnswer(answers[question.id]);
    let value = "";
    if (question.type === "text" || question.type === "number") {
      const writtenValue = answer.text.trim();
      value = writtenValue
        ? `${writtenValue}${question.unit ? ` ${question.unit}` : ""}`
        : "";
    } else if (question.type === "single") {
      const option = question.options.find(
        (item) => item.id === answer.selection,
      );
      value =
        answer.selection === "__custom" ? answer.custom : option?.label || "";
    } else {
      const selectedLabels = question.options
        .filter((item) => answer.selections.includes(item.id))
        .map((item) => item.label);
      if (answer.custom.trim()) selectedLabels.push(answer.custom.trim());
      value = selectedLabels.join("、");
    }
    if (value) {
      return [{ id: question.id, question: question.title, answer: value }];
    }
    return includeUnanswered
      ? [
          {
            id: question.id,
            question: question.title,
            answer: question.required ? "未回答（必答题）" : "未回答（可选题）",
          },
        ]
      : [];
  });
}

function ChoiceOption({ option, index, multiple, selected, onClick }) {
  return (
    <button
      className={`gx-adaptive-question__option ${selected ? "is-selected" : ""}`}
      aria-pressed={selected}
      onClick={onClick}
      type="button"
    >
      <span
        className={`gx-adaptive-question__control ${multiple ? "multiple" : ""}`}
      >
        {multiple ? (
          selected ? (
            <CheckSquare size={20} />
          ) : (
            <Square size={20} />
          )
        ) : (
          selected && <i />
        )}
      </span>
      <span className="gx-adaptive-question__copy">
        <b>{option.label}</b>
        {option.description ? <small>{option.description}</small> : null}
      </span>
      <span className="gx-adaptive-question__index">
        {String(index + 1).padStart(2, "0")}
      </span>
    </button>
  );
}

function ChoiceQuestion({ question, answer, onChange }) {
  const multiple = question.type === "multiple";

  const selectOption = (optionId) => {
    if (!multiple) {
      onChange({ ...answer, selection: optionId });
      return;
    }
    const selections = answer.selections.includes(optionId)
      ? answer.selections.filter((id) => id !== optionId)
      : [...answer.selections, optionId];
    onChange({ ...answer, selections });
  };

  const customSelected = multiple
    ? answer.custom.trim().length > 0
    : answer.selection === "__custom";

  return (
    <div className="gx-adaptive-question__options">
      {question.options.map((option, index) => (
        <ChoiceOption
          key={option.id}
          option={option}
          index={index}
          multiple={multiple}
          selected={
            multiple
              ? answer.selections.includes(option.id)
              : answer.selection === option.id
          }
          onClick={() => selectOption(option.id)}
        />
      ))}
      {question.allowCustom ? (
        <div
          className={`gx-adaptive-question__custom ${
            customSelected ? "is-selected" : ""
          }`}
        >
          <button
            type="button"
            aria-label="自己填写"
            onClick={() => {
              if (!multiple) onChange({ ...answer, selection: "__custom" });
            }}
          >
            {multiple ? (
              <Square size={20} />
            ) : (
              <span className="gx-adaptive-question__control">
                {customSelected && <i />}
              </span>
            )}
          </button>
          <input
            value={answer.custom}
            placeholder="其他，自己填写…"
            onFocus={() => {
              if (!multiple) onChange({ ...answer, selection: "__custom" });
            }}
            onChange={(event) =>
              onChange({
                ...answer,
                selection: multiple ? answer.selection : "__custom",
                custom: event.target.value,
              })
            }
          />
        </div>
      ) : null}
    </div>
  );
}

function WrittenQuestion({ question, answer, onChange }) {
  const isNumber = question.type === "number";
  return (
    <div className="gx-adaptive-question__written">
      {isNumber ? (
        <div>
          <input
            type="number"
            inputMode="decimal"
            value={answer.text}
            placeholder={question.placeholder}
            onChange={(event) =>
              onChange({ ...answer, text: event.target.value })
            }
          />
          {question.unit ? <span>{question.unit}</span> : null}
        </div>
      ) : (
        <textarea
          autoFocus
          value={answer.text}
          placeholder={question.placeholder}
          maxLength={600}
          onChange={(event) =>
            onChange({ ...answer, text: event.target.value })
          }
        />
      )}
      <small>
        {isNumber ? "可以填写大致数值。" : `${answer.text.length}/600`}
      </small>
    </div>
  );
}

export function AdaptiveQuestionFlow({
  questions,
  index,
  answers,
  onChangeAnswer,
  onBack,
  onNext,
  onRefreshBatch,
  isRefreshing,
}) {
  const question = questions[index];
  const answer = normalizeAnswer(answers[question.id]);
  const answeredCount = useMemo(
    () =>
      questions.filter((item) => isQuestionAnswered(item, answers[item.id]))
        .length,
    [questions, answers],
  );
  const canContinue =
    !question.required || isQuestionAnswered(question, answer);
  const progress = ((index + 1) / questions.length) * 100;
  const activePhase = Math.min(
    2,
    Math.floor((index / Math.max(1, questions.length)) * 3),
  );

  return (
    <main className="gx-interview-shell">
      <InterviewRail count={questions.length} activePhase={activePhase} />
      <section className="gx-adaptive-question">
        <div className="gx-adaptive-question__toolbar">
          <button onClick={onBack} type="button">
            <ArrowLeft size={16} /> 返回
          </button>
          <button
            onClick={onRefreshBatch}
            disabled={isRefreshing}
            type="button"
          >
            {isRefreshing ? (
              <LoaderCircle className="spin" size={15} />
            ) : (
              <RefreshCw size={15} />
            )}
            {isRefreshing ? "AI 正在换题" : "换一批问题"}
          </button>
        </div>

        <div className="gx-adaptive-question__head">
          <div className="gx-adaptive-question__meta">
            <span>{question.category}</span>
            <p>
              <b>{String(index + 1).padStart(2, "0")}</b> / {questions.length}
            </p>
          </div>
          <h1>{question.title}</h1>
          <p>{question.hint}</p>
          {question.type === "multiple" ? <small>可多选</small> : null}
        </div>

        <div className="gx-adaptive-question__response">
          {["single", "multiple"].includes(question.type) ? (
            <ChoiceQuestion
              question={question}
              answer={answer}
              onChange={(next) => onChangeAnswer(question.id, next)}
            />
          ) : (
            <WrittenQuestion
              question={question}
              answer={answer}
              onChange={(next) => onChangeAnswer(question.id, next)}
            />
          )}
        </div>

        <div className="gx-adaptive-question__actions">
          <div className="gx-adaptive-question__progress">
            <i style={{ width: `${progress}%` }} />
            <span>
              已完成 {answeredCount} 题，共 {questions.length} 题
            </span>
          </div>
          <button className="secondary" onClick={onBack} type="button">
            上一步
          </button>
          <button
            className="primary"
            onClick={onNext}
            disabled={!canContinue}
            type="button"
          >
            {index === questions.length - 1 ? "生成完整方案" : "继续"}
          </button>
        </div>
      </section>
    </main>
  );
}
