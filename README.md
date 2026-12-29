# Token 用量统计 (dsh-model-token-stats)

在 DeepSeek Harness 的侧边栏添加「Token 用量」入口，统计**每个模型**的 token 消耗，可按**天**或按**小时**查看。


## 安装

需要 DSH 0.4.x（`engines.dsh` 为 `^0.4.0-rc.1`）。DSH 0.3.x 请使用旧版 0.1.1。

- 在 DSH 的 **插件 → 添加插件** 中输入 `dsh-model-token-stats`
- 命令行：`dsh plugin --profile <profile> add dsh-model-token-stats`
- 从 GitHub 安装：`dsh plugin --profile <profile> add github:zhengchen0914/dsh-model-token-stats`

安装后从侧边栏的 **Token 用量** 打开。

## 使用

1. 在左侧边栏点击 **Token 用量** 图标（柱状图图标）。
2. 用「按天 / 按小时」切换统计粒度。
3. 按天可选近 7 天、近 30 天、全部；按小时可选近 24 小时、近 72 小时或全部（日概览）。
4. 页面展示：
   - 顶部总量与构成条始终对应查询范围。选中柱条后，下方表格只看选中时段，标题标明时间。点击图例筛选，点「清除筛选」恢复。
   - 选择「按模型 / 按分组」拆分趋势，超过五项时合并长尾为「其他」。展开分组查看组内模型，点击表头按总量、调用次数或缓存命中率排序。占比分母为当前表格合计。
   - 全历史按面板宽度合并自然日，标注每柱天数。选中多日柱后点「放大时段」，选中单日后可查看当天所有模型的小时数据。
   - 时段明细展示当前趋势范围内有调用的时段，跟随图例筛选。可点时间选择对应柱条。
   - 页脚：缓存中的会话数、本次扫描的会话数、缓存恢复数、更新时间与统计口径说明。
5. 「刷新」会重新检查已变化的会话日志并更新统计；同一筛选条件下刷新时保留旧数据直到新数据返回，切换粒度或范围时先显示加载态，不会把旧范围数据显示在新选择下。

## 统计口径

- 调用数统计本地日志中有 `assistant/message` 或 `assistant/attempt` 结算记录的尝试，不等于供应商账单请求数。同一 turn/step 的修订只计一次，以最后有效用量为准，归到最后结算的时段。`llm/retry-started` 或带 `finish` 的 `assistant/attempt` 结束当前尝试；之后的结算另计。仅出现重试标记不计调用。
- **总 Token** = 未缓存输入 + 缓存读 + 缓存写 + 输出。`reasoningTokens` 是 `outputTokens` 的子集，不重复相加。
- **缓存命中率** = 缓存读 ÷ (未缓存输入 + 缓存读 + 缓存写)。模型明细、柱条时段明细和时段明细都带这一列；分母为 0 时显示 `—`。
- `cacheWriteTokens` 是可选字段，只有部分提供方（显式缓存计费）会上报；DeepSeek 等自动缓存只上报缓存读。未上报时按 0 参与计算，且页面会隐藏「缓存写」卡片和列，避免一直显示无意义的 0。
- 归属模型取 `assistant/message` 的 `message.source.provider/model`；`assistant/attempt` 没有 message，则取该会话此前最近的 `model/selection`、`request/context` 或 `request/header` 路由。
- 时间取用量事件提交时的时间戳，按**运行 DSH 的这台机器的本地时区**归入天或小时桶。
- fork 继承的历史事件（`inheritedEventCount` 之前的部分）不重复计数。
- 只统计 DSH 会话持久化中当前可见的会话；被删除的会话不会计入。
- 模型颜色由 provider 和模型 ID 决定，分组颜色由 provider ID 决定，不随排名改变。
- 分组 = 模型所属的 provider 路由（与模型选择器中的分组一致）；分组名优先用 provider 的 displayName，取不到时退回 provider id。分组统计、分组趋势与柱条时段的分组明细都由同一份会话日志数据聚合而来。
- **调用次数 = 已上报 + 未上报**。明确返回输入和输出均为 0 也算已上报。没有有效用量的尝试只计调用，不估算 Token；整行都未上报时显示 `—`。混合时只对已上报部分计算 Token、占比和命中率，行内标出未上报次数。

## 限制

- 只读取本机会话日志，不访问任何网络服务；不上报、不修改会话内容。
- 缓存：用量结果保存在 `$DSH_HOME/storages/dsh-model-token-stats/session-cache.v2.json`，不保存消息正文。旧缓存没有未上报记录，升级到 0.1.3 后首次打开需重建一次；之后重启复用缓存，仅重读新增或变化的会话。缓存重建不修改原始日志。
- 单个会话读取失败时不会把失败结果写入缓存：下次请求会重试，页面顶部会显示「统计可能不完整」的警告，页脚仍显示失败数。
- 完整历史概览保留首尾有调用的日期，自动合并多日；末柱可能不足标注的天数。峰值指当前图表单柱最大值。
- 统计数字为提供方上报的原始 token 数，不包含任何价格或费用换算。

## 结构

- `index.js`：Host 插件。注册 `/api/token-usage-stats/stats` 的已认证 fetch 路由；读取 `sessionQuery` / `sessionPersistence`，按会话 revision 缓存并聚合，返回 `totals`、`models`（含稳定的 `colorIndex`）、`buckets` 与 `meta`。
- `client.js`：Client 插件。注册 `sidebar.panellist` 图标和 `main` 页面。
- `cordis.patch.yml`：bundle 的 loader 补丁。
- `locale/en.json`、`locale/zh.json`：插件管理器的显示元数据。
- `icon.svg`：插件图标。
- `docs/preview.png`：0.1.3 的匿名历史示意图，不代表新版布局。

## 回归测试

在项目目录运行 `npm test`。测试通过插件注册的统计接口读取合成事件，使用独立临时缓存，不访问真实会话。

## 许可

MIT
