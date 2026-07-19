import { useState } from "react";
import {
  ArrowRight,
  Check,
  CheckCircle2,
  ChevronRight,
  Circle,
  Clipboard,
  Clock3,
  FileText,
  GitBranch,
  ListChecks,
  RefreshCw,
  Sparkles,
  Target,
} from "lucide-react";

const planTypeLabels = {
  health_routine: "生活改善方案",
  product_validation: "产品验证方案",
  learning: "学习成长方案",
  event: "活动执行方案",
  decision: "决策分析方案",
  workflow: "流程优化方案",
  travel: "行程规划方案",
  open: "你的专属方案",
};

function hasContent(items) {
  return Array.isArray(items) && items.length > 0;
}

function ModuleShell({ module, icon: Icon, children }) {
  return (
    <section
      id={module.id}
      className={`gx-plan-module gx-plan-module--${module.type} gx-plan-module--${module.width}`}
    >
      <header className="gx-plan-module__heading">
        <span aria-hidden="true">
          <Icon size={17} />
        </span>
        <div>
          <h2>{module.title}</h2>
          {module.intro ? <p>{module.intro}</p> : null}
        </div>
      </header>
      <div className="gx-plan-module__body">{children}</div>
    </section>
  );
}

function EmptyModule() {
  return <p className="gx-plan-module__empty">这一部分需要进一步完善。</p>;
}

function ProseModule({ module }) {
  return (
    <ModuleShell module={module} icon={FileText}>
      <div className="gx-plan-prose">
        {module.paragraphs.map((paragraph) => (
          <p key={paragraph}>{paragraph}</p>
        ))}
        {hasContent(module.bullets) ? (
          <ul>
            {module.bullets.map((bullet) => (
              <li key={bullet}>{bullet}</li>
            ))}
          </ul>
        ) : null}
        {!hasContent(module.paragraphs) && !hasContent(module.bullets) ? (
          <EmptyModule />
        ) : null}
      </div>
    </ModuleShell>
  );
}

function PathModule({ module }) {
  return (
    <ModuleShell module={module} icon={GitBranch}>
      {hasContent(module.nodes) ? (
        <div className="gx-plan-path">
          {module.nodes.map((node, index) => (
            <article
              className={`is-${node.state}`}
              key={`${node.title}-${index}`}
            >
              <span className="gx-plan-path__node">
                {node.state === "done" ? <Check size={14} /> : index + 1}
              </span>
              <div>
                <h3>{node.title}</h3>
                <p>{node.detail}</p>
              </div>
              {index < module.nodes.length - 1 ? (
                <ArrowRight className="gx-plan-path__arrow" size={17} />
              ) : null}
            </article>
          ))}
        </div>
      ) : (
        <EmptyModule />
      )}
    </ModuleShell>
  );
}

function TimelineModule({ module, milestones = false }) {
  return (
    <ModuleShell module={module} icon={milestones ? Target : Clock3}>
      {hasContent(module.items) ? (
        <div
          className={`gx-plan-timeline ${milestones ? "is-milestones" : ""}`}
        >
          {module.items.map((item, index) => (
            <article key={`${item.label}-${item.title}-${index}`}>
              <span>{item.label || String(index + 1).padStart(2, "0")}</span>
              <i aria-hidden="true" />
              <div>
                <h3>{item.title}</h3>
                <p>{item.detail}</p>
                {item.target ? <small>完成标准 · {item.target}</small> : null}
              </div>
            </article>
          ))}
        </div>
      ) : (
        <EmptyModule />
      )}
    </ModuleShell>
  );
}

function RhythmModule({ module }) {
  return (
    <ModuleShell module={module} icon={Clock3}>
      {hasContent(module.items) ? (
        <>
          <div className="gx-plan-rhythm">
            {module.items.map((item, index) => (
              <article key={`${item.label}-${item.title}-${index}`}>
                <span>{item.label || `节点 ${index + 1}`}</span>
                <i aria-hidden="true">
                  <Circle size={9} fill="currentColor" />
                </i>
                <h3>{item.title}</h3>
                <p>{item.detail}</p>
              </article>
            ))}
          </div>
          {hasContent(module.branches) ? (
            <div className="gx-plan-branches">
              {module.branches.map((branch) => (
                <div key={branch.label}>
                  <b>{branch.label}</b>
                  <span>{branch.detail}</span>
                </div>
              ))}
            </div>
          ) : null}
        </>
      ) : (
        <EmptyModule />
      )}
    </ModuleShell>
  );
}

