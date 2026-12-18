# Roblox（Google Play）

- 平台：Google Play
- 快照日期：2026-12-18
- 排名：2
- 研究键：android-com.roblox.client

## 参考材料

- references/store-evidence.json：商店描述、截图链接、元数据和评论样本。
- references/research-profile.json：产品定位、系统关系、风险与实验建议。

## 运行原型

在本目录执行：

    python3 -m http.server 8000

然后打开 http://127.0.0.1:8000/。也可以直接打开 index.html，但使用本地 HTTP 服务更接近真实网页环境。

原型包括热门体验发现、类型筛选、体验详情、好友动态、头像自定义、Party 状态和 Skyline Obby 六段障碍赛。完成障碍赛会更新本地等级、胜场与 Robux，头像、好友和筛选等进度保存在浏览器本地存储。详细证据、设计推断和边界见 analysis.md。
