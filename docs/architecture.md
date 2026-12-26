# 架构

## 形态

这是一个没有构建步骤的 ESM 插件包，同时包含 Host 与 Client 两部分：

| 文件 | 作用 |
| --- | --- |
| `src/index.js` | Host 入口：组装环境手册、上下文提醒和对话接力；注册模型工具、守卫、系统提示片段以及 `/handbook`、`/better-task` 命令。 |
| `src/handbook.js` | 纯 Node 逻辑：工作区设置、路径校验、文档读取、索引检查和追加式经验记录。 |
| `src/task-optimizer.js` | 工作区存储：上下文优化设置、快捷输入草稿、交接文档和状态校验。 |
| `src/context-runtime.js` | 可选的上下文提醒、按需的询问守卫和 `save_handoff` 工具；从不执行压缩。 |
| `src/client.js` | Client 入口：工具栏、快捷输入与草稿、任务优化入口、环境手册面板、上下文设置。浏览器产物是单文件，由 `window.__ModuleLoader__` 直接加载。 |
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
- `env_handbook read` 和 `record` 拒绝越出手册根目录的路径、逃逸链接、二进制文件和越界大小。
- 规则文档只读；自动记录只写入 `.observations/`，附来源会话、日期和证据，去重，并为单文件和总大小设限。
- 预检凭据是可丢弃的内存状态，不写入会话日志，也不新增事件类型。

## 与 DSH 的接口

当前按 DSH `0.3.0-rc.5` 的接口实现。Client 使用会话标准属性 `useInput`、`inputActions`、`useDocumentPortal`、`useProjection('contextPressure')`，通过 `ctx.remote.commands.execute()` 写入设置和草稿，并通过 `ctx.remote.workspaceFiles.readBytes()` 读取草稿和设置；模型侧使用 Host 的工具、守卫、上下文注入和预步骤事件。DSH 仍是候选版本，升级后应重新验证这些接口。
