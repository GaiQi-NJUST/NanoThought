import React, { useEffect, useState } from "react";
import { createRoot } from "react-dom/client";
import {
  ArrowRight,
  Check,
  FilePlus2,
  MessageCircle,
  LoaderCircle,
  Menu,
  Settings2,
  SlidersHorizontal,
  Sparkles,
  Type,
  Wifi,
  X,
} from "lucide-react";
import "./styles.css";
import {
  generatePlan,
  generateQuestions,
  getDeepSeekStatus,
  refreshQuestions,
  testDeepSeekConnection,
} from "./api";
import { fontOptions } from "./fonts";
import { PlanResult } from "./plan-renderer";
import {
  AdaptiveQuestionFlow,
  AiThinkingScreen,
  serializeAnswers,
} from "./questionnaire";

function Mark() {
  return (
    <span className="mark" aria-hidden="true">
      <i />
      <i />
      <i />
    </span>
  );
}

function Intro({ onClose }) {
  const items = [
    [MessageCircle, "一句话开始", "不用写复杂需求，从你脑海里的那句话出发。"],
    [
      SlidersHorizontal,
      "AI 量身追问",
      "先深度思考，再生成 20–50 个专属问题；最长等待 5 分钟。",
    ],
    [Sparkles, "生成行动方案", "得到结构化方案和接下来就能做的事。"],
  ];
  return (
    <div className="modal-layer">
      <button className="scrim" aria-label="关闭介绍" onClick={onClose} />
      <section
        className="intro"
        role="dialog"
        aria-modal="true"
        aria-labelledby="intro-title"
      >
        <button className="close" onClick={onClose} aria-label="关闭">
          <X size={20} />
        </button>
        <h2 id="intro-title">
          先说一句，
          <br />
          再一起想清楚
        </h2>
        <p className="intro-lead">
          构想会用一段简短对话，把模糊念头梳理成可以执行的方案。
        </p>
        <div className="intro-list">
          {items.map(([Icon, t, d]) => (
            <div className="intro-row" key={t}>
              <span className="intro-icon">
                <Icon size={20} />
              </span>
              <div>
                <h3>{t}</h3>
                <p>{d}</p>
              </div>
            </div>
          ))}
        </div>
        <button className="primary wide" onClick={onClose}>
          开始体验 <ArrowRight size={17} />
        </button>
      </section>
    </div>
  );
}

function Header({ onReset, onOpenSettings }) {
  return (
    <header>
      <button className="brand" onClick={onReset}>
        <Mark />
        构想
      </button>
      <nav className="header-actions" aria-label="主要操作">
        <button className="header-new" onClick={onReset}>
          <FilePlus2 size={18} />
          新建构想
        </button>
        <button className="settings-trigger" onClick={onOpenSettings}>
          <Settings2 size={18} />
          <span>字体与 API</span>
        </button>
        <button
          className="header-menu"
          onClick={onOpenSettings}
          aria-label="打开菜单"
        >
          <Menu size={28} />
        </button>
      </nav>
    </header>
  );
}

