# 游研观察室

每日跟踪 iOS、Google Play 与 Steam 的各 20 款热门游戏，以逐款产品画像、公开玩家评论和商店截图建立可检索的研究档案。用户可以在站点中按平台筛选、搜索、展开单款分析，查看历日报告并下载 JSON。

## 数据与解释边界

- iOS 使用 Apple 美国区游戏畅销榜及 Apple 商店元数据、截图和最近评论。
- Google Play 使用 AppBrain 美国区游戏畅销榜，商店详情和评论通过 Google Play 数据接口读取。
- Steam 使用 Valve 全球同时在线玩家榜；从高位向下查找可玩游戏，排除 Wallpaper Engine 等桌面工具。
- iOS 与 Google Play 的榜位是商店畅销榜位置；Steam 的指标是并发在线人数。三者的地区、对象和指标均不同，不能据此比较收入。
- 玩家评论按来源所支持的排序和地区选取，属于便利样本，存在语言、地区、日期与排序偏差。评论主题均需对应到当前游戏的真实评论 ID，不能推断玩家整体比例。
- 商店简介、版本、价格与榜位属于采集事实。机制和成功因素是可验证假设，不能从热度相关性推成因果，不估算未公开收入或留存。
- Steam 评论中的 5/1 是推荐/不推荐，不能解释成 5 星/1 星。
- 商店未提供售价时显示“价格未提供”；Steam 的非免费标记不会因缺失售价而被展示为“免费”。

详细方法与当前快照见 SUMMARY.md 和 data/evidence/；逐款任务规范见 research/GUIDE.md。

## 本地运行

需要 Node.js 22 或更新版本。

    npm ci
    npm run collect
    npm run analyze
    npm run report
    npm test
    npm run build
    npm run serve

默认日期使用 UTC。可设置 REPORT_DATE=YYYY-MM-DD 指定归档日期。采集结果保存到 data/evidence/<date>/；画像和跨游戏综合保存到 data/profiles/<date>/；Markdown、完整 JSON 和日期索引保存在 reports/。

npm run analyze 对 60 款游戏分别发起一次独立上下文的分析请求，再用另一请求综合跨游戏观察。GitHub Actions 默认通过 Copilot CLI 推理，也支持 OpenAI 兼容接口。设置：

- LLM_PROVIDER：`copilot` 或 `openai`；未设置时默认使用 `copilot`。
- LLM_API_KEY：模型服务 API 密钥。
- LLM_MODEL：服务端支持的模型名称；Copilot 模式留空时使用 Copilot CLI 默认模型。
- LLM_CHAT_COMPLETIONS_URL：可选的兼容接口完整地址；默认 OpenAI Chat Completions。
- ANALYSIS_CONCURRENCY：并行数，范围 1 至 6，默认 2。

所有结果在生成报告之前逐项检查：60 款和每个平台 20 款是否齐全、每篇是否达到 900 个汉字及必要字段、反馈所引用的评论 ID 是否属于这款游戏、是否提供截图和来源。验证失败会中止报告，避免把未完成数据发布成完整报告。

## GitHub Pages 与每日流程

.github/workflows/pages.yml 在应用变更后构建和发布静态站点。.github/workflows/daily.yml 每天 15:00 UTC（美国东部夏令时 11:00、标准时 10:00）更新商店证据，逐游戏生成分析和综合报告，通过质量检查后归档，并部署新报告。

每日工作流默认使用 GitHub Copilot CLI 和 `copilot-requests: write` 权限，不需要额外的模型密钥。若仓库账号没有 Copilot Requests 权限，或希望使用其他 OpenAI 兼容服务，请在仓库 Settings → Secrets and variables → Actions 设置：

1. 添加 repository variable `LLM_PROVIDER`，值为 `openai`。
2. 添加 repository secret `LLM_API_KEY`，使用所选兼容模型服务的密钥。
3. 添加 repository variable `LLM_MODEL`，填该接口支持的精确模型名。
4. 如果服务使用非默认地址，添加 variable `LLM_CHAT_COMPLETIONS_URL`。
5. 确认 Pages 的发布源为 GitHub Actions，Actions 对仓库拥有写入报告归档的权限。

也可以使用已登录的 GitHub CLI 配置 OpenAI 兼容服务；命令会交互式读取密钥，不要把密钥写进仓库：

    gh variable set LLM_PROVIDER --repo hamalang/gamedev --body 'openai'
    gh secret set LLM_API_KEY --repo hamalang/gamedev
    gh variable set LLM_MODEL --repo hamalang/gamedev --body '<model-name>'
    gh variable set LLM_CHAT_COMPLETIONS_URL --repo hamalang/gamedev --body '<https://provider.example/v1/chat/completions>'

配置后运行 `gh workflow run "Daily game research" --repo hamalang/gamedev --ref main`，再用 `gh run list --repo hamalang/gamedev` 查看结果。每日工作流会在采集前检查后端配置，且不会输出密钥内容。

Copilot 模式不可用时，工作流会在模型分析步骤失败，保留现有线上报告；它不会用空白模板或占位文本伪装当天分析已完成。手动运行 Daily game research workflow 可提前生成一次报告。

## 开发检查

    npm test
    npm run validate -- 2026-12-17

验证器拒绝缺漏游戏、过短分析和不属于该游戏的评论引用。部署从 reports/index.json 指向的最近完整报告构建 dist/。
