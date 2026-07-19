# NanoThought · 构想

> 从一句模糊的想法开始，让 AI 先问对问题，再生成真正贴合你的行动方案。

NanoThought（构想）是一款由 DeepSeek 驱动的自适应方案生成器。用户只需写下一句话，例如“我想吃得更健康”“我想验证一个产品点子”或“我想重新安排学习计划”，系统就会先分析目标与信息缺口，动态生成 20–50 个量身问题；收集回答后，再生成结构、内容和下一步都随主题变化的完整方案。

它不是把任何输入套进同一份模板，也不会直接执行模型返回的任意 HTML。DeepSeek 返回经过约束的结构化方案数据，前端依据内容安全地组合路径、时间线、矩阵、清单、指标和风险表等模块，在灵活性、视觉表现与可控性之间取得平衡。

![NanoThought 首页预览](figure/ui-v2-home-desktop.png)

## 核心体验

1. **一句话描述想法**：不要求用户先写需求文档。
2. **选择访谈深度**：快速 20 题、完整 30 题、复杂 50 题。
3. **DeepSeek 深度分析**：AI 识别目标、偏好、限制、资源、风险与成功标准，最长允许思考 5 分钟。
4. **自适应问题访谈**：单选、多选、文本和数字题混合出现；部分题目支持“其他，自己填写”。
5. **随时换一批问题**：结合当前回答替换接下来的问题，而不是重复生成整套固定问卷。
6. **生成个性化方案**：引用真实回答作为依据，给出今天即可执行的动作、完成标准和后续深化入口。

## 功能亮点

### 问题为当前想法而生

问题不是预置问卷。服务端要求模型先判断当前主题真正缺少什么信息，再按由浅入深的顺序生成问题。例如饮食主题可能关注作息、过敏、预算、烹饪条件和口味；产品主题则可能关注用户、痛点、验证证据、资源和停止条件。

- 每次生成 20–50 个问题
- 支持 `single`、`multiple`、`text`、`number` 四类题型
- 可选题可以跳过，提交方案时仍会保留完整问题上下文
- 选择题可允许用户补充自定义答案
- 可根据已答内容局部换题

![自适应问答移动端预览](figure/ui-v2-question-mobile.png)

### 方案结构随主题变化

最终方案不是固定的“目标—策略—路线—风险”五段式文章。模型先选择方案类型与信息布局，再从以下可控模块中组合 5–9 个模块，并且至少使用三种不同类型：

| 模块 | 适合表达的内容 |
| --- | --- |
| `prose` | 核心判断、背景与原则 |
| `path` | 因果路径、验证步骤与依赖关系 |
| `timeline` | 按时间发生的行动 |
| `rhythm` | 每日或每周重复节奏 |
| `matrix` | 范围、比较与优先级 |
| `checklist` | 按组归类的准备事项 |
| `if_then` | 情境触发与应对规则 |
| `milestones` | 阶段、目标与完成标准 |
| `metrics` | 衡量方案是否有效的指标 |
| `risk_table` | 风险触发器、预防与处置 |

方案还会包含：

- 一条有明确立场的核心判断
- 真实回答引用及其对方案的影响
- 一个 15–30 分钟内可完成的立即行动
- 清晰可判断的完成标准
- 与当前方案有关的继续完善建议
- 健康、法律或财务主题所需的边界提醒

![健康主题方案预览](figure/ui-v3-result-health.png)

## 界面设计

NanoThought 使用留白充足的浅色编辑式界面，以深海军蓝和青绿色作为主色。桌面端强调思考路径与信息层级，移动端则将进度、问题、选项与底部操作区组织为稳定的单列流程。

- 响应式桌面与移动布局
- AI 思考阶段的进度与概念路径动效
- 清晰的选中、悬停、加载和错误状态
- 尊重 `prefers-reduced-motion`
- 内置 8 种中文标题字体预览：思源黑体、霞鹜文楷、站酷小薇体、思源柔黑、系统苹方、思源宋体、站酷庆科黄油体、马善政毛笔体
- 字体偏好保存在浏览器本地

## 技术架构

```mermaid
flowchart LR
    U["用户的一句话"] --> W["DeepSeek 生成 20–50 个问题"]
    W --> Q["React 自适应问答"]
    Q --> A["结构化回答"]
    A --> P["DeepSeek 生成方案 JSON"]
    P --> V["服务端校验与清洗"]
    V --> R["安全的 React 模块渲染"]
```