function SettingsPanel({
  selectedFont,
  onSelectFont,
  onClose,
  connection,
  onTestConnection,
  apiConfig,
  onChangeApiConfig,
}) {
  const isTesting = connection.state === "testing";

  return (
    <div className="settings-layer">
      <button
        className="settings-scrim"
        onClick={onClose}
        aria-label="关闭设置"
      />
      <aside className="settings-panel" aria-label="字体与 DeepSeek 设置">
        <div className="settings-heading">
          <div>
            <span>显示偏好</span>
            <h2>换一种中文气质</h2>
          </div>
          <button onClick={onClose} aria-label="关闭设置">
            <X size={20} />
          </button>
        </div>

        <section className="font-section">
          <div className="setting-title">
            <Type size={17} />
            <div>
              <h3>标题字体预览</h3>
              <p>选择后整页标题立即切换，偏好会保存在当前浏览器。</p>
            </div>
          </div>
          <div className="font-options">
            {fontOptions.map((font) => (
              <button
                key={font.id}
                className={`font-option ${
                  selectedFont === font.id ? "active" : ""
                } ${font.className || ""}`}
                style={{ fontFamily: font.family }}
                onClick={() => onSelectFont(font.id)}
              >
                <span className="font-check">
                  {selectedFont === font.id && <Check size={14} />}
                </span>
                <span className="font-sample">把想法变成方案</span>
                <span className="font-meta">
                  <b>{font.name}</b>
                  <small>{font.note}</small>
                </span>
              </button>
            ))}
          </div>
        </section>

        <section className="api-section">
          <div className="setting-title">
            <Wifi size={17} />
            <div>
              <h3>DeepSeek API</h3>
              <p>可直接在这里填写；Key 仅保存在当前会话，也支持服务端 .env。</p>
            </div>
          </div>
          <form
            className="api-fields"
            onSubmit={(event) => event.preventDefault()}
          >
            <label>
              <span>API Key</span>
              <input
                type="password"
                value={apiConfig.apiKey}
                onChange={(event) =>
                  onChangeApiConfig({ apiKey: event.target.value })
                }
                placeholder="sk-••••••••••••••••"
                autoComplete="off"
              />
              <small>仅保存在当前浏览器会话，关闭浏览器后自动清除。</small>
            </label>
            <label>
              <span>请求地址</span>
              <input
                type="url"
                value={apiConfig.baseUrl}
                onChange={(event) =>
                  onChangeApiConfig({ baseUrl: event.target.value })
                }
                placeholder="https://api.deepseek.com"
              />
            </label>
            <label>
              <span>模型</span>
              <select
                value={apiConfig.model}
                onChange={(event) =>
                  onChangeApiConfig({ model: event.target.value })
                }
              >
                <option value="deepseek-v4-flash">deepseek-v4-flash</option>
                <option value="deepseek-v4-pro">deepseek-v4-pro</option>
              </select>
            </label>
          </form>
          <div className={`connection-card ${connection.state}`}>
            <div>
              <span className="status-dot" />
              <p>{connection.message}</p>
              {connection.model && <small>{connection.model}</small>}
            </div>
            <button
              className="secondary test-button"
              onClick={onTestConnection}
              disabled={isTesting}
            >
              {isTesting ? (
                <LoaderCircle className="spin" size={16} />
              ) : (
                <Wifi size={16} />
              )}
              {isTesting ? "正在测试" : "测试连接"}
            </button>
          </div>
          <p className="env-help">
            也可以复制 <code>.env.example</code> 为 <code>.env</code>
            ，由服务端统一配置； 面板中填写的内容会优先使用。
          </p>
        </section>
      </aside>
    </div>
  );
}

function Start({ idea, setIdea, questionCount, setQuestionCount, onStart }) {
  const depths = [
    { count: 20, name: "快速" },
    { count: 30, name: "完整" },
    { count: 50, name: "复杂" },
  ];

  return (
    <main className="start">
      <section className="start-workspace">
        <div className="start-copy">
          <p>把还没想清楚的事交给我</p>
          <h1>
            先说一句。
            <br />
            <span>剩下的，我们一起想清楚。</span>
          </h1>
        </div>
        <form
          className="composer"
          onSubmit={(event) => {
            event.preventDefault();
            if (idea.trim()) onStart();
          }}
        >
          <label htmlFor="idea">你想实现什么？</label>
          <div className="composer-input">
            <textarea
              id="idea"
              autoFocus
              value={idea}
              onChange={(event) => setIdea(event.target.value)}
              placeholder="例如：我想吃点健康的"
              maxLength={160}
              rows={1}
            />
            <i aria-hidden="true" />
          </div>
          <fieldset className="composer-depth">
            <legend>访谈深度</legend>
            <div>
              {depths.map((depth) => (
                <button
                  key={depth.count}
                  type="button"
                  className={questionCount === depth.count ? "active" : ""}
                  aria-pressed={questionCount === depth.count}
                  onClick={() => setQuestionCount(depth.count)}
                >
                  {depth.name} <span>{depth.count} 题</span>
                </button>
              ))}
            </div>
          </fieldset>
          <button className="primary composer-submit" disabled={!idea.trim()}>
            开始梳理 <ArrowRight size={18} />
          </button>
          <p className="composer-note">
            <span>i</span> AI 将先深度思考，再为你生成量身问题
          </p>
        </form>
        <div className="examples">
          <span>也可以试试</span>
          {["策划一次社区旧物交换活动", "为独立设计师整理客户反馈"].map(
            (example) => (
              <button key={example} onClick={() => setIdea(example)}>
                {example}
              </button>
            ),
          )}
        </div>
      </section>
      <aside className="start-map" aria-hidden="true">
        <svg viewBox="0 0 700 300" preserveAspectRatio="none">
          <path d="M0 190 C155 190 190 198 265 123 S390 68 448 71 S525 8 587 34 S621 138 700 145" />
          <path className="dash" d="M700 145 C730 153 742 174 765 186" />
        </svg>
        <span className="map-node map-node--one">理解目标</span>
        <span className="map-node map-node--two">发现缺口</span>
        <span className="map-node map-node--three">设计追问</span>
      </aside>
    </main>
  );
}

