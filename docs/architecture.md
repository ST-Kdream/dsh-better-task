# 架构

## 形态

这是一个没有构建步骤的 ESM 插件包，同时包含 Host 与 Client 两部分：

| 文件 | 作用 |
| --- | --- |
| `src/index.js` | Host 入口：组装环境手册、上下文提醒和对话接力；注册模型工具、守卫、系统提示片段以及 `/handbook`、`/better-task` 命令；安装任务上下文并启动本地服务桥。 |
| `src/handbook.js` | 纯 Node 逻辑：工作区设置、路径校验、文档读取、索引检查和追加式经验记录。 |
| `src/task-optimizer.js` | 工作区存储：上下文优化设置、快捷输入草稿、交接文档和状态校验。 |
| `src/context-runtime.js` | 可选的上下文提醒、按需的询问守卫和 `save_handoff` 工具；从不执行压缩。 |
| `src/local-service.js` | 只依赖 Node 内置模块的本地服务：跨工作区的任务/工作区/会话/共享资料存储，后台任务队列，`headless --json` 进程监督和日志。也导出 Host 侧同步读取任务上下文的小函数。 |
| `src/service-bridge.js` | Host 侧启动或连接本地服务、解析并传入当前凭据、轮询待发送结果并写回目标任务会话。 |
| `src/task-context.js` | Host 侧任务上下文：`task_shared` 工具、任务共享资料的系统提示片段，以及任务工作区权限预设在会话上的校准。 |
| `src/client.js` | Client 入口：工具栏、快捷输入与草稿、任务优化入口、环境手册面板、上下文设置，以及侧栏「任务」入口和任务中心主页面。浏览器产物是单文件，由 `window.__ModuleLoader__` 直接加载。 |
| `cordis.patch.yml` | 把包插入 DSH profile 的 bundle 行。 |
| `locale/*.json` | 插件列表中的名称和说明。 |

包名、bundle 行 id 和 Client 模块 id 都是 `dsh-better-task`。

## 可选补丁

### 快捷输入（含草稿）

入口是 `conversation.input.left` 插槽中的「快捷输入」按钮；同一个表单提供「任务说明」和「接续与反馈」两种模板，切换时保留两套已填内容。草稿按工作区保存到 `.dsh/better-task/drafts.json`：写入和删除经短小的 `/better-task` 命令，读取使用 DSH 自带的 `workspaceFiles` 只读能力。已保存的草稿可以是结构化表单，也可以是由对话接力写入的纯文本接力提示词。

确认发送时：

1. 用 `inputActions.setDraft(text)` 把预览文本写入 DSH 自己的输入框；
2. 确认草稿确实成为目标文本后，用 `inputActions.submit()` 提交；
3. 等待输入框状态反馈接受或拒绝，不直接调用模型接口。

这样，新消息仍然是一条普通用户消息，排队和错误显示由 DSH 自己处理。

「接续与反馈」把问题编成有序表、把接下来要做的事编成无序表，适合把一项工作交回给助手继续处理。在提交前，表单会检查附件、当前草稿和是否锁定；它不会为了发送而删除附件。发送成功后，若当前正在编辑一份已保存草稿，会删除该草稿；取消不会改已保存内容。成功后模态框卸载，焦点回到原按钮。

### 上下文利用与对话接力

这是独立可选补丁，默认关闭，状态在同工作区的 `.dsh/better-task/context.json`。设置包括阈值（默认 60%）、决定方式（询问用户、模型自主、用户指定）和用户指定时的选项。

- Host 在 `agent/pre-step` 时通过 `tokenMeter.contextPressure()` 检查上下文占用。达到阈值后，只注入一条带来源标记的提醒（`agent.inject`）；在占用回落到阈值以下并再次越线前不会重复提醒。
- 提醒只列出「使用已有压缩能力」和「进行对话接力」两个方向，并写明插件不提供压缩工具。模型可以使用 DSH 自带的能力，也可以使用用户安装的其他插件。
- 询问模式下，提醒被模型实际领取后，守卫只放行 `ask_user_question`；在收到一次成功的询问结果前，其他工具调用会被拒绝。工具不可用时不会开启拦截，避免锁死。
- 对话接力由 `save_handoff` 完成：把 Markdown 交接文档写入 `.dsh/better-task/handoffs/`，同时写入一条接力草稿。插件不新建或切换会话。