function MatrixModule({ module }) {
  const columns = hasContent(module.columns) ? module.columns : ["内容"];
  return (
    <ModuleShell module={module} icon={ListChecks}>
      {hasContent(module.rows) ? (
        <div className="gx-plan-table-wrap">
          <table className="gx-plan-matrix">
            <thead>
              <tr>
                <th>项目</th>
                {columns.map((column) => (
                  <th key={column}>{column}</th>
                ))}
              </tr>
            </thead>
            <tbody>
              {module.rows.map((row, index) => (
                <tr key={`${row.label}-${index}`}>
                  <th>{row.label || `项目 ${index + 1}`}</th>
                  {columns.map((_, cellIndex) => (
                    <td key={cellIndex}>{row.cells[cellIndex] || "—"}</td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      ) : (
        <EmptyModule />
      )}
    </ModuleShell>
  );
}

function ChecklistModule({ module }) {
  return (
    <ModuleShell module={module} icon={ListChecks}>
      {hasContent(module.groups) ? (
        <div className="gx-plan-checklists">
          {module.groups.map((group) => (
            <section key={group.title}>
              <h3>{group.title}</h3>
              <ul>
                {group.items.map((item) => (
                  <li key={item}>
                    <CheckCircle2 size={17} />
                    <span>{item}</span>
                  </li>
                ))}
              </ul>
            </section>
          ))}
        </div>
      ) : (
        <EmptyModule />
      )}
    </ModuleShell>
  );
}

function IfThenModule({ module }) {
  return (
    <ModuleShell module={module} icon={GitBranch}>
      {hasContent(module.rows) ? (
        <div className="gx-plan-rules">
          {module.rows.map((row, index) => (
            <article key={`${row.trigger}-${index}`}>
              <span>如果</span>
              <b>{row.trigger || row.label}</b>
              <ArrowRight size={17} />
              <span>那么</span>
              <p>{row.response}</p>
              {row.example ? <small>{row.example}</small> : null}
            </article>
          ))}
        </div>
      ) : (
        <EmptyModule />
      )}
    </ModuleShell>
  );
}

function MetricsModule({ module }) {
  return (
    <ModuleShell module={module} icon={Target}>
      {hasContent(module.items) ? (
        <div className="gx-plan-metrics">
          {module.items.map((item, index) => (
            <article key={`${item.title}-${index}`}>
              <span>{String(index + 1).padStart(2, "0")}</span>
              <h3>{item.title}</h3>
              <b>{item.target}</b>
              <p>{item.method || item.detail}</p>
            </article>
          ))}
        </div>
      ) : (
        <EmptyModule />
      )}
    </ModuleShell>
  );
}

function RiskModule({ module }) {
  return (
    <ModuleShell module={module} icon={Target}>
      {hasContent(module.rows) ? (
        <div className="gx-plan-table-wrap">
          <table className="gx-plan-risks">
            <thead>
              <tr>
                <th>触发信号</th>
                <th>提前预防</th>
                <th>发生后怎么做</th>
              </tr>
            </thead>
            <tbody>
              {module.rows.map((row, index) => (
                <tr key={`${row.trigger}-${index}`}>
                  <td>{row.trigger || row.label}</td>
                  <td>{row.prevention || "—"}</td>
                  <td>{row.response || "—"}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      ) : (
        <EmptyModule />
      )}
    </ModuleShell>
  );
}

const moduleRegistry = {
  prose: ProseModule,
  path: PathModule,
  timeline: TimelineModule,
  rhythm: RhythmModule,
  matrix: MatrixModule,
  checklist: ChecklistModule,
  if_then: IfThenModule,
  milestones: (props) => <TimelineModule {...props} milestones />,
  metrics: MetricsModule,
  risk_table: RiskModule,
};

function moduleToText(module) {
  const lines = [module.title, module.intro];
  lines.push(...module.paragraphs, ...module.bullets);
  module.nodes.forEach((node) => lines.push(`${node.title}：${node.detail}`));
  module.items.forEach((item) =>
    lines.push(`${item.label} ${item.title}：${item.detail}`),
  );
  module.rows.forEach((row) =>
    lines.push(
      [row.label, row.trigger, row.response, row.example, ...row.cells]
        .filter(Boolean)
        .join("｜"),
    ),
  );
  module.groups.forEach((group) =>
    lines.push(`${group.title}：${group.items.join("、")}`),
  );
  return lines.filter(Boolean).join("\n");
}

export function PlanResult({ idea, plan, model, onRestart, onRefine }) {
  const [copied, setCopied] = useState(false);
  const [completed, setCompleted] = useState(false);
  const planLabel = planTypeLabels[plan.planType] || "你的专属方案";

  const copyPlan = async () => {
    const content = [
      plan.title,
      plan.subtitle,
      plan.thesis,
      ...plan.evidence.map(
        (item) => `${item.label}｜${item.quote}\n${item.impact}`,
      ),
      ...plan.modules.map(moduleToText),
      `今天先做：${plan.immediateAction.detail}`,
      `完成标准：${plan.immediateAction.completion}`,
    ]
      .filter(Boolean)
      .join("\n\n");
    await navigator.clipboard?.writeText(content);
    setCopied(true);
    window.setTimeout(() => setCopied(false), 1800);
  };

  return (
    <main className={`gx-plan gx-plan--${plan.layout}`}>
      <aside className="gx-plan-outline" aria-label="方案目录">
        <div>
          <span>方案目录</span>
          <b>{planLabel}</b>
        </div>
        <nav>
          <a className="active" href="#plan-thesis">
            <Sparkles size={16} /> 方案判断
          </a>
          {plan.modules.map((module) => (
            <a key={module.id} href={`#${module.id}`}>
              <Circle size={8} /> {module.title}
            </a>
          ))}
        </nav>
        <button onClick={onRestart} type="button">
          开始新构想 <ArrowRight size={15} />
        </button>
      </aside>

      <article className="gx-plan-document">
        <header id="plan-thesis" className="gx-plan-hero">
          <div className="gx-plan-hero__meta">
            <span>{planLabel}</span>
            <p>
              DeepSeek 已生成 · {model} · 依据 {plan.evidence.length || "完整"}{" "}
              项关键回答
            </p>
          </div>
          <h1>{plan.title || idea}</h1>
          {plan.subtitle ? (
            <p className="gx-plan-hero__subtitle">{plan.subtitle}</p>
          ) : null}
          <blockquote>{plan.thesis}</blockquote>
          {hasContent(plan.evidence) ? (
            <div className="gx-plan-evidence" aria-label="方案依据">
              {plan.evidence.map((item) => (
                <details key={`${item.answerId}-${item.label}`}>
                  <summary>
                    {item.label} · {item.quote}
                  </summary>
                  <p>{item.impact}</p>
                </details>
              ))}
            </div>
          ) : null}
        </header>

        <div className="gx-plan-modules">
          {plan.modules.map((module) => {
            const Component = moduleRegistry[module.type];
            return Component ? (
              <Component key={module.id} module={module} />
            ) : null;
          })}
        </div>

        {hasContent(plan.followUps) ? (
          <section className="gx-plan-followups">
            <span>还可以继续</span>
            <h2>把这份方案推进到下一层。</h2>
            <div>
              {plan.followUps.map((item) => (
                <button
                  key={item.label}
                  onClick={() => onRefine(item.prompt)}
                  type="button"
                >
                  {item.label} <ChevronRight size={16} />
                </button>
              ))}
            </div>
          </section>
        ) : null}
        {plan.disclaimer ? (
          <p className="gx-plan-disclaimer">{plan.disclaimer}</p>
        ) : null}
      </article>

      <aside className="gx-plan-action" aria-label="现在就做">
        <span>现在就做</span>
        <Clock3 size={21} />
        <p>{plan.immediateAction.duration || "15–30 分钟"}</p>
        <h2>{plan.immediateAction.title}</h2>
        <strong>{plan.immediateAction.detail}</strong>
        <small>完成标准</small>
        <p>{plan.immediateAction.completion}</p>
        <button
          className={`gx-plan-action__primary ${completed ? "is-complete" : ""}`}
          type="button"
          aria-pressed={completed}
          onClick={() => setCompleted((current) => !current)}
        >
          <Check size={17} /> {completed ? "今天已完成" : "标记为完成"}
        </button>
        <div className="gx-plan-action__more">
          <button onClick={onRefine} type="button">
            <RefreshCw size={16} /> 调整方案
          </button>
          <button onClick={copyPlan} type="button">
            <Clipboard size={16} /> {copied ? "已复制" : "复制方案"}
          </button>
        </div>
      </aside>
    </main>
  );
}
