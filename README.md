# Token 用量统计 (dsh-model-token-stats)

在 DeepSeek Harness 的侧边栏添加「Token 用量」入口，统计**每个模型**的 token 消耗，可按**天**或按**小时**查看。

![Token 用量页面](docs/preview.png)

## 安装

需要 DSH 0.3.x（`engines.dsh` 为 `^0.3.0-rc.4`）。

- 在 DSH 的 **插件 → 添加插件** 中输入 `dsh-model-token-stats`
- 命令行：`dsh plugin --profile <profile> add dsh-model-token-stats`
- 从 GitHub 安装：`dsh plugin --profile <profile> add github:zhengchen0914/dsh-model-token-stats`

安装后从侧边栏的 **Token 用量** 打开。

## 使用

1. 在左侧边栏点击 **Token 用量** 图标（柱状图图标）。
2. 用「按天 / 按小时」切换统计粒度。
3. 用范围按钮选择时间窗口：按天可选近 7 天、近 30 天、全部；按小时可选近 24 小时、近 72 小时、全部。
4. 页面展示：
   - 汇总卡片：总 Token、未缓存输入、缓存读（附缓存命中率）、输出、调用次数；当所选范围有提供方上报缓存写（`cacheWriteTokens > 0`）时才额外显示「缓存写」；
   - 用量趋势：按所选粒度堆叠的柱状图。**点击（或键盘选中）柱条**，下方显示该时段各模型的明细表；悬停仍会显示原生提示。长序列打开时自动定位到最新时段，可左右滚动查看更早时段。图表右上角的「按模型 / 按分组」开关可切换拆分维度；
   - **分组汇总**：把模型选择器里同一 provider 分组下的多个模型合并统计（显示 provider 显示名，例如 `DeepSeek Account`），列出模型数、调用次数、未缓存输入、缓存读、缓存命中率、输出、总 Token 与占比，末尾为全部分组合计；
   - 模型明细：每个模型的未缓存输入、缓存读、**缓存命中率**、缓存写（仅上报时显示）、输出、合计与占比，末尾为全部模型合计；表头悬停可看命中率公式；
   - 时段明细（可展开）：仅列出有 token 用量的时段，按时间倒序，显示每个时段的精确数字；
   - 页脚：缓存中的会话数、本次扫描的会话数、缓存恢复数、更新时间与统计口径说明。
5. 「刷新」会重新检查已变化的会话日志并更新统计；同一筛选条件下刷新时保留旧数据直到新数据返回，切换粒度或范围时先显示加载态，不会把旧范围数据显示在新选择下。

## 统计口径

- 数据来自本机持久化的会话日志（`assistant/message` 与 `assistant/attempt` 事件中模型上报的 `usage`），口径与 DSH 内置 `tokenMeter` 的 `tokenUsage` 投影一致：同一 turn/step 的较新样本替换旧样本，`llm/retry-started` 后重试的用量会累加。
- **总 Token** = 未缓存输入 + 缓存读 + 缓存写 + 输出。`reasoningTokens` 是 `outputTokens` 的子集，不重复相加。
- **缓存命中率** = 缓存读 ÷ (未缓存输入 + 缓存读 + 缓存写)。模型明细、柱条时段明细和时段明细都带这一列；分母为 0 时显示 `—`。
- `cacheWriteTokens` 是可选字段，只有部分提供方（显式缓存计费）会上报；DeepSeek 等自动缓存只上报缓存读。未上报时按 0 参与计算，且页面会隐藏「缓存写」卡片和列，避免一直显示无意义的 0。
- 归属模型取 `assistant/message` 的 `message.source.provider/model`；`assistant/attempt` 没有 message，则取该会话此前最近的 `model/selection`、`request/context` 或 `request/header` 路由。
- 时间取用量事件提交时的时间戳，按**运行 DSH 的这台机器的本地时区**归入天或小时桶。
- fork 继承的历史事件（`inheritedEventCount` 之前的部分）不重复计数。
- 只统计 DSH 会话持久化中当前可见的会话；被删除的会话不会计入。
- 模型颜色按全时段用量排名分配，切换范围或粒度时保持不变。分组颜色同理，按全时段分组用量排名分配。
- 分组 = 模型所属的 provider 路由（与模型选择器中的分组一致）；分组名优先用 provider 的 displayName，取不到时退回 provider id。分组统计、分组趋势与柱条时段的分组明细都由同一份会话日志数据聚合而来。
- 零 token 的调用仍计入「调用次数」，但不出现在模型表中；模型表下方会注明未上报 token 用量的调用次数。

## 限制

- 只读取本机会话日志，不访问任何网络服务；不上报、不修改会话内容。
- 未上报 usage 的模型调用无法计入 token；这类调用只在调用次数中体现。
- 缓存：会话的 token 提取结果保存在 `$DSH_HOME/storages/dsh-model-token-stats/session-cache.v1.json`（DSH 默认是 `C:\Users\<你>\.dsh\storages\...`）。内存缓存按会话 revision 失效；**重启 DSH 后会先加载磁盘缓存，只重新读取 revision 有变化的会话**。首次使用、删除缓存文件或 `CACHE_VERSION` 升级后需要全量扫描一次；缓存文件不保存消息正文，删除它即可强制重建。
- 单个会话读取失败时不会把失败结果写入缓存：下次请求会重试，页面顶部会显示「统计可能不完整」的警告，页脚仍显示失败数。
- 趋势图最多显示 5000 个时段桶；超过时顶部会提示「趋势图仅显示部分时段」，但汇总数字和模型表始终覆盖所选范围的完整数据。
- 统计数字为提供方上报的原始 token 数，不包含任何价格或费用换算。

## 结构

- `index.js`：Host 插件。注册 `/api/token-usage-stats/stats` 的已认证 fetch 路由；读取 `sessionQuery` / `sessionPersistence`，按会话 revision 缓存并聚合，返回 `totals`、`models`（含稳定的 `colorIndex`）、`buckets` 与 `meta`。
- `client.js`：Client 插件。注册 `sidebar.panellist` 图标和 `main` 页面。
- `cordis.patch.yml`：bundle 的 loader 补丁。
- `locale/en.json`、`locale/zh.json`：插件管理器的显示元数据。
- `icon.svg`：插件图标。
- `docs/preview.png`：运行界面截图。

## 许可

MIT