| 层 | 技术 | 职责 |
| --- | --- | --- |
| 前端 | React + Vite | 交互流程、问题组件、动态方案渲染 |
| 图标 | Lucide React | 统一的线性图标体系 |
| 服务端 | Express | 保护服务端密钥、校验输入、代理 DeepSeek 请求 |
| AI | DeepSeek Chat Completions API | 问题生成、换题与完整方案生成 |
| 数据约束 | JSON Schema 风格提示 + 运行时清洗 | 限制模型输出结构和可渲染内容 |

项目刻意不使用 `dangerouslySetInnerHTML` 渲染模型生成代码。方案内容会经过字段白名单、长度限制、模块类型检查和数量检查，再交给 React 组件渲染。

## 快速开始

### 环境要求

- Node.js 18 或更高版本（需要原生 `fetch`）
- npm
- 一个可用的 DeepSeek API Key

### 1. 克隆并安装

```bash
git clone https://github.com/GaiQi-NJUST/NanoThought.git
cd NanoThought
npm install
```

### 2. 配置 DeepSeek

复制示例环境文件：

```powershell
Copy-Item .env.example .env
```

macOS 或 Linux：

```bash
cp .env.example .env
```

编辑 `.env`：

```dotenv
DEEPSEEK_API_KEY=sk-your-key-here
DEEPSEEK_MODEL=deepseek-v4-flash
DEEPSEEK_BASE_URL=https://api.deepseek.com
PORT=5173
```

不要提交 `.env`。它已被 `.gitignore` 排除。

### 3. 启动开发环境

```bash
npm run dev
```

浏览器打开：<http://127.0.0.1:5173>

Vite 以中间件模式运行在同一个 Express 服务中，因此页面与 `/api/deepseek/*` 接口共享端口，不需要另开前端开发服务器。

## 在界面中填写 API 配置

点击右上角“字体与 API”，可以直接填写：

- API Key
- 请求网址
- 模型名称
- 中文标题字体

点击“测试连接”会发起一次最小 DeepSeek 请求并显示延迟和实际模型名称。

安全说明：

- 页面中填写的 API Key 只保存在当前标签页的 `sessionStorage`，关闭会话后失效。
- 请求网址和模型名称保存在 `localStorage`，便于下次继续使用。
- 浏览器只把配置发送给当前 NanoThought 服务端，再由服务端请求模型接口。
- 使用自定义请求网址时，必须同时在界面填写 API Key，避免服务端环境密钥被发送到非默认地址。
- 自定义远程地址必须使用 HTTPS；仅 `localhost` 和 `127.0.0.1` 允许 HTTP，方便本地联调。
- 面向多人或公网部署时，不建议开放“浏览器自带 API Key”模式，应增加登录、速率限制、密钥托管和审计。

## 环境变量

| 变量 | 必填 | 默认值 | 说明 |
| --- | --- | --- | --- |
| `DEEPSEEK_API_KEY` | 推荐 | 无 | 服务端使用的 DeepSeek API Key |
| `DEEPSEEK_MODEL` | 否 | `deepseek-v4-flash` | 默认模型，可被界面临时覆盖 |
| `DEEPSEEK_BASE_URL` | 否 | `https://api.deepseek.com` | DeepSeek 兼容接口根地址，不包含 `/chat/completions` |
| `PORT` | 否 | `5173` | 本地服务端口 |

如果没有在 `.env` 中配置 Key，也可以在设置面板中临时填写并测试。生产环境更推荐由服务端托管密钥。

## 可用命令

```bash
npm run dev      # 启动 Express + Vite 开发服务
npm test         # 运行回答序列化回归测试
npm run build    # 生成生产前端资源到 dist/
npm run preview  # 预览 Vite 构建产物（仅用于前端资源检查）
```

注意：生产部署不能只运行静态 `dist/`，因为 DeepSeek 代理接口位于 `server.mjs`。应部署 Node.js 服务，或把 `/api/deepseek/*` 迁移到目标平台的服务端函数。

## API 接口

所有接口均由 `server.mjs` 提供：

| 方法 | 路径 | 用途 |
| --- | --- | --- |
| `GET` | `/api/deepseek/status` | 查看服务端是否已配置 Key、默认模型与地址 |
| `POST` | `/api/deepseek/test` | 测试当前 DeepSeek 配置 |
| `POST` | `/api/deepseek/questions` | 根据想法生成完整问题集 |
| `POST` | `/api/deepseek/questions/refresh` | 根据已有回答替换下一批问题 |
| `POST` | `/api/deepseek/plan` | 根据 20–50 条问题上下文生成完整方案 |

### 生成问题示例