本补丁不修改 `contextPressure`，不自己压缩会话历史，也不注册压缩工具。交接文档和提示词由模型撰写，用户在新会话的快捷输入草稿里审阅后自行发送。

### 任务中心与共享资料

Client 在根作用域注册 `sidebar.panellist` 的 `better-task` 入口（`order: 20`，排在自动化任务之后、内置的「更多」之前）和同名 `main` 主页面。任务页不依赖当前会话：它通过同源 `/better-task-service/rpc` 转发到 Host 的 `local-service`，Host 再用需要的自定义请求头访问回环服务。

任务状态由 `src/local-service.js` 独占写入 `<DSH_HOME>/better-task/service.json`（原子替换），任务页每三秒刷新；共享笔记写入同目录的 `tasks/<id>/shared/notes.md`，上传文件写入 `shared/files/`。文件名、大小和路径进行校验，文件接口当前限制为单文件 2 MB。

- 工作区路径需是已存在的目录；添加任务工作区后，Client 通过 DSH 的 `workspaces.create()` 登记（幂等），使普通工作区/会话界面也能使用。任务页再保存返回的 DSH 工作区 id。
- 新建任务会话使用 DSH 的 `uiWorkspace.connectWorkspace(dshWorkspaceId)`，因此会话由 DSH 工作区控制器真正放入工作区，而不是伪造会话头。之后 Client 把会话写入任务绑定，并通过 `/permission <preset>` 设置原生预设。
- 加入已有会话要求其当前工作目录匹配所绑定的任务工作区。一个会话只在一个任务中；加入只改变任务绑定，不复制会话。
- Host 的 `agent/created` 和 `agent/pre-step` 监听会读取任务状态，并把活会话的原生权限预设校准为所绑工作区的预设。这使任务权限不因手动切换或在任务外打开而偏离。
- `task_shared` 工具只对任务内会话开放数据。`list`/`read` 返回共享笔记和文本文件，`write_notes`/`write_file` 受所绑工作区预设限制：只读预设（包括解析为只读沙箱的自定义预设）拒绝写入。

共享资料不放在某一个工作区内，因此同一任务的多个工作区会话可以通过 Host 工具读取同一份内容；长任务则由服务把笔记和文件目录注入其提示。

### 后台长任务

Host 在插件启动时调用 `ensureLocalService()`：若本机回环地址的 `17645` 端口没有本插件服务，就用 Electron 的 Node 模式脱离启动 `src/local-service.js`；然后用 DSH 的凭据服务解析当前模型凭据，通过内部 RPC 只存进服务内存。凭据不进入 `service.json`、任务日志或发布文件。

- `job.submit` 只接受任务内已存在的工作区，排队后服务异步执行。当前并发为 1。
- 服务工作线程用本机 DSH 可执行文件运行打包的 `@deepseek-ai/dsh` CLI：`--profile headless --json <prompt>`，工作目录是任务工作区，子进程的 `DEEPSEEK_API_KEY` 来自服务内存。模型是 headless profile 的默认模型。
- 服务的输出不使用管道，而是把 stdout/stderr 重定向到 `jobs/<id>/` 下的文件并轮询增量解析，避免平台对子进程管道的限制；`job.log` 是任务页显示的可读摘要，`events.jsonl` 保留原始事件。
- stdout 中的 `session` 事件产生一个后台会话编号，并自动追加到所属任务（`source: "long-task"`）。`final.reason.kind` 不是 `completed` 或退出码非零时任务记失败；成功但 stderr 有提供商提示信息时仍记完成。
- 可选自动发送：`autoSend` 且 `targetSessionId` 指向任务内会话时，后台任务完成会出现在 `deliver.pending`。Host 每 2 秒轮询这些结果；目标会话仍活着时，用 `agent.followup()` 写入一条带自定义来源的结果消息，随后 `deliver.ack`。目标会话不在内存中时保持待发送，等待 DSH 再次打开该会话。
- DSH 卸载插件或退出时只清理 Host 的轮询计时器，不终止本地服务；服务继续处理队列。服务启动时把上次遗留的 `running` 任务标为失败（不会自动重跑），仍为 `queued` 的任务则在启动后继续排队执行。

