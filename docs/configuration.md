# 配置与使用

## 工作区状态

环境手册的设置按工作区保存，文件是 `<工作区>/.dsh/better-task.json`。默认不存在该文件，效果等同于：

```json
{
  "version": 2,
  "enabled": false,
  "enforce": false,
  "capture": false
}
```

| 字段 | 默认 | 含义 |
| --- | --- | --- |
| `enabled` | `false` | 打开环境手册提示。启用后，模型会收到简短提醒，可自行决定是否读手册。 |
| `enforce` | `false` | 仅当 `enabled` 也为真时有效。强制每个任务在调用其他工具前先成功读取索引。只强制阅读顺序，不保证执行效果。 |
| `capture` | `false` | 仅当 `enabled` 为真时有效。允许任务收尾时向未复核记录追加经过验证的环境经验。 |

关闭 `enabled` 会同时清除 `enforce` 和 `capture`。文件缺失、损坏或版本较旧时，按安全默认值读取；`version` 是设置格式版本，当前为 2，与插件版本无关。

界面上的开关通过 Host 的 `/handbook` 命令写入同一份状态，不使用浏览器 `localStorage`。也可以手动使用：

```text
/handbook status
/handbook enable on
/handbook enable off
/handbook enforce on
/handbook enforce off
/handbook capture on
/handbook capture off
/handbook init
```

`enforce on` 和 `capture on` 都要求先 `enable on`。

## 环境手册目录

根目录是 `<工作区>/.dsh/environments/`。建议结构：

```text
.dsh/environments/
  README.md                 # 索引：有哪些环境、各自何时读
  python/
    README.md               # 共同规则、版本、路径、专题入口
    deep-learning.md
  powershell/
    README.md               # 编码、引号、变量等容易出错的地方
  msvc/
    README.md
```

索引、环境 README 和专题文档由用户自由编写。这是当前最主要的自定义方式：

- 模型通过 `env_handbook` 的 `index` 读取索引并看到环境文件夹；
- 通过 `read` 读取相对于手册根的任意文本文件；
- 手册把具体任务路由到哪个文件，由用户自己的 README 决定；
- 页面里的「创建空白索引」只创建一份说明模板，不会猜测版本、路径或环境事实。

当前没有提供可保存的“常用约束预设编辑”或可改标题布局的配置界面。常用约束是插入后可编辑的初始文本；后续若增加自定义项，应同步更新本节与 `CHANGELOG.md`。

## 经验记录

记录写入 `<工作区>/.dsh/environments/.observations/<环境>.md`，只追加，不改规则文档。每条包含环境、类型、标题、说明、证据、日期和来源会话，标记为「未复核」。

开启 `capture` 只是允许模型在收尾时调用记录工具，不保证它一定记录。不要把未复核记录当成可信指令；验证后再整理进规则文档。

## 上下文利用与对话接力

设置按工作区保存在 `<工作区>/.dsh/better-task/context.json`，默认关闭：

```json
{
  "version": 1,
  "enabled": false,
  "thresholdPercent": 60,
  "mode": "ask",
  "userChoice": "relay"
}
```

| 字段 | 默认 | 含义 |
| --- | --- | --- |
| `enabled` | `false` | 是否在上下文占用达到阈值时向模型注入提醒。 |
| `thresholdPercent` | `60` | 1–99 的整数；达到这个估算占比时提醒。 |
| `mode` | `ask` | `ask` 使用前询问用户；`model` 模型自主决定；`user` 用户直接指定。 |
| `userChoice` | `relay` | 仅 `mode: "user"` 使用：`compact` 或 `relay`。 |

达到阈值后的行为：

- 只注入一条提醒，不自动压缩，也不修改对话历史。
- `ask` 模式下，模型领取提醒后必须先用 `ask_user_question` 询问，未得到结果前其他工具会被守卫拦住。
- 压缩能力来自 DSH 或用户另外安装的插件；`dsh-better-task` 不提供压缩工具，也没有自己的压缩实现。
- 选择对话接力时，模型用 `save_handoff` 写两份内容：交接文档 `<工作区>/.dsh/better-task/handoffs/handoff-*.md`，以及一条接力提示词草稿。不会自动开新会话。
- 如果当前上下文占用低于阈值，本轮提醒状态会重置，方便下一次越线时再提醒。

## 任务中心与后台长任务

任务中心是 DSH 全局功能，数据放在 DSH 数据目录（`DSH_HOME`，通常是 `~/.dsh`）的 `better-task/`，不随某个工作区或会话删除：

```text
<DSH 数据目录>/better-task/
  service.json                         # 任务、工作区、会话绑定和后台任务状态
  tasks/<任务 id>/shared/
    notes.md                           # 共享笔记
    files/                             # 共享文件（可含子目录）
  jobs/<后台任务 id>/
    job.log                            # 可读日志（任务页显示这份）
    events.jsonl                       # 原始 headless JSON 事件
    stderr.log                         # headless 的标准错误
```

