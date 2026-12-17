# 逐款独立研究任务

每位分析 agent 只负责分配的一个 `key`，从 `data/evidence/2026-12-17/snapshot.json` 读取对应游戏。写入 `data/profiles/<key>.json`，不要修改其他文件，不提交 Git。

输出 JSON：

```json
{
  "key": "ios-123",
  "title": "商店名称",
  "researched_at": "2026-12-17",
  "analyst": "独立子代理任务名",
  "positioning": "具体受众、场景和价值主张（中文）",
  "gameplay": "具体操作、目标、失败代价；短局/日循环/长期循环，120字以上",
  "systems": "核心系统之间如何联动、解锁/经济/社交，100字以上",
  "monetization": "实际收费方式与付费动机；区分事实与分析，不虚构营收/留存指标",
  "success_factors": [
    {"title": "具体机制", "analysis": "机制→玩家行为→增长/留存假设；说明因果仅为分析判断"}
  ],
  "risks": ["具体设计或运营风险；对评论样本能证实的部分引用评论ID"],
  "takeaways": ["可用于新产品的具体设计实验或验证指标，非空泛口号"],
  "feedback": {
    "positive": [{"theme": "样本观察/中文转述", "review_ids": ["本游戏真实review.id"]}],
    "negative": [{"theme": "样本观察/中文转述", "review_ids": ["本游戏真实review.id"]}],
    "caveat": "数量、时间、语言、选择偏差，不能视作总体玩家比例"
  },
  "sources": [{"label": "实际查阅来源", "url": "https://…"}]
}
```

至少 3 个 success_factors、2 个 risks、2 个 takeaways。中文深度内容总计至少 900 汉字（可到 1800），具体到该款产品。覆盖玩法、商业化、成功机制、玩家反馈和可借鉴实验。

读取 description/reviews/images/metadata，必要时浏览官方商店/开发者资料。不要凭旧知识冒充当前版本事实；新作尤其依赖商店介绍。成功原因写成有依据的假设，榜单不证明因果。不要捏造玩家反馈；所有正负反馈需引用当前证据文件里真实 review id。没有评论就明确样本缺失，可用已核实社区链接并清楚标注来源，不能补造评论。不要复制大段第三方原文。截图来自采集证据，不需要自行存图。避免来自其他平台的评论混写。