### 环境手册

Host 维护三个工作区开关：总开关 `enabled`、可选硬开关 `enforce`、经验记录开关 `capture`。只有启用总开关后，另外两个才生效。

- `enabled` 且索引可读时，Host 通过 `systemPrompt.section()` 注入一段简短提醒。它不阻止其他工具。
- `enforce` 同时打开时，同步的 `tools.guard()` 才生效：每个任务在预检前只允许调用 `env_handbook`；读取索引成功后，当前任务的进程内凭据生效；新回合、换工作区、恢复会话或重载后失效。
- `capture` 打开时，`env_handbook` 的 `record` 动作才能向 `.dsh/environments/.observations/` 追加记录。

索引不存在、无法读取、是二进制、超出大小限制或解析失败时，手册不可用；此时不注入提醒，也不拦截工具。一个坏文件不能把用户锁死。

## 为什么守卫是可选的

大多数环境经验适合提醒，而不是硬拦。默认只提醒，让模型自行决定是否查阅以及是否遵循；如果用户需要确保“每个任务至少读过索引”，可以单独开启 `enforce`。这个开关保证的是读取动作和顺序，不是理解或合规。

## 数据与安全边界

- 手册根固定为当前会话工作区的 `.dsh/environments/`；环境手册设置在同工作区的 `.dsh/better-task.json`。
- 快捷输入草稿、上下文设置和交接文档位于 `.dsh/better-task/`；所有写入校验为工作区内路径。
- 任务和后台任务位于 `<DSH_HOME>/better-task/`，包含任务数据、共享资料、日志和待发送状态；这是全局 DSH 数据，不随工作区删除。
- `env_handbook read` 和 `record` 拒绝越出手册根目录的路径、逃逸链接、二进制文件和越界大小。
- 规则文档只读；自动记录只写入 `.observations/`，附来源会话、日期和证据，去重，并为单文件和总大小设限。
- 预检凭据是可丢弃的内存状态，不写入会话日志，也不新增事件类型。
- 本地服务只监听回环地址；HTTP 路由要求自定义请求头，避免普通跨站表单直接写入。它不声明为跨用户隔离屏障：同一操作系统用户下能直接访问本机进程的程序不属于本插件的防护范围。
- 任务会话的权限校准依赖 DSH 原生的 `permissionPresets` 服务，写入共享资料时还会再按预设的沙箱模式拒绝只读写入。该插件不实现另一个沙箱。

## 与 DSH 的接口

当前按 DSH `0.4.0-rc.1` 的接口实现。Client 使用会话标准属性 `useInput`、`inputActions`、`useDocumentPortal`、`useProjection('contextPressure')`、`useProjection('workingDirectory')`，通过 `ctx.remote.commands.execute()` 写入设置和草稿；读取草稿和设置使用 `workspaceFiles.readBytes(sessionId, { path: 绝对路径 }, {}, signal)`。任务中心增加 `sidebar.panellist`/`main` 注册、`useSessions`、`ctx.remote.permissionPresets`、`ctx.workspaces`、`ctx.uiWorkspace`、`ctx.remote.commands.execute()` 和同源 HTTP 路由。Client 的关联服务注入名使用 `remote:commands`、`remote:workspaceFiles`、`remote:permissionPresets`。Host 侧使用 Host 工具、守卫、上下文注入、预步骤事件、`ctx.agents`、`ctx.permissionPresets`、`ctx.credentials`、`ctx.webServer` 和脱离进程。DSH 仍是候选版本，升级后应重新验证这些接口；插件只用 `engines.dsh` 的最低版本作为下限。
