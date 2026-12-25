# 架构

## 形态

这是一个没有构建步骤的 ESM 插件包，同时包含 Host 与 Client 两部分：

| 文件 | 作用 |
| --- | --- |
| `src/index.js` | Host 入口：注册模型工具、可选的预检守卫、系统提示片段和 `/handbook` 命令。 |
| `src/handbook.js` | 纯 Node 逻辑：工作区设置、路径校验、文档读取、索引检查和追加式经验记录。 |
| `src/client.js` | Client 入口：输入框工具栏按钮、结构化输入对话框、环境手册面板。浏览器产物是单文件，由 `window.__ModuleLoader__` 直接加载。 |
| `cordis.patch.yml` | 把包插入 DSH profile 的 bundle 行。 |
| `locale/*.json` | 插件列表中的名称和说明。 |

包名、bundle 行 id 和 Client 模块 id 都是 `dsh-better-task`。

## 两个独立补丁

### 结构化输入

纯 Client 功能，不读写 Host 状态。入口是 `conversation.input.left` 插槽中的按钮；同一个表单提供「任务说明」和「接续与反馈」两种模板，切换时保留两套已填内容。确认发送时：

1. 用 `inputActions.setDraft(text)` 把预览文本写入 DSH 自己的输入框；
2. 确认草稿确实成为目标文本后，用 `inputActions.submit()` 提交；
3. 等待输入框状态反馈接受或拒绝，不直接调用模型接口。

这样，新消息仍然是一条普通用户消息，排队和错误显示由 DSH 自己处理。

「接续与反馈」把问题编成有序表、把接下来要做的事编成无序表，适合把一项工作交回给助手继续处理。在提交前，表单会检查附件、当前草稿和是否锁定；它不会为了发送而删除附件。提交成功或取消后，模态框卸载，焦点回到原按钮。

### 环境手册

Host 维护三个工作区开关：总开关 `enabled`、可选硬开关 `enforce`、经验记录开关 `capture`。只有启用总开关后，另外两个才生效。

- `enabled` 且索引可读时，Host 通过 `systemPrompt.section()` 注入一段简短提醒。它不阻止其他工具。
- `enforce` 同时打开时，同步的 `tools.guard()` 才生效：每个任务在预检前只允许调用 `env_handbook`；读取索引成功后，当前任务的进程内凭据生效；新回合、换工作区、恢复会话或重载后失效。
- `capture` 打开时，`env_handbook` 的 `record` 动作才能向 `.dsh/environments/.observations/` 追加记录。

索引不存在、无法读取、是二进制、超出大小限制或解析失败时，手册不可用；此时不注入提醒，也不拦截工具。一个坏文件不能把用户锁死。

## 为什么守卫是可选的

大多数环境经验适合提醒，而不是硬拦。默认只提醒，让模型自行决定是否查阅以及是否遵循；如果用户需要确保“每个任务至少读过索引”，可以单独开启 `enforce`。这个开关保证的是读取动作和顺序，不是理解或合规。

## 数据与安全边界

- 手册根固定为当前会话工作区的 `.dsh/environments/`；设置在同工作区的 `.dsh/better-task.json`。
- `env_handbook read` 和 `record` 拒绝越出手册根目录的路径、逃逸链接、二进制文件和越界大小。
- 规则文档只读；自动记录只写入 `.observations/`，附来源会话、日期和证据，去重，并为单文件和总大小设限。
- 预检凭据是可丢弃的内存状态，不写入会话日志，也不新增事件类型。

## 与 DSH 的接口

当前按 DSH `0.3.0-rc.5` 的接口实现。Client 使用会话标准属性 `useInput`、`inputActions`、`useDocumentPortal`，通过 `ctx.remote.commands.execute()` 调用 Host 的 `/handbook` 命令读取和修改环境手册设置；模型侧使用同一个 Host 逻辑的服务函数。DSH 仍是候选版本，升级后应重新验证这些接口。