```json
{
  "idea": "我想吃点健康的",
  "count": 30,
  "config": {
    "apiKey": "",
    "baseUrl": "https://api.deepseek.com",
    "model": "deepseek-v4-flash"
  }
}
```

### 问题数据示例

```json
{
  "id": "meal-decision-time",
  "category": "饮食习惯",
  "type": "single",
  "title": "你通常在什么时候决定当天吃什么？",
  "hint": "这会影响提醒和准备时间。",
  "required": true,
  "allowCustom": true,
  "options": [
    { "id": "day-before", "label": "提前一天计划", "description": "" },
    { "id": "morning", "label": "当天早上决定", "description": "" }
  ]
}
```

## 目录结构

```text
NanoThought/
├─ figure/                    # 项目与界面预览图
├─ src/
│  ├─ api.js                  # 前端 API 客户端与 5 分钟超时控制
│  ├─ fonts.js                # 中文字体选项
│  ├─ main.jsx                # 应用状态、首页、思考与设置流程
│  ├─ questionnaire.jsx       # 自适应问答交互
│  ├─ plan-renderer.jsx       # 结构化方案模块渲染器
│  └─ styles.css              # 响应式视觉系统与动效
├─ tests/
│  ├─ answers.test.mjs        # 回答序列化回归测试
│  └─ mock-deepseek.mjs       # 本地端到端联调 Mock 服务
├─ .env.example               # 环境变量示例
├─ index.html                 # Vite 页面入口
├─ server.mjs                 # Express 服务与 DeepSeek 集成
└─ package.json
```

## 测试与本地联调

运行回归测试：

```bash
npm test
```

运行生产构建检查：

```bash
npm run build
```

仓库包含一个兼容 DeepSeek Chat Completions 响应格式的本地 Mock：

```powershell
$env:MOCK_DEEPSEEK_PORT=5199
node tests/mock-deepseek.mjs
```

然后在界面的 API 设置中填写：

```text
请求网址：http://127.0.0.1:5199
API Key：任意非空测试值
```

这样可以在不消耗真实额度的情况下验证问题生成、可选题跳过、换题、方案生成和动态渲染。

## 常见问题

### 页面提示“尚未配置 API Key”

确认根目录存在 `.env`，变量名为 `DEEPSEEK_API_KEY`，然后重启 `npm run dev`。也可以打开“字体与 API”，临时填写 Key 并测试连接。

### 测试连接失败

依次检查 Key 是否有效、账户额度、模型名称、请求网址以及本机网络。自定义远程地址必须以 `https://` 开头。

### AI 思考时间较长

完整和复杂档需要一次生成 30 或 50 个高质量问题，并启用推理模式。前端允许最长等待 5 分钟；如果经常超时，可以改用响应更快的模型或先选择快速档。

### 方案提示“需要 20–50 个问题的回答”

方案接口要求保留整套访谈上下文。可选题可以不填写，客户端会以“未回答（可选题）”提交；如果是旧会话或接口被手动调用，请确认数组中包含 20–50 条问题记录。

### 为什么不直接渲染 AI 返回的前端代码

直接执行模型生成的 HTML 或 JavaScript 会引入脚本注入、数据泄露和界面失控风险。NanoThought 让模型决定内容类型与组合方式，但只允许渲染经过校验的结构化模块，因此不同主题仍能拥有不同版式，同时保持安全、响应式和统一的设计质量。

## 当前边界

- 项目目前以本地单用户体验为主，没有账号和云端历史记录。
- 浏览器刷新后不会恢复进行中的问卷或方案。
- AI 输出质量取决于所选模型、回答完整度和接口可用性。
- 健康、法律和财务类内容仅用于信息整理与行动规划，不能替代专业意见。
- 当前测试覆盖关键回答序列化逻辑；后续仍需增加 API 合约、组件和端到端自动化测试。

## 后续方向

- 本地草稿与历史方案恢复
- 方案导出为 Markdown、PDF 或可分享链接
- 围绕现有方案继续对话和版本对比
- 更细粒度的问题换批与跳题逻辑
- 服务端限流、用户鉴权和用量统计
- 完整的无障碍与多浏览器自动化测试

## 参与开发

欢迎通过 Issue 描述使用场景、问题样例或渲染需求。提交代码前请至少运行：

```bash
npm test
npm run build
```

建议让每次修改聚焦一个可验证的问题，并在涉及方案结构时同时提供对应的 Mock 数据或测试。

## License

本项目采用仓库根目录 [`LICENSE`](LICENSE) 中声明的许可协议。