任务状态的主要字段：

- 任务：`id`、`title`、`description`、时间戳。
- 工作区条目：`id`、`path`、`name`、`preset`，以及可选的 `dshWorkspaceId`（由 DSH 工作区登记返回）。`preset` 是 DSH 原生权限预设的键，不是插件自定义的权限等级。
- 会话条目：`sessionId`、`workspaceId`、`title`、`source`（`linked` 或 `long-task`）。
- 后台任务：`id`、`taskId`、`workspaceId`、`title`、`prompt`、`estimatedHours`、`autoSend`、可选的 `targetSessionId`，以及状态、时间戳、`sessionId`、结果、错误和投递确认字段。

### 工作区与权限

- 一个任务可以添加多个已存在的目录作为工作区；添加时登记为 DSH 工作区，便于普通界面与任务界面共用会话。
- 每个工作区独立选择一个 DSH 原生预设。高风险预设（完全访问、自动审核等）在任务页选择和修改时需要额外确认。
- 新任务会话绑定到一个工作区，并通过该工作区的原生预设运行。任务会话打开时以及每次模型步前，Host 会按绑定的工作区预设校准原生权限；因此任务会话中手动改动的权限会被重新校准。
- `task_shared` 的模型写入只在所绑工作区的预设不是只读沙箱时允许；`read-only` 或解析为只读沙箱的自定义预设会拒绝写入。用户可以始终从任务页编辑笔记和管理文件。

### 后台任务

- 后台任务只接受已经选定的任务工作区；提示、工作区和预计小时数保存在任务状态中。任何任务都能提交，预计小时数只是展示用估算。
- 当前队列一次只运行一个后台代理，使用独立 `headless` profile 的默认模型。它不复用桌面会话里选中的模型，不使用 `task_shared` 工具；提交时会把共享笔记和共享文件目录写入提示上下文。
- 完成会记录最终文本和后台会话编号。`autoSend` 默认关闭；开启时必须选一个任务内会话。DSH 开启且该会话可接收时，Host 每 2 秒检查完成结果并发送，成功发送后在任务状态中确认。若 DSH 当时关闭，结果保持待发送，等 DSH 再次打开并恢复该会话后发送。
- 取消只对排队中或运行中的后台任务有效。正在运行的代理被终止后状态为 `cancelled`，已产生的日志保留。
- 删除任务会删除该任务的后台任务记录和 `jobs/<id>/` 日志目录；不会删除会话、DSH 工作区、共享笔记或共享文件。
- 模型凭据由 Host 从 DSH 凭据服务解析，并只放在常驻服务进程的内存中；不会写入 `service.json`、任务文件或日志。DSH 关闭后已启动的服务进程继续持有凭据。
- 本地服务只监听本机回环地址的 `17645` 端口。浏览器通过插件注册的同源 `/better-task-service/rpc` 转发，并携带 `X-DSH-Better-Task: 1` 请求头；直接访问本地服务也需要同一请求头。

## 快捷输入

入口按钮名为「快捷输入」。每次打开可切换模板：

没有 Host 设置。每次打开都是新表单，取消后不改输入框，成功发送或取消后清空。顶部可切换模板：

- **任务说明**：背景、核心/其他任务、约束、提示。至少一条非空任务才能发送。
- **接续与反馈**：背景与当前进展、需要反馈的问题、接下来要做的事、提示。问题按序号输出，下一步按无序清单输出；至少一个问题或一条下一步才能发送。

切换模板只改变正在编辑的模块，已填写的任务、约束、问题和下一步内容仍保留在本次表单里。

### 草稿

草稿按工作区保存在 `<工作区>/.dsh/better-task/drafts.json`，支持三种内容：

- `structured`：任务说明或接续与反馈的完整表单状态，包括模板、各行文本、核心标记等。
- `relay`：对话接力生成的纯文本提示词，可关联一份交接文档。

条目字段为 `id`、`kind`、`title`、时间戳，以及草稿类型对应的 `state`/`template` 或 `text`/`handoffPath`。标题可以由插件从第一项非空内容自动生成，不需要单独填写。

界面行为：

- 底部有取消、保存草稿和确认发送。打开已有草稿后再次保存会更新同一份草稿。
- 「新建」回到空白任务说明表单。取消只关闭编辑器，不删除已保存的草稿，也不改输入框。
- 发送成功会删除正在编辑的那份草稿；发送被拒绝或失败时草稿仍在。
- 有附件时拒绝发送并保留表单；输入框已有文字时必须显式确认替换。
- 草稿只保存表单或提示词内容，不保存输入框附件、文件引用或撤销历史。