function Generating() {
  return (
    <main className="generating">
      <div className="generating-mark">
        <LoaderCircle className="spin" size={26} />
      </div>
      <p>DeepSeek 正在整理你的答案</p>
      <h1>
        把方向变成一条
        <br />
        可以开始的路径
      </h1>
      <span>通常需要几秒，请不要关闭页面。</span>
    </main>
  );
}

function GenerationError({ message, onRetry, onOpenSettings, onBack }) {
  return (
    <main className="generation-error">
      <span>方案暂时没有生成</span>
      <h1>连接似乎遇到了一点问题</h1>
      <p>{message}</p>
      <div>
        <button className="primary" onClick={onRetry}>
          重新生成
        </button>
        <button className="secondary" onClick={onOpenSettings}>
          检查 API 设置
        </button>
        <button className="text-button" onClick={onBack}>
          返回修改答案
        </button>
      </div>
    </main>
  );
}

function App() {
  const [intro, setIntro] = useState(true);
  const [view, setView] = useState("start");
  const [idea, setIdea] = useState("");
  const [index, setIndex] = useState(0);
  const [answers, setAnswers] = useState({});
  const [aiQuestions, setAiQuestions] = useState([]);
  const [questionCount, setQuestionCount] = useState(30);
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [plan, setPlan] = useState(null);
  const [planModel, setPlanModel] = useState("");
  const [generationError, setGenerationError] = useState("");
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [selectedFont, setSelectedFont] = useState(
    () => localStorage.getItem("gouxiang-title-font") || "source-han",
  );
  const [connection, setConnection] = useState({
    state: "idle",
    message: "尚未测试连接",
    model: "",
  });
  const [apiConfig, setApiConfig] = useState(() => ({
    apiKey: sessionStorage.getItem("gouxiang-deepseek-key") || "",
    baseUrl:
      localStorage.getItem("gouxiang-deepseek-url") ||
      "https://api.deepseek.com",
    model:
      localStorage.getItem("gouxiang-deepseek-model") || "deepseek-v4-flash",
  }));

  const activeFont =
    fontOptions.find((font) => font.id === selectedFont) || fontOptions[0];

  useEffect(() => {
    getDeepSeekStatus()
      .then((status) => {
        setConnection({
          state: status.configured ? "ready" : "missing",
          message: status.configured
            ? "服务端已读取 API Key"
            : "尚未配置 API Key",
          model: status.model,
        });
      })
      .catch(() => {
        setConnection({
          state: "error",
          message: "无法读取服务状态",
          model: "",
        });
      });
  }, []);

  const chooseFont = (fontId) => {
    setSelectedFont(fontId);
    localStorage.setItem("gouxiang-title-font", fontId);
  };

  const changeApiConfig = (patch) => {
    setApiConfig((current) => {
      const next = { ...current, ...patch };
      sessionStorage.setItem("gouxiang-deepseek-key", next.apiKey);
      localStorage.setItem("gouxiang-deepseek-url", next.baseUrl);
      localStorage.setItem("gouxiang-deepseek-model", next.model);
      return next;
    });
    setConnection({
      state: "idle",
      message: "配置已修改，请重新测试",
      model: "",
    });
  };

  const testConnection = async () => {
    setConnection((current) => ({
      ...current,
      state: "testing",
      message: "正在向 DeepSeek 发送测试请求…",
    }));
    try {
      const result = await testDeepSeekConnection(apiConfig);
      setConnection({
        state: "success",
        message: `连接成功 · ${result.latencyMs} ms`,
        model: result.model,
      });
    } catch (error) {
      setConnection({ state: "error", message: error.message, model: "" });
    }
  };

  const waitForMinimumThinkingTime = (startedAt, minimumMs = 10000) => {
    const remaining = Math.max(0, minimumMs - (Date.now() - startedAt));
    return new Promise((resolve) => window.setTimeout(resolve, remaining));
  };

  const requestQuestions = async () => {
    const startedAt = Date.now();
    setView("thinking");
    setGenerationError("");
    try {
      const result = await generateQuestions(idea, questionCount, apiConfig);
      await waitForMinimumThinkingTime(startedAt);
      setAiQuestions(result.questions);
      setPlanModel(result.model);
      setAnswers({});
      setIndex(0);
      setView("questions");
    } catch (error) {
      setGenerationError(error.message);
      setView("question-error");
    }
  };

  const changeAnswer = (questionId, answer) => {
    setAnswers((current) => ({ ...current, [questionId]: answer }));
  };

  const refreshQuestionBatch = async () => {
    if (isRefreshing) return;
    setIsRefreshing(true);
    const batchSize = Math.min(5, aiQuestions.length - index);
    const answeredContext = serializeAnswers(aiQuestions, answers);
    try {
      const result = await refreshQuestions({
        idea,
        answers: answeredContext,
        currentQuestions: aiQuestions.map((question) => question.title),
        count: batchSize,
        config: apiConfig,
      });
      const replacedIds = aiQuestions
        .slice(index, index + batchSize)
        .map((question) => question.id);
      const refreshToken = Date.now();
      const replacementQuestions = result.questions.map((question, offset) => ({
        ...question,
        id: `refresh-${refreshToken}-${index + offset}-${question.id}`,
      }));
      setAiQuestions((current) => [
        ...current.slice(0, index),
        ...replacementQuestions,
        ...current.slice(index + batchSize),
      ]);
      setAnswers((current) => {
        const next = { ...current };
        replacedIds.forEach((id) => delete next[id]);
        return next;
      });
    } catch (error) {
      setGenerationError(error.message);
      setView("question-error");
    } finally {
      setIsRefreshing(false);
    }
  };

  const requestPlan = async (refinementPrompt = "") => {
    setView("generating");
    setGenerationError("");
    const answerLabels = serializeAnswers(aiQuestions, answers, {
      includeUnanswered: true,
    });
    const prompt =
      typeof refinementPrompt === "string" ? refinementPrompt.trim() : "";
    const planIdea = prompt
      ? `${idea}\n\n在现有方案基础上继续完善：${prompt}`
      : idea;
    try {
      const result = await generatePlan(planIdea, answerLabels, apiConfig);
      setPlan(result.plan);
      setPlanModel(result.model);
      setView("result");
    } catch (error) {
      setGenerationError(error.message);
      setView("generation-error");
    }
  };

  const reset = () => {
    setView("start");
    setIdea("");
    setIndex(0);
    setAnswers({});
    setAiQuestions([]);
    setPlan(null);
    setGenerationError("");
  };
  return (
    <div className="app" style={{ "--title-font": activeFont.family }}>
      <Header onReset={reset} onOpenSettings={() => setSettingsOpen(true)} />
      {view === "start" && (
        <Start
          idea={idea}
          setIdea={setIdea}
          questionCount={questionCount}
          setQuestionCount={setQuestionCount}
          onStart={requestQuestions}
        />
      )}{" "}
      {view === "thinking" && (
        <AiThinkingScreen idea={idea} count={questionCount} />
      )}
      {view === "questions" && aiQuestions.length > 0 && (
        <AdaptiveQuestionFlow
          questions={aiQuestions}
          index={index}
          answers={answers}
          onChangeAnswer={changeAnswer}
          onBack={() => (index ? setIndex(index - 1) : setView("start"))}
          onNext={() =>
            index < aiQuestions.length - 1 ? setIndex(index + 1) : requestPlan()
          }
          onRefreshBatch={refreshQuestionBatch}
          isRefreshing={isRefreshing}
        />
      )}{" "}
      {view === "generating" && <Generating />}
      {view === "generation-error" && (
        <GenerationError
          message={generationError}
          onRetry={requestPlan}
          onOpenSettings={() => setSettingsOpen(true)}
          onBack={() => {
            setIndex(Math.max(0, aiQuestions.length - 1));
            setView("questions");
          }}
        />
      )}
      {view === "question-error" && (
        <GenerationError
          message={generationError}
          onRetry={
            aiQuestions.length > 0 ? refreshQuestionBatch : requestQuestions
          }
          onOpenSettings={() => setSettingsOpen(true)}
          onBack={() => setView(aiQuestions.length > 0 ? "questions" : "start")}
        />
      )}
      {view === "result" && plan && (
        <PlanResult
          idea={idea}
          plan={plan}
          model={planModel}
          onRestart={reset}
          onRefine={(prompt) => {
            if (prompt) {
              requestPlan(prompt);
            } else {
              setIndex(0);
              setView("questions");
            }
          }}
        />
      )}
      {intro && <Intro onClose={() => setIntro(false)} />}
      {settingsOpen && (
        <SettingsPanel
          selectedFont={selectedFont}
          onSelectFont={chooseFont}
          onClose={() => setSettingsOpen(false)}
          connection={connection}
          onTestConnection={testConnection}
          apiConfig={apiConfig}
          onChangeApiConfig={changeApiConfig}
        />
      )}
    </div>
  );
}
createRoot(document.getElementById("root")).render(<App />);
