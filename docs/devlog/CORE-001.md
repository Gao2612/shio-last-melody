# CORE-001 · 结局状态机与存档加固

【本次目标】
按开发说明书第 12.1 节，只针对 CORE-001：统一结局状态机、终曲演奏凭证、加速记录强一致、存档恢复。

【完成项目】
- `src/rules.js` 重写为 schemaVersion 2 的核心规则模块：
  - `confirmAcceleration()`：只有二次确认后调用，写入不可撤销（保留 `useAcceleration` 别名）。
  - `completeStage()`：所有校验在写入前完成，失败不改变状态；错误带 `code`。
    - 结果为 `ACCELERATED` 但本关没有确认记录 → 拒绝（`ACCEL_NOT_CONFIRMED`）。
    - 终章必须附带引擎生成的演奏凭证（`finalePerformed` + `performance`：所有音符已判定、播放时长 ≥ 歌曲时长）→ 否则拒绝（`FINALE_NOT_PERFORMED`）。终章加速同样需要凭证，只免分数门槛。
  - `resolveEnding()`：只会返回 `HAPPY` / `BAD` / `null`（未合法完成）。
  - `loadRun()`：严格校验 + V0.1（version 1）→ V2 迁移；畸形数据返回 `null`。加速标记取「主存档 ∪ 已完成结果中的加速 ∪ 独立加速日志」的并集，任何来源出现过都不能清零。
  - `addAttemptTime()` / `pendingAttemptMs`：失败重试时间写入存档，刷新后不丢。
  - `canSubmitLeaderboard()` / `addRankEntry()`：自定义谱面周目不进榜；同一周目同一关只记一次（幂等）。
  - `runId` 改用 `crypto.randomUUID()`。
  - `chartHash()`：谱面指纹（FNV-1a，非安全签名）。
- `src/engine.js`：曲目播放结束时生成演奏凭证与 `mode`。
- `src/app.js`：改用 `loadRun`；独立保存 `shio.fastlog.v1`；确认加速后立即落盘；启动时若当前关已确认加速但未结算（崩溃），自动继续加速流程（终章则进入免门槛演奏）。

【修改文件】
`src/rules.js`、`src/engine.js`、`src/app.js`、`tests/rules.test.cjs`（仅夹具）、新增 `tests/core.test.cjs`、本文件。

【运行及测试命令】
```bash
node --test tests/*.test.cjs
```

【测试结果】
25 项全部通过（原 8 项 + 新增 17 项，覆盖 T01–T10、T12、存档迁移与畸形数据）。
浏览器冒烟：取消加速不留标记；确认加速后跳关；刷新后加速标记与进度保留。

关于原有测试：`tests/rules.test.cjs` 的 `clear()` 夹具原本可以不演奏就结算终章——这正是 CORE-001 要堵住的漏洞（T08）。因此只给夹具补上合法的演奏凭证，8 项原断言一条未改、一条未删。

【是否影响 P0 规则】否。只是让 P0 规则由核心层强制执行，而不再只靠 UI 流程。

【已知问题】
- 本地存档仍可被手工改写；独立加速日志只能防「误恢复」，不能防有意作弊（正式榜需服务端，见 RANK-001）。
- 演奏凭证由客户端生成，只防止绕过演奏流程的直接调用，不构成防作弊。
- T11（暂停/切后台计时）属于引擎层，留给 ENGINE-001。

【下一步优先事项】
UI 重构（独立画面：标题 / 剧情 / 关卡准备 / 演奏 / 结算 / 结局 / 排行 / 设置），然后 ENGINE-001。
