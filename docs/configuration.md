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
