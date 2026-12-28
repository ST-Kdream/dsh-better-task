(function () {
  window.__ModuleLoader__.load({
    id: 'dsh-better-task',
    factory(require) {
      const React = require('react')
      const h = React.createElement
      const { useEffect, useMemo, useRef, useState } = React
      const NS = 'betterTask'

      const zh = {
        'toolbar.structure': '快捷输入',
        'toolbar.optimize': '任务优化',
        'structure.title': '快捷输入',
        'structure.subtitle': '选择模板或草稿，确认后直接发送。',
        'drafts.button': '草稿',
        'drafts.empty': '还没有保存的草稿。填好表单后点「保存草稿」。',
        'drafts.loading': '正在读取草稿…',
        'drafts.loadError': '草稿读取失败',
        'drafts.kind.task': '任务说明',
        'drafts.kind.handoff': '接续与反馈',
        'drafts.kind.relay': '接力提示词',
        'drafts.open': '打开',
        'drafts.delete': '删除',
        'drafts.deleteConfirm': '删除这份草稿吗？',
        'drafts.new': '新建',
        'drafts.save': '保存草稿',
        'drafts.saving': '保存中…',
        'drafts.saved': '草稿已保存。',
        'drafts.deleted': '草稿已删除。',
        'drafts.saveFailed': '保存草稿失败',
        'drafts.current': '正在编辑草稿：',
        'drafts.unsaved': '未保存',
        'relay.editor.label': '接力提示词',
        'relay.editor.placeholder': '对话接力生成的提示词会出现在这里，可以直接修改后保存或发送。',
        'relay.handoff': '关联交接文档',
        'relay.required': '接力提示词不能为空。',
        'hub.title': '任务优化',
        'hub.subtitle': '按需打开可选补丁，不改变默认任务流程。',
        'hub.handbook.title': '环境手册',
        'hub.handbook.desc': '让模型参考工作区里的环境说明；默认只是提醒，可按需开启强制预检。',
        'hub.context.title': '上下文利用与对话接力',
        'hub.context.desc': '达到设定占比时提醒模型，由模型或你决定压缩上下文，或生成交接文档和快捷输入草稿。',
        'hub.long.title': '任务与后台长任务',
        'hub.long.desc': '打开任务中心：管理任务里的会话、共享资料、工作区权限，并提交可脱离 DSH 运行的后台长任务。',
        'hub.open': '打开',
        'context.title': '上下文利用与对话接力',
        'context.subtitle': '达到阈值时通过上下文注入提醒；插件不会自动压缩，也不保证模型一定行动。',
        'context.current': '当前上下文占用',
        'context.noUsage': 'DSH 尚未提供当前上下文用量。',
        'context.enabled': '启用上下文提醒',
        'context.enabled.desc': '达到阈值后向模型注入一条提醒。默认关闭；插件本身不提供压缩工具或算法。',
        'context.threshold': '提醒阈值（%）',
        'context.threshold.desc': '上下文估算占用达到这个百分比时提醒。默认 60，可设 1–99。',
        'context.mode': '决定方式',
        'context.mode.ask': '使用前询问用户',
        'context.mode.ask.desc': '模型必须先用询问功能让你选择；在此之前不能继续其他工具或操作。',
        'context.mode.model': '模型自主决定',
        'context.mode.model.desc': '模型根据当前可用能力自行选择压缩上下文或对话接力。',
        'context.mode.user': '用户直接指定',
        'context.mode.user.desc': '模型不再询问，直接执行你选定的方式。',
        'context.choice': '指定方式',
        'context.choice.compact': '压缩上下文',
        'context.choice.compact.desc': '使用当前可用的压缩能力。插件不提供压缩工具；若没有可用能力，应告知用户自行执行 /compact。',
        'context.choice.relay': '对话接力',
        'context.choice.relay.desc': '生成交接文档，并把接力提示词保存到快捷输入的草稿。',
        'context.save': '保存设置',
        'context.saved': '上下文优化设置已保存。',
        'context.saveFailed': '保存上下文优化设置失败',
        'context.thresholdError': '提醒阈值必须是 1–99 的整数。',
        'context.loading': '正在读取设置…',
        'context.footnote': '提醒只是可选辅助；模型是否压缩、是否接力取决于可用能力和模型判断。',
        'taskNav': '任务',
        'tasks.title': '任务',
        'tasks.subtitle': '把多个会话、共享资料和多个工作区组织成一个任务；每个会话运行在所绑工作区的原生权限预设下。',
        'tasks.newTitle': '新任务名称',
        'tasks.newDescription': '这个任务要完成什么…',
        'tasks.create': '创建任务',
        'tasks.empty': '还没有任务。',
        'tasks.choose': '从左侧选择一个任务，或先创建一个。',
        'tasks.save': '保存',
        'tasks.delete': '删除任务',
        'tasks.deleteConfirm': '删除这个任务？会话、工作区和共享文件不会被删除。',
        'tasks.workspaces': '工作区',
        'tasks.addWorkspace': '添加工作区',
        'tasks.path': '目录路径',
        'tasks.pathPlaceholder': '例如 C:\\work\\project',
        'tasks.chooseDir': '选择目录…',
        'tasks.preset': '权限预设',
        'tasks.removeItem': '移除',
        'tasks.removeConfirm': '移除这个工作区？没有会话绑定它时才能移除。',
        'tasks.sessions': '会话',
        'tasks.newSession': '新建任务会话',
        'tasks.sessionTitle': '会话标题（可选）',
        'tasks.workspace': '所属工作区',
        'tasks.addExisting': '加入已有会话',
        'tasks.pickExisting': '选择会话…',
        'tasks.open': '打开',
        'tasks.background': '后台',
        'tasks.removeSession': '移出任务',
        'tasks.removeSessionConfirm': '把这个会话移出任务？不会删除会话本身。',
        'tasks.shared': '共享资料',
        'tasks.notes': '共享笔记',
        'tasks.saveNotes': '保存笔记',
        'tasks.upload': '添加文件',
        'tasks.noFiles': '还没有共享文件。',
        'tasks.deleteFileConfirm': '删除这个共享文件？',
        'tasks.longTask': '后台长任务',
        'tasks.longDesc': '由本地服务运行，DSH 关闭后仍继续，完成后可选自动发消息。任何任务都可提交，预计达到 3 小时及以上时更建议使用。',
        'tasks.jobTitle': '后台任务名称（可选）',
        'tasks.prompt': '任务提示',
        'tasks.promptPlaceholder': '交给后台无界面 DSH 代理完整完成的任务…',
        'tasks.estimate': '预计小时数',
        'tasks.autoSend': '完成后自动发消息',
        'tasks.targetSession': '接收结果的会话',
        'tasks.submit': '提交后台任务',
        'tasks.jobs': '后台任务队列',
        'tasks.noJobs': '还没有后台任务。',
        'tasks.showLog': '查看日志',
        'tasks.hideLog': '收起日志',
        'tasks.refreshLog': '刷新日志',
        'tasks.cancel': '取消任务',
        'tasks.cancelConfirm': '取消这个后台任务？',
        'tasks.needPath': '请先选择或填写工作区目录。',
        'tasks.cwdMismatch': '该会话的工作目录与所选工作区不一致，请选择匹配的工作区。',
        'tasks.status.queued': '排队中',
        'tasks.status.running': '运行中',
        'tasks.status.completed': '已完成',
        'tasks.status.failed': '失败',
        'tasks.status.cancelled': '已取消',
        'tasks.notice': '已更新',
        'tasks.serviceDown': '本地任务服务暂时不可用，请稍后重试。',
        'tasks.retry': '重试',
        'tasks.needWorkspace': '先为任务添加工作区。',
        'tasks.needTransport': '要新建任务会话，DSH 里至少要先有一个已有会话作为命令入口。',
        'tasks.chooseWorkspace': '选择工作区…',
        'tasks.chooseTarget': '选择接收会话…',
        'tasks.riskConfirm': '这个权限预设会显著放宽沙箱或自动审批权限，确定应用到该工作区吗？',
        'tasks.backend': '后台会话',
        'tasks.logNote': '日志由本地服务写入。',
        'tasks.noLog': '尚无日志。',
        'template.label': '模板',
        'template.task': '任务说明',
        'template.handoff': '接续与反馈',
        'background.label': '背景',
        'background.placeholder': '补充必要的上下文、现状，以及已经尝试过什么…',
        'tasks.label': '任务',
        'tasks.help': '星标是核心任务，可标记多个；核心任务会排在前面。',
        'tasks.add': '添加任务',
        'tasks.remove': '删除这条任务',
        'tasks.star': '设为核心任务',
        'tasks.unstar': '取消核心标记',
        'tasks.placeholder': '这一条要完成什么？',
        'constraints.label': '约束',
        'constraints.placeholder': '一定要遵守的限制…',
        'constraints.add': '添加约束',
        'constraints.remove': '删除这条约束',
        'constraints.quick': '常用约束，点一下加入',
        'constraint.1': '整理好自己的文件，不要留下临时文件。',
        'constraint.2': '只修改任务明确要求的内容，其他内容保持不动。',
        'constraint.3': '删除文件走回收站，不要永久删除。',
        'constraint.4': '下载依赖时优先使用可信镜像。',
        'hints.label': '提示',
        'hints.placeholder': '参考做法、需要留意的文件、验收线索…',
        'handoff.background.label': '背景与当前进展',
        'handoff.background.placeholder': '说明发生了什么、目前到哪一步，以及有什么已知结果…',
        'handoff.questions.label': '需要反馈的问题',
        'handoff.questions.help': '把需要对方回答或确认的事项逐条列出来。',
        'handoff.questions.placeholder': '需要确认什么？',
        'handoff.questions.add': '添加问题',
        'handoff.questions.remove': '删除这个问题',
        'handoff.next.label': '接下来要做的事',
        'handoff.next.help': '按顺序列出接下来的工作。',
        'handoff.next.placeholder': '下一步要做什么？',
        'handoff.next.add': '添加事项',
        'handoff.next.remove': '删除这条事项',
        'handoff.required': '至少填写一个问题或一条接下来要做的事。',
        'preview.label': '将发送的内容',
        'preview.empty': '至少填写一条任务后，这里会显示完整文本。',
        'preview.emptyHandoff': '至少填写一个问题或一条接下来要做的事后，这里会显示完整文本。',
        'confirm': '确认并发送',
        'cancel': '取消',
        'close': '关闭',
        'replace.label': '我确认替换输入框里已有的文字',
        'attachments.block': '输入框里有附件。请先移除附件再发送，表单内容会保留。',
        'busy.block': '输入框正在提交另一条内容，请等它结束后再试。',
        'required': '至少填写一条任务。',
        'sending': '正在发送…',
        'send.failed': '发送未被接受。请查看输入框的错误提示；表单内容还在。',
        'queue.note': '会话正在忙时，会按普通排队发送，不会打断当前任务。',
        'panel.title': '环境手册',
        'panel.subtitle': '每个工作区单独设置。环境手册是可选辅助：默认只提醒，不强制读取或照做。',
        'enable.label': '启用环境手册提示',
        'enable.desc': '启用后，DSH 会在模型提示中建议先看手册索引。默认只是提醒：不读取也不会拦截工具，是否参考取决于模型。',
        'enforce.label': '强制先读索引',
        'enforce.desc': '可选强约束，默认关闭。开启后，每个任务第一次调用其他工具前必须先成功读取索引，否则会被拦截。它只强制预检，不保证模型照着手册执行。',
        'enforce.disabled': '先启用环境手册提示，才可开启强制预检。',
        'capture.label': '任务结束后记录经验',
        'capture.desc': '允许模型在收尾时把本轮验证过的环境事实或易错点追加到“未复核”记录。它不会修改你写的规则文档，也不保证模型一定会记。',
        'capture.disabled': '先启用环境手册提示，才可开启经验记录。',
        'path.label': '位置',
        'environments.label': '已发现的环境',
        'no.envs': '索引里还没有环境文件夹。请在手册目录下为 Python、PowerShell 等各建一个文件夹并写 README.md。',
        'no.index': '手册目录还没有 README.md 索引。',
        'initialize': '创建空白索引',
        'initialize.hint': '只会新建一个带说明的 README.md，不会推测或写入你的环境信息。',
        'loading': '正在读取…',
        'retry': '重试',
        'panel.error': '读取状态失败',
        'panel.notes': '未复核记录',
        'panel.footnote': '手册只是提醒，不是正确性的保证；规则文档由你维护。记录只追加到 .observations/。停用或卸载插件不会删除这些文件。',
        'switch.on': '已开启',
        'switch.off': '已关闭',
      }

      const en = {
        'toolbar.structure': 'Quick input',
        'toolbar.optimize': 'Task tools',
        'structure.title': 'Quick input',
        'structure.subtitle': 'Choose a template or draft, review, and send it in one step.',
        'drafts.button': 'Drafts',
        'drafts.empty': 'No saved drafts yet. Fill the form and choose Save draft.',
        'drafts.loading': 'Loading drafts…',
        'drafts.loadError': 'Could not load drafts',
        'drafts.kind.task': 'Task brief',
        'drafts.kind.handoff': 'Handoff and feedback',
        'drafts.kind.relay': 'Relay prompt',
        'drafts.open': 'Open',
        'drafts.delete': 'Delete',
        'drafts.deleteConfirm': 'Delete this draft?',
        'drafts.new': 'New',
        'drafts.save': 'Save draft',
        'drafts.saving': 'Saving…',
        'drafts.saved': 'Draft saved.',
        'drafts.deleted': 'Draft deleted.',
        'drafts.saveFailed': 'Could not save the draft',
        'drafts.current': 'Editing draft: ',
        'drafts.unsaved': 'Unsaved',
        'relay.editor.label': 'Relay prompt',
        'relay.editor.placeholder': 'The prompt generated by a conversation relay appears here. Edit it, save it, or send it.',
        'relay.handoff': 'Linked handoff document',
        'relay.required': 'The relay prompt cannot be empty.',
        'hub.title': 'Task optimization',
        'hub.subtitle': 'Open optional patches when you want them; the default task flow stays unchanged.',
        'hub.handbook.title': 'Environment handbook',
        'hub.handbook.desc': 'Let the model consult workspace environment notes. Advisory by default; strict preflight is optional.',
        'hub.context.title': 'Context use and conversation relay',
        'hub.context.desc': 'Remind the model at your chosen usage level. It or you can choose to compact context or create a handoff and a Quick Input draft.',
        'hub.long.title': 'Tasks and background jobs',
        'hub.long.desc': 'Open the task center to manage task conversations, shared material, workspace permissions, and background long tasks that survive closing DSH.',
        'hub.open': 'Open',
        'context.title': 'Context use and conversation relay',
        'context.subtitle': 'Injects a reminder at the threshold. The plugin never compacts automatically and cannot guarantee the model acts.',
        'context.current': 'Current context occupancy',
        'context.noUsage': 'DSH has not provided current context usage yet.',
        'context.enabled': 'Enable context reminders',
        'context.enabled.desc': 'Inject a reminder when the threshold is reached. Off by default; the plugin provides no compaction tool or algorithm.',
        'context.threshold': 'Reminder threshold (%)',
        'context.threshold.desc': 'Remind when estimated context occupancy reaches this percentage. Default 60; range 1–99.',
        'context.mode': 'Decision mode',
        'context.mode.ask': 'Ask me before acting',
        'context.mode.ask.desc': 'The model must first use the question tool to let you choose, and cannot use other tools or act until you answer.',
        'context.mode.model': 'Model decides',
        'context.mode.model.desc': 'The model chooses compaction or conversation relay based on the capabilities available to it.',
        'context.mode.user': 'I choose directly',
        'context.mode.user.desc': 'The model does not ask again; it follows the option you select below.',
        'context.choice': 'Preferred option',
        'context.choice.compact': 'Compact context',
        'context.choice.compact.desc': 'Use an available compaction capability. The plugin provides none; if none is available, tell the user to run /compact.',
        'context.choice.relay': 'Conversation relay',
        'context.choice.relay.desc': 'Write a handoff document and save a continuation prompt as a Quick Input draft.',
        'context.save': 'Save settings',
        'context.saved': 'Context optimization settings saved.',
        'context.saveFailed': 'Could not save context optimization settings',
        'context.thresholdError': 'The reminder threshold must be an integer from 1 to 99.',
        'context.loading': 'Loading settings…',
        'context.footnote': 'This is optional guidance; whether compaction or relay happens depends on available capabilities and the model’s judgement.',
        'taskNav': 'Tasks',
        'tasks.title': 'Tasks',
        'tasks.subtitle': 'Group several conversations, shared material, and multiple workspaces into one task. Each conversation runs under the native permission preset of its bound workspace.',
        'tasks.newTitle': 'New task name',
        'tasks.newDescription': 'What does this task need to accomplish?',
        'tasks.create': 'Create task',
        'tasks.empty': 'No tasks yet.',
        'tasks.choose': 'Choose a task on the left, or create one first.',
        'tasks.save': 'Save',
        'tasks.delete': 'Delete task',
        'tasks.deleteConfirm': 'Delete this task? Conversations, workspaces, and shared files are not deleted.',
        'tasks.workspaces': 'Workspaces',
        'tasks.addWorkspace': 'Add workspace',
        'tasks.path': 'Directory path',
        'tasks.pathPlaceholder': 'For example C:\\work\\project',
        'tasks.chooseDir': 'Choose directory…',
        'tasks.preset': 'Permission preset',
        'tasks.removeItem': 'Remove',
        'tasks.removeConfirm': 'Remove this workspace? It can only be removed when no conversation is bound to it.',
        'tasks.sessions': 'Conversations',
        'tasks.newSession': 'New task conversation',
        'tasks.sessionTitle': 'Conversation title (optional)',
        'tasks.workspace': 'Workspace',
        'tasks.addExisting': 'Add an existing conversation',
        'tasks.pickExisting': 'Choose a conversation…',
        'tasks.open': 'Open',
        'tasks.background': 'Background',
        'tasks.removeSession': 'Remove from task',
        'tasks.removeSessionConfirm': 'Remove this conversation from the task? The conversation itself is not deleted.',
        'tasks.shared': 'Shared material',
        'tasks.notes': 'Shared notes',
        'tasks.saveNotes': 'Save notes',
        'tasks.upload': 'Add files',
        'tasks.noFiles': 'No shared files yet.',
        'tasks.deleteFileConfirm': 'Delete this shared file?',
        'tasks.longTask': 'Background long task',
        'tasks.longDesc': 'Runs in the local service and survives closing DSH. It can optionally send a message on completion. Any task can be submitted; 3 hours and above is the suggested estimate.',
        'tasks.jobTitle': 'Background task name (optional)',
        'tasks.prompt': 'Task prompt',
        'tasks.promptPlaceholder': 'The task for the headless DSH agent to finish…',
        'tasks.estimate': 'Estimated hours',
        'tasks.autoSend': 'Send a message on completion',
        'tasks.targetSession': 'Conversation to notify',
        'tasks.submit': 'Submit background task',
        'tasks.jobs': 'Background job queue',
        'tasks.noJobs': 'No background jobs yet.',
        'tasks.showLog': 'Show log',
        'tasks.hideLog': 'Hide log',
        'tasks.refreshLog': 'Refresh log',
        'tasks.cancel': 'Cancel job',
        'tasks.cancelConfirm': 'Cancel this background job?',
        'tasks.needPath': 'Choose or enter a workspace directory first.',
        'tasks.cwdMismatch': 'That conversation’s working directory does not match the selected workspace. Choose the matching workspace.',
        'tasks.status.queued': 'Queued',
        'tasks.status.running': 'Running',
        'tasks.status.completed': 'Completed',
        'tasks.status.failed': 'Failed',
        'tasks.status.cancelled': 'Cancelled',
        'tasks.notice': 'Updated',
        'tasks.serviceDown': 'The local task service is unavailable. Try again shortly.',
        'tasks.retry': 'Retry',
        'tasks.needWorkspace': 'Add a workspace to this task first.',
        'tasks.needTransport': 'Creating a task conversation needs at least one existing DSH conversation to carry the command.',
        'tasks.chooseWorkspace': 'Choose workspace…',
        'tasks.chooseTarget': 'Choose target conversation…',
        'tasks.riskConfirm': 'This permission preset considerably widens sandbox or automatic approval access. Apply it to this workspace?',
        'tasks.backend': 'Background',
        'tasks.logNote': 'The local service writes this log.',
        'tasks.noLog': 'No log yet.',
        'template.label': 'Template',
        'template.task': 'Task brief',
        'template.handoff': 'Handoff and feedback',
        'background.label': 'Background',
        'background.placeholder': 'Add the context, current state, and anything already tried…',
        'tasks.label': 'Tasks',
        'tasks.help': 'A star marks a core task. You can mark several; core tasks appear first.',
        'tasks.add': 'Add task',
        'tasks.remove': 'Remove this task',
        'tasks.star': 'Mark as a core task',
        'tasks.unstar': 'Remove the core mark',
        'tasks.placeholder': 'What should this task accomplish?',
        'constraints.label': 'Constraints',
        'constraints.placeholder': 'Rules that must be respected…',
        'constraints.add': 'Add constraint',
        'constraints.remove': 'Remove this constraint',
        'constraints.quick': 'Common constraints — click to add',
        'constraint.1': 'Organize the files you create and leave no temporary files.',
        'constraint.2': 'Change only what the task requires; leave everything else unchanged.',
        'constraint.3': 'When deleting files, use the Recycle Bin; do not permanently delete them.',
        'constraint.4': 'Prefer trusted mirrors when downloading dependencies.',
        'hints.label': 'Hints',
        'hints.placeholder': 'Useful approaches, files to watch, or how to check the result…',
        'handoff.background.label': 'Background and current progress',
        'handoff.background.placeholder': 'What happened, where things stand, and any known results…',
        'handoff.questions.label': 'Questions for feedback',
        'handoff.questions.help': 'List the points that need an answer or confirmation.',
        'handoff.questions.placeholder': 'What needs to be confirmed?',
        'handoff.questions.add': 'Add question',
        'handoff.questions.remove': 'Remove this question',
        'handoff.next.label': 'Next steps',
        'handoff.next.help': 'List the following work in order.',
        'handoff.next.placeholder': 'What should happen next?',
        'handoff.next.add': 'Add next step',
        'handoff.next.remove': 'Remove this next step',
        'handoff.required': 'Add at least one question or next step.',
        'preview.label': 'Text to send',
        'preview.empty': 'Add at least one task to see the complete text here.',
        'preview.emptyHandoff': 'Add at least one question or next step to see the complete text here.',
        'confirm': 'Confirm and send',
        'cancel': 'Cancel',
        'close': 'Close',
        'replace.label': 'Replace the text already in the input box',
        'attachments.block': 'The input box has attachments. Remove them before sending; this form will be kept.',
        'busy.block': 'The input box is already submitting something. Wait for it to finish.',
        'required': 'Add at least one task.',
        'sending': 'Sending…',
        'send.failed': 'The send was not accepted. Check the error shown by the input box; this form is still here.',
        'queue.note': 'If the session is busy, the message is queued and the current task is not interrupted.',
        'panel.title': 'Environment handbook',
        'panel.subtitle': 'Settings are per workspace. The handbook is optional guidance: by default it only reminds the model, without forcing a read or compliance.',
        'enable.label': 'Enable handbook guidance',
        'enable.desc': 'When on, the model is reminded to consult the handbook index. By default this is advice only: skipping it does not block tools, and whether the model uses it is up to the model.',
        'enforce.label': 'Require reading the index first',
        'enforce.desc': 'Optional hard gate, off by default. When on, the first tool call of each task must be a successful index read, or other tools are denied. It enforces the preflight only; it does not make the model follow the guide.',
        'enforce.disabled': 'Enable handbook guidance before turning on the preflight gate.',
        'capture.label': 'Record lessons after the task',
        'capture.desc': 'Lets the model append verified environment facts or pitfalls to an “unreviewed” log when finishing. It never edits your rule documents and does not guarantee that a lesson is recorded.',
        'capture.disabled': 'Enable handbook guidance before turning on lesson recording.',
        'path.label': 'Location',
        'environments.label': 'Environments found',
        'no.envs': 'There are no environment folders in the index yet. Create a folder per environment under the handbook directory, each with a README.md.',
        'no.index': 'The handbook directory has no README.md index yet.',
        'initialize': 'Create an empty index',
        'initialize.hint': 'This only creates a README.md with instructions. It does not guess or write down your environment facts.',
        'loading': 'Loading…',
        'retry': 'Retry',
        'panel.error': 'Could not read the status',
        'panel.notes': 'Unreviewed records',
        'panel.footnote': 'The handbook is a reminder, not a guarantee of correctness; you own the rule documents. Records only append under .observations/. Disabling or removing the plugin keeps these files.',
        'switch.on': 'On',
        'switch.off': 'Off',
      }

      const QUICK_KEYS = ['constraint.1', 'constraint.2', 'constraint.3', 'constraint.4']

      /** Keep one faulty dialog from blanking the composer's whole control cell. */
      class Boundary extends React.Component {
        constructor(props) {
          super(props)
          this.state = { error: null }
        }
        static getDerivedStateFromError(error) {
          return { error }
        }
        componentDidCatch(error) {
          if (typeof console !== 'undefined' && console.error) console.error('dsh-better-task client error', error)
        }
        render() {
          if (this.state.error) {
            const message = this.state.error && this.state.error.message ? this.state.error.message : String(this.state.error)
            return h('button', {
              type: 'button',
              className: 'dsbt-trigger',
              style: { color: 'var(--dsw-alias-state-error-primary)', whiteSpace: 'normal', height: 'auto', textAlign: 'left', maxWidth: 520 },
              title: message,
              onClick: () => { this.setState({ error: null }) },
            }, `插件界面出错：${message}`)
          }
          return this.props.children
        }
      }

      function normalizeText(value) {
        return String(value == null ? '' : value).replace(/\r\n?/g, '\n').trim()
      }

      function asBullets(items) {
        return items.map((item) => {
          const lines = item.split('\n')
          return `- ${lines[0]}${lines.slice(1).map(line => `\n  ${line}`).join('')}`
        }).join('\n')
      }

      function asNumbered(items) {
        return items.map((item, index) => {
          const lines = item.split('\n')
          return `${index + 1}. ${lines[0]}${lines.slice(1).map(line => `\n   ${line}`).join('')}`
        }).join('\n')
      }

      /**
       * Deterministic form of the structured composer. `template` defaults to
       * "task" for callers from before the handoff template existed. Empty
       * optional blocks are omitted. Returns '' until the template's required
       * content has text.
       */
      function formatPrompt(value) {
        const template = value.template === 'handoff' ? 'handoff' : 'task'
        const hints = normalizeText(value.hints)
        if (template === 'handoff') {
          const background = normalizeText(value.background)
          const questions = (value.questions || []).map(normalizeText).filter(Boolean)
          const nextSteps = (value.nextSteps || []).map(normalizeText).filter(Boolean)
          if (questions.length === 0 && nextSteps.length === 0) return ''
          const parts = []
          if (background) parts.push(`## 背景与当前进展\n\n${background}`)
          if (questions.length > 0) parts.push(`## 需要反馈的问题\n\n${asNumbered(questions)}`)
          if (nextSteps.length > 0) parts.push(`## 接下来要做的事\n\n${asBullets(nextSteps)}`)
          if (hints) parts.push(`## 提示\n\n${hints}`)
          return parts.join('\n\n')
        }
        const background = normalizeText(value.background)
        const tasks = (value.tasks || [])
          .map(task => ({ text: normalizeText(task.text), core: task.core === true }))
          .filter(task => task.text !== '')
        if (tasks.length === 0) return ''
        const constraints = (value.constraints || []).map(normalizeText).filter(Boolean)
        const parts = []
        if (background) parts.push(`## 背景\n\n${background}`)
        const core = tasks.filter(task => task.core)
        const rest = tasks.filter(task => !task.core)
        if (core.length > 0) parts.push(`## 核心任务\n\n${asBullets(core.map(task => task.text))}`)
        if (rest.length > 0) parts.push(`## ${core.length > 0 ? '其他任务' : '任务'}\n\n${asBullets(rest.map(task => task.text))}`)
        if (constraints.length > 0) parts.push(`## 约束\n\n${asBullets(constraints)}`)
        if (hints) parts.push(`## 提示\n\n${hints}`)
        return parts.join('\n\n')
      }

      function parseStatus(text) {
        const lines = String(text || '').split(/\r?\n/).map(line => line.trim())
        const field = (label) => {
          const prefix = `${label}：`
          const found = lines.find(line => line.startsWith(prefix))
          return found === undefined ? undefined : found.slice(prefix.length)
        }
        const enabled = field('启用')
        if (enabled === undefined) return null
        return {
          enabled: enabled === '是',
          enforce: field('强制预检') === '是',
          capture: field('记录') === '是',
          available: field('索引') === '已就绪',
          path: field('位置') || '.dsh/environments',
          observationCount: Number(field('未复核记录') || 0),
          environments: lines.filter(line => line.startsWith('环境：')).map(line => line.slice(3)),
        }
      }

      async function handbookCommand(ctx, sessionId, args) {
        const response = await ctx.remote.commands.execute(sessionId, `/handbook ${args}`, [])
        if (!response || !response.ok) {
          throw new Error(response && response.error ? response.error.message : 'The handbook command is unavailable.')
        }
        if (response.value === undefined) throw new Error('The handbook command is not registered.')
        const result = response.value.result
        if (result.kind === 'error') throw new Error(result.text || 'The handbook command failed.')
        const text = result.text || ''
        const view = parseStatus(text)
        if (view === null) throw new Error('The handbook command returned an unexpected response.')
        const summaryAt = text.indexOf('\n\n环境手册')
        return { view, message: summaryAt >= 0 ? text.slice(0, summaryAt).trim() : '' }
      }

      function encodePayload(value) {
        const bytes = new TextEncoder().encode(JSON.stringify(value))
        let binary = ''
        for (let index = 0; index < bytes.length; index += 0x8000) {
          binary += String.fromCharCode(...bytes.subarray(index, index + 0x8000))
        }
        return btoa(binary).replaceAll('+', '-').replaceAll('/', '_').replace(/=+$/, '')
      }

      async function betterTaskCommand(ctx, sessionId, args) {
        const response = await ctx.remote.commands.execute(sessionId, `/better-task ${args}`, [])
        if (!response || !response.ok) {
          throw new Error(response && response.error ? response.error.message : 'The dsh-better-task command is unavailable.')
        }
        if (response.value === undefined) throw new Error('The dsh-better-task command is not registered.')
        const result = response.value.result
        if (result.kind === 'error') throw new Error(result.text || 'The operation failed.')
        return result
      }

      async function readWorkspaceJson(ctx, sessionId, workspaceCwd, relativePath, fallback) {
        if (typeof workspaceCwd !== 'string' || workspaceCwd === '') {
          throw new Error('The current working directory is unavailable.')
        }
        let result
        try {
          const absolutePath = `${workspaceCwd.replace(/[\\/]+$/, '')}/${relativePath.replace(/^[\\/]+/, '').replaceAll('\\', '/')}`
          result = await ctx.remote.workspaceFiles.readBytes(sessionId, { path: absolutePath }, {}, new AbortController().signal)
        } catch (error) {
          if (/not found|ENOENT|no entry/i.test(String(error?.message ?? error))) return fallback
          throw error
        }
        if (!result || !result.ok) {
          const code = result?.error?.code ?? ''
          const message = result?.error?.message ?? ''
          if (code === 'workspace-file/not-found' || /not found|ENOENT|no entry/i.test(message)) return fallback
          throw new Error(message || 'Could not read workspace state.')
        }
        try {
          const data = result.value.data
          const bytes = data instanceof Uint8Array
            ? data
            : data instanceof ArrayBuffer
              ? new Uint8Array(data)
              : new Uint8Array(data)
          return JSON.parse(new TextDecoder().decode(bytes))
        } catch {
          throw new Error('The workspace state file is not valid JSON.')
        }
      }

      async function serviceRpc(action, payload = {}) {
        let response
        try {
          response = await fetch('/better-task-service/rpc', {
            method: 'POST',
            headers: { 'content-type': 'application/json', 'x-dsh-better-task': '1' },
            body: JSON.stringify({ action, payload }),
          })
        } catch {
          throw new Error('LOCAL_SERVICE_UNAVAILABLE')
        }
        let data
        try {
          data = await response.json()
        } catch {
          throw new Error('LOCAL_SERVICE_UNAVAILABLE')
        }
        if (!response.ok) throw new Error(data?.error || `HTTP ${response.status}`)
        if (!data?.ok) throw new Error(data?.error || 'The local task service rejected the request.')
        return data.result
      }

      function fileToBase64(file) {
        return new Promise((resolve, reject) => {
          const reader = new FileReader()
          reader.onerror = () => reject(new Error('Could not read the selected file.'))
          reader.onload = () => resolve(String(reader.result).split(',')[1] || '')
          reader.readAsDataURL(file)
        })
      }

      function Icon({ kind }) {
        const common = {
          viewBox: '0 0 20 20',
          width: 16,
          height: 16,
          fill: 'none',
          stroke: 'currentColor',
          strokeWidth: 1.6,
          strokeLinecap: 'round',
          strokeLinejoin: 'round',
          'aria-hidden': true,
          style: { flex: 'none' },
        }
        if (kind === 'book') {
          return h('svg', common,
            h('path', { d: 'M4 3.5h7.5a2.5 2.5 0 0 1 2.5 2.5v10.5H6.5A2.5 2.5 0 0 0 4 19V3.5Z', transform: 'translate(0 -1.5)' }),
            h('path', { d: 'M4 16.5A2.5 2.5 0 0 1 6.5 14H16' }),
            h('path', { d: 'M7.5 7h4M7.5 10h4' }))
        }
        return h('svg', common,
          h('path', { d: 'M4 5.5h12M4 10h12M4 14.5h8' }),
          h('circle', { cx: 2.5, cy: 5.5, r: 0.3, fill: 'currentColor' }),
          h('circle', { cx: 2.5, cy: 10, r: 0.3, fill: 'currentColor' }),
          h('circle', { cx: 2.5, cy: 14.5, r: 0.3, fill: 'currentColor' }))
      }

      function Overlay({ Portal, title, subtitle, onClose, busy, t, initialFocusRef, narrow, children }) {
        const dialogRef = useRef(null)
        const reactId = React.useId()
        const titleId = `dsbt-title-${String(reactId).replace(/[^A-Za-z0-9_-]/g, '')}`
        useEffect(() => {
          const previous = document.activeElement
          const timer = setTimeout(() => {
            const dialog = dialogRef.current
            if (!dialog) return
            const initial = initialFocusRef && initialFocusRef.current
            const candidates = Array.from(dialog.querySelectorAll('button:not([disabled]), textarea:not([disabled]), input:not([disabled]), select:not([disabled]), [tabindex]:not([tabindex="-1"])'))
              .filter(element => element.getClientRects().length > 0)
            const target = initial && initial.getClientRects().length > 0 ? initial : candidates[0] || dialog
            target.focus()
          }, 0)
          return () => {
            clearTimeout(timer)
            if (previous && typeof previous.focus === 'function' && document.contains(previous)) {
              try { previous.focus() } catch {}
            }
          }
        }, [])

        // Listen on the document, not only the dialog: a command can disable
        // the focused switch while it is pending, which moves focus to the
        // page body. Escape and Tab must still stay inside this modal then.
        useEffect(() => {
          const keyDown = (event) => {
            if (event.key === 'Escape') {
              if (event.isComposing) return
              event.preventDefault()
              event.stopPropagation()
              if (!busy) onClose()
              return
            }
            if (event.key !== 'Tab') return
            const dialog = dialogRef.current
            if (!dialog) return
            const focusable = Array.from(dialog.querySelectorAll('button:not([disabled]), textarea:not([disabled]), input:not([disabled]), select:not([disabled]), [tabindex]:not([tabindex="-1"])'))
              .filter(element => element.getClientRects().length > 0)
            if (focusable.length === 0) {
              event.preventDefault()
              dialog.focus()
              return
            }
            const first = focusable[0]
            const last = focusable[focusable.length - 1]
            if (event.shiftKey && (document.activeElement === first || !dialog.contains(document.activeElement))) {
              event.preventDefault()
              last.focus()
            } else if (!event.shiftKey && (document.activeElement === last || !dialog.contains(document.activeElement))) {
              event.preventDefault()
              first.focus()
            }
          }
          document.addEventListener('keydown', keyDown, true)
          return () => document.removeEventListener('keydown', keyDown, true)
        }, [busy, onClose])

        return h(Portal, null,
          h('div', {
            className: 'dsbt-backdrop',
            onMouseDown: (event) => { if (event.target === event.currentTarget && !busy) onClose() },
          },
          h('div', {
            ref: dialogRef,
            className: `dsbt-dialog${narrow ? ' dsbt-narrow' : ''}`,
            role: 'dialog',
            'aria-modal': 'true',
            'aria-labelledby': titleId,
            tabIndex: -1,
            onKeyDown: event => event.stopPropagation(),
          },
          h('div', { className: 'dsbt-header' },
            h('div', { style: { minWidth: 0 } },
              h('h2', { id: titleId, className: 'dsbt-title' }, title),
              subtitle ? h('p', { className: 'dsbt-subtitle' }, subtitle) : null),
            h('button', {
              type: 'button',
              className: 'dsbt-close',
              'aria-label': t('close'),
              title: t('close'),
              disabled: busy,
              onClick: onClose,
            }, '×')),
          h('div', { className: 'dsbt-content' }, children))))
      }

      function TaskRow({ task, index, t, onChange, onStar, onRemove }) {
        return h('div', { className: 'dsbt-row' },
          h('button', {
            type: 'button',
            className: 'dsbt-iconButton dsbt-star',
            'aria-pressed': task.core,
            'aria-label': task.core ? t('tasks.unstar') : t('tasks.star'),
            title: task.core ? t('tasks.unstar') : t('tasks.star'),
            onClick: onStar,
          }, task.core ? '★' : '☆'),
          h('textarea', {
            className: 'dsbt-taskText',
            rows: 2,
            value: task.text,
            'aria-label': `${t('tasks.label')} ${index + 1}`,
            placeholder: t('tasks.placeholder'),
            onChange: event => onChange(event.target.value),
          }),
          h('button', {
            type: 'button',
            className: 'dsbt-iconButton',
            'aria-label': t('tasks.remove'),
            title: t('tasks.remove'),
            onClick: onRemove,
          }, '×'))
      }

      function ItemRow({ value, index, label, placeholder, removeLabel, onChange, onRemove }) {
        return h('div', { className: 'dsbt-row' },
          h('textarea', {
            className: 'dsbt-taskText',
            rows: 2,
            value,
            'aria-label': `${label} ${index + 1}`,
            placeholder,
            onChange: event => onChange(event.target.value),
          }),
          h('button', {
            type: 'button',
            className: 'dsbt-iconButton',
            'aria-label': removeLabel,
            title: removeLabel,
            onClick: onRemove,
          }, '×'))
      }

      function StructureModal(props) {
        const { t, inputActions, useInput, onClose, Portal } = props
        const ctx = props.pluginContext
        const inputState = useInput(state => state)
        const inputRef = useRef(inputState)
        inputRef.current = inputState
        const [template, setTemplate] = useState('task')
        const [background, setBackground] = useState('')
        const [tasks, setTasks] = useState([{ id: 0, text: '', core: false }])
        const nextId = useRef(1)
        const [constraints, setConstraints] = useState([''])
        const [questions, setQuestions] = useState([''])
        const [nextSteps, setNextSteps] = useState([''])
        const [hints, setHints] = useState('')
        const [drafts, setDrafts] = useState([])
        const [draftsError, setDraftsError] = useState('')
        const [showDrafts, setShowDrafts] = useState(false)
        const [currentDraft, setCurrentDraft] = useState(null)
        const [relayText, setRelayText] = useState('')
        const [savingDraft, setSavingDraft] = useState(false)
        const [draftNotice, setDraftNotice] = useState('')
        const [draftError, setDraftError] = useState('')
        const [sending, setSending] = useState(false)
        const [sendError, setSendError] = useState('')
        const [replaceConfirmed, setReplaceConfirmed] = useState(false)
        const backgroundRef = useRef(null)
        const pendingRef = useRef(null)

        const isRelay = currentDraft?.kind === 'relay'
        const preview = useMemo(() => isRelay ? normalizeText(relayText) : formatPrompt({
          template, background, tasks, constraints, questions, nextSteps, hints,
        }), [isRelay, relayText, template, background, tasks, constraints, questions, nextSteps, hints])
        const hasDraft = inputState.draft.trim() !== ''
        const hasAttachments = inputState.attachmentIds.length > 0
        const locked = inputState.phase === 'adjudicating' || inputState.phase === 'submitting' || inputState.phase === 'sending'

        const cancelPending = () => {
          const pending = pendingRef.current
          if (pending) {
            pending.cancelled = true
            clearTimeout(pending.submitTimer)
            clearTimeout(pending.checkTimer)
          }
          pendingRef.current = null
        }

        const finishPending = (pending, error) => {
          if (pendingRef.current !== pending || pending.cancelled) return
          pendingRef.current = null
          clearTimeout(pending.submitTimer)
          clearTimeout(pending.checkTimer)
          if (error) {
            setSending(false)
            setSendError(t('send.failed'))
            setReplaceConfirmed(true)
          } else {
            const deleteId = pending.deleteDraftId
            setSending(false)
            onClose(true)
            if (deleteId) {
              void betterTaskCommand(ctx, props.sessionId, `draft-delete ${deleteId}`).catch(() => {})
            }
          }
        }

        const evaluatePending = () => {
          const pending = pendingRef.current
          if (!pending || pending.cancelled) return
          const state = inputRef.current
          if (state.draft === pending.payload) pending.sawPayload = true
          if (state.phase === 'adjudicating' || state.phase === 'submitting' || state.phase === 'sending') {
            pending.sawLocked = true
            return
          }
          if (pending.sawPayload && state.draft === '') {
            finishPending(pending, false)
            return
          }
          if (pending.sawLocked || Date.now() - pending.startedAt > 1600) {
            finishPending(pending, true)
          }
        }

        useEffect(() => {
          evaluatePending()
        }, [inputState])

        useEffect(() => {
          return () => {
            if (pendingRef.current) {
              pendingRef.current.cancelled = true
              clearTimeout(pendingRef.current.submitTimer)
              clearTimeout(pendingRef.current.checkTimer)
            }
          }
        }, [])

        useEffect(() => {
          if (!hasDraft) setReplaceConfirmed(false)
        }, [hasDraft])

        const refreshDrafts = async () => {
          const store = await readWorkspaceJson(ctx, props.sessionId, props.workspaceCwd, '.dsh/better-task/drafts.json', { version: 1, drafts: [] })
          const next = Array.isArray(store.drafts) ? store.drafts : []
          setDrafts(next)
          return next
        }

        useEffect(() => {
          let alive = true
          readWorkspaceJson(ctx, props.sessionId, props.workspaceCwd, '.dsh/better-task/drafts.json', { version: 1, drafts: [] })
            .then((store) => {
              if (alive) setDrafts(Array.isArray(store.drafts) ? store.drafts : [])
            })
            .catch((error) => {
              if (alive) setDraftsError(error instanceof Error ? error.message : String(error))
            })
          return () => { alive = false }
        }, [])

        const updateTask = (id, change) => setTasks(current => current.map(task => task.id === id ? { ...task, ...change } : task))
        const addTask = () => {
          const id = nextId.current++
          setTasks(current => [...current, { id, text: '', core: false }])
        }
        const addConstraint = () => setConstraints(current => [...current, ''])
        const insertConstraint = (text) => {
          setConstraints((current) => {
            if (current.some(item => item.trim() === text.trim())) return current
            const empty = current.findIndex(item => item.trim() === '')
            if (empty >= 0) return current.map((item, index) => index === empty ? text : item)
            return [...current, text]
          })
        }
        const setListItem = (setter, index, value) => setter(current => current.map((item, itemIndex) => itemIndex === index ? value : item))
        const addListItem = setter => setter(current => [...current, ''])
        const removeListItem = (setter, index) => setter(current => current.filter((_, itemIndex) => itemIndex !== index))

        const resetEditor = () => {
          setCurrentDraft(null)
          setTemplate('task')
          setBackground('')
          setTasks([{ id: nextId.current++, text: '', core: false }])
          setConstraints([''])
          setQuestions([''])
          setNextSteps([''])
          setHints('')
          setRelayText('')
          setDraftNotice('')
          setDraftError('')
          setSendError('')
          setShowDrafts(false)
        }

        const loadDraft = (draft) => {
          setDraftNotice('')
          setDraftError('')
          setSendError('')
          setShowDrafts(false)
          if (draft.kind === 'relay') {
            setCurrentDraft({ id: draft.id, kind: 'relay', title: draft.title, handoffPath: draft.handoffPath })
            setRelayText(draft.text || '')
            return
          }
          const state = draft.state || {}
          setCurrentDraft({ id: draft.id, kind: 'structured', title: draft.title })
          setTemplate(draft.template === 'handoff' ? 'handoff' : 'task')
          setBackground(state.background || '')
          const savedTasks = Array.isArray(state.tasks) && state.tasks.length > 0 ? state.tasks : [{ text: '', core: false }]
          setTasks(savedTasks.map(task => ({ id: nextId.current++, text: task.text || '', core: task.core === true })))
          setConstraints(Array.isArray(state.constraints) && state.constraints.length > 0 ? state.constraints : [''])
          setQuestions(Array.isArray(state.questions) && state.questions.length > 0 ? state.questions : [''])
          setNextSteps(Array.isArray(state.nextSteps) && state.nextSteps.length > 0 ? state.nextSteps : [''])
          setHints(state.hints || '')
          setRelayText('')
        }

        const saveDraft = async () => {
          if (savingDraft || sending || preview === '') return
          setSavingDraft(true)
          setDraftNotice('')
          setDraftError('')
          const id = currentDraft?.id || `draft-${crypto.randomUUID()}`
          try {
            let payload
            if (isRelay) {
              payload = {
                id, kind: 'relay', title: currentDraft?.title || t('drafts.kind.relay'),
                text: relayText,
                ...(currentDraft?.handoffPath ? { handoffPath: currentDraft.handoffPath } : {}),
              }
            } else {
              payload = {
                id, kind: 'structured', template,
                ...(currentDraft?.kind === 'structured' ? { title: currentDraft.title } : {}),
                state: {
                  background, tasks: tasks.map(task => ({ text: task.text, core: task.core })), constraints,
                  questions, nextSteps, hints,
                },
              }
            }
            await betterTaskCommand(ctx, props.sessionId, `draft-save ${encodePayload(payload)}`)
            const updated = await refreshDrafts()
            const saved = updated.find(draft => draft.id === id)
            setCurrentDraft({ id, kind: isRelay ? 'relay' : 'structured', title: saved?.title || currentDraft?.title || t('drafts.unsaved'), ...(currentDraft?.handoffPath ? { handoffPath: currentDraft.handoffPath } : {}) })
            setDraftNotice(t('drafts.saved'))
          } catch (error) {
            setDraftError(`${t('drafts.saveFailed')}: ${error instanceof Error ? error.message : String(error)}`)
          } finally {
            setSavingDraft(false)
          }
        }

        const removeDraft = async (draft) => {
          if (!window.confirm(t('drafts.deleteConfirm'))) return
          try {
            await betterTaskCommand(ctx, props.sessionId, `draft-delete ${draft.id}`)
            if (currentDraft?.id === draft.id) resetEditor()
            await refreshDrafts()
            setDraftNotice(t('drafts.deleted'))
          } catch (error) {
            setDraftError(error instanceof Error ? error.message : String(error))
          }
        }

        const confirm = () => {
          if (sending || preview === '' || hasAttachments || locked) return
          if (hasDraft && !replaceConfirmed) return
          if (pendingRef.current) return
          setSending(true)
          setSendError('')
          const pending = {
            payload: preview,
            deleteDraftId: currentDraft?.id || null,
            startedAt: Date.now(),
            sawPayload: false,
            sawLocked: false,
            cancelled: false,
            submitTimer: 0,
            checkTimer: 0,
          }
          pendingRef.current = pending
          try {
            inputActions.setDraft(preview)
            pending.submitTimer = setTimeout(() => {
              if (pendingRef.current !== pending || pending.cancelled) return
              // Never submit a different draft if setDraft was refused or the
              // session changed while the modal was open.
              if (inputRef.current.draft !== pending.payload) {
                finishPending(pending, true)
                return
              }
              try {
                inputActions.submit()
              } catch {
                finishPending(pending, true)
                return
              }
              pending.checkTimer = setTimeout(evaluatePending, 1700)
            }, 40)
          } catch {
            finishPending(pending, true)
          }
        }

        const confirmDisabled = preview === '' || sending || savingDraft || hasAttachments || locked || (hasDraft && !replaceConfirmed)
        const close = () => { if (!sending) onClose(false) }

        const kindLabel = draft => draft.kind === 'relay'
          ? t('drafts.kind.relay')
          : draft.template === 'handoff' ? t('drafts.kind.handoff') : t('drafts.kind.task')
        const draftBar = h('div', { className: 'dsbt-draftBar' },
          h('div', { className: 'dsbt-draftActions' },
            h('button', {
              type: 'button', className: 'dsbt-draftToggle', 'aria-expanded': showDrafts,
              onClick: () => setShowDrafts(value => !value),
            }, `${t('drafts.button')} (${drafts.length})`),
            currentDraft ? h('span', { className: 'dsbt-draftMeta dsbt-draftCurrent' }, `${t('drafts.current')}${currentDraft.title}`) : null,
            currentDraft ? h('button', { type: 'button', className: 'dsbt-add', onClick: resetEditor }, t('drafts.new')) : null),
          draftsError ? h('div', { className: 'dsbt-error', role: 'alert' }, `${t('drafts.loadError')}: ${draftsError}`) : null,
          showDrafts
            ? h('div', { className: 'dsbt-draftList' },
              drafts.length === 0
                ? h('div', { className: 'dsbt-hint' }, t('drafts.empty'))
                : drafts.slice().sort((a, b) => String(b.updatedAt).localeCompare(String(a.updatedAt))).map(draft => h('div', { className: 'dsbt-draftItem', key: draft.id },
                  h('button', { type: 'button', className: 'dsbt-draftOpen', onClick: () => loadDraft(draft) },
                    h('span', { className: 'dsbt-draftTitle' }, draft.title || t('drafts.unsaved')),
                    h('span', { className: 'dsbt-draftMeta' }, `${kindLabel(draft)} · ${new Date(draft.updatedAt).toLocaleString()}`)),
                  h('button', { type: 'button', className: 'dsbt-draftDelete', onClick: () => { void removeDraft(draft) } }, t('drafts.delete')))))
            : null)
        const relayEditor = h('div', { className: 'dsbt-field dsbt-relayEditor' },
          h('label', { className: 'dsbt-label', htmlFor: 'dsbt-relay' }, t('relay.editor.label')),
          h('textarea', {
            id: 'dsbt-relay', rows: 12, value: relayText,
            placeholder: t('relay.editor.placeholder'),
            onChange: event => { setRelayText(event.target.value); setDraftNotice('') },
          }),
          currentDraft?.handoffPath ? h('div', { className: 'dsbt-hint' }, `${t('relay.handoff')}: ${currentDraft.handoffPath}`) : null)

        return h(Overlay, {
          Portal, t, onClose: close, busy: sending || savingDraft,
          title: t('structure.title'), subtitle: t('structure.subtitle'),
          initialFocusRef: backgroundRef,
        },
        h('div', { className: 'dsbt-grid' },
          h('div', { className: isRelay ? 'dsbt-form dsbt-relayMode' : 'dsbt-form' },
            draftBar,
            isRelay ? relayEditor : null,
            h('div', { className: 'dsbt-templateBar' },
              h('span', { className: 'dsbt-label' }, t('template.label')),
              h('div', { className: 'dsbt-templates', role: 'group', 'aria-label': t('template.label') },
                ...[['task', 'template.task'], ['handoff', 'template.handoff']].map(([id, key]) => h('button', {
                  key: id, type: 'button', className: 'dsbt-template',
                  'aria-pressed': template === id, onClick: () => setTemplate(id),
                }, t(key))))),
            h('div', { className: 'dsbt-field' },
              h('label', { className: 'dsbt-label', htmlFor: 'dsbt-background' }, template === 'handoff' ? t('handoff.background.label') : t('background.label')),
              h('textarea', {
                id: 'dsbt-background', ref: backgroundRef, rows: 3, value: background,
                placeholder: template === 'handoff' ? t('handoff.background.placeholder') : t('background.placeholder'),
                onChange: event => setBackground(event.target.value),
              })),
            template === 'handoff'
              ? h(React.Fragment, null,
                h('div', { className: 'dsbt-field' },
                  h('div', { className: 'dsbt-labelRow' },
                    h('span', { className: 'dsbt-label' }, t('handoff.questions.label')),
                    h('span', { className: 'dsbt-hint' }, t('handoff.questions.help'))),
                  questions.map((question, index) => h(ItemRow, {
                    key: index, value: question, index,
                    label: t('handoff.questions.label'), placeholder: t('handoff.questions.placeholder'),
                    removeLabel: t('handoff.questions.remove'),
                    onChange: value => setListItem(setQuestions, index, value),
                    onRemove: () => removeListItem(setQuestions, index),
                  })),
                  h('button', { type: 'button', className: 'dsbt-add', onClick: () => addListItem(setQuestions) }, `＋ ${t('handoff.questions.add')}`)),
                h('div', { className: 'dsbt-field' },
                  h('div', { className: 'dsbt-labelRow' },
                    h('span', { className: 'dsbt-label' }, t('handoff.next.label')),
                    h('span', { className: 'dsbt-hint' }, t('handoff.next.help'))),
                  nextSteps.map((step, index) => h(ItemRow, {
                    key: index, value: step, index,
                    label: t('handoff.next.label'), placeholder: t('handoff.next.placeholder'),
                    removeLabel: t('handoff.next.remove'),
                    onChange: value => setListItem(setNextSteps, index, value),
                    onRemove: () => removeListItem(setNextSteps, index),
                  })),
                  h('button', { type: 'button', className: 'dsbt-add', onClick: () => addListItem(setNextSteps) }, `＋ ${t('handoff.next.add')}`)))
              : h(React.Fragment, null,
                h('div', { className: 'dsbt-field' },
                  h('div', { className: 'dsbt-labelRow' },
                    h('span', { className: 'dsbt-label' }, t('tasks.label')),
                    h('span', { className: 'dsbt-hint' }, t('tasks.help'))),
                  tasks.map((task, index) => h(TaskRow, {
                    key: task.id, task, index, t,
                    onChange: text => updateTask(task.id, { text }),
                    onStar: () => updateTask(task.id, { core: !task.core }),
                    onRemove: () => setTasks(current => current.filter(item => item.id !== task.id)),
                  })),
                  h('button', { type: 'button', className: 'dsbt-add', onClick: addTask }, `＋ ${t('tasks.add')}`)),
                h('div', { className: 'dsbt-field' },
                  h('span', { className: 'dsbt-label' }, t('constraints.label')),
                  constraints.map((constraint, index) => h('div', { className: 'dsbt-row', key: index },
                    h('textarea', {
                      className: 'dsbt-taskText', rows: 1, value: constraint,
                      'aria-label': `${t('constraints.label')} ${index + 1}`,
                      placeholder: t('constraints.placeholder'),
                      onChange: event => setConstraints(current => current.map((item, itemIndex) => itemIndex === index ? event.target.value : item)),
                    }),
                    h('button', {
                      type: 'button', className: 'dsbt-iconButton',
                      'aria-label': t('constraints.remove'), title: t('constraints.remove'),
                      onClick: () => setConstraints(current => current.filter((_, itemIndex) => itemIndex !== index)),
                    }, '×'))),
                  h('button', { type: 'button', className: 'dsbt-add', onClick: addConstraint }, `＋ ${t('constraints.add')}`),
                  h('div', { className: 'dsbt-hint' }, t('constraints.quick')),
                  h('div', { className: 'dsbt-chips' },
                    QUICK_KEYS.map(key => h('button', {
                      key, type: 'button', className: 'dsbt-chip', onClick: () => insertConstraint(t(key)),
                    }, t(key)))))),
            h('div', { className: 'dsbt-field' },
              h('label', { className: 'dsbt-label', htmlFor: 'dsbt-hints' }, t('hints.label')),
              h('textarea', {
                id: 'dsbt-hints', rows: 3, value: hints,
                placeholder: t('hints.placeholder'), onChange: event => setHints(event.target.value),
              }))),
          h('div', { className: 'dsbt-previewPane' },
            h('div', { className: 'dsbt-previewHeader' }, t('preview.label')),
            preview
              ? h('pre', { className: 'dsbt-previewBody' }, preview)
              : h('div', { className: 'dsbt-previewEmpty' }, isRelay ? t('relay.editor.placeholder') : template === 'handoff' ? t('preview.emptyHandoff') : t('preview.empty')))),
        h('div', { className: 'dsbt-footer' },
          h('div', { className: 'dsbt-footInfo' },
            hasAttachments ? h('div', { className: 'dsbt-warn', role: 'alert' }, t('attachments.block')) : null,
            locked ? h('div', { className: 'dsbt-warn', role: 'alert' }, t('busy.block')) : null,
            preview === '' ? h('div', { className: 'dsbt-hint' }, isRelay ? t('relay.required') : template === 'handoff' ? t('handoff.required') : t('required')) : null,
            hasDraft && !hasAttachments && !locked ? h('label', { className: 'dsbt-check' },
              h('input', {
                type: 'checkbox', checked: replaceConfirmed,
                onChange: event => setReplaceConfirmed(event.target.checked),
              }),
              h('span', null, t('replace.label'))) : null,
            sendError ? h('div', { className: 'dsbt-error', role: 'alert' }, sendError) : null,
            draftError ? h('div', { className: 'dsbt-error', role: 'alert' }, draftError) : null,
            draftNotice ? h('div', { className: 'dsbt-notice', role: 'status' }, draftNotice) : null,
            !locked && !hasDraft ? h('div', { className: 'dsbt-hint' }, t('queue.note')) : null),
          h('div', { className: 'dsbt-actions' },
            h('button', { type: 'button', className: 'dsbt-button', disabled: sending || savingDraft, onClick: close }, t('cancel')),
            h('button', {
              type: 'button', className: 'dsbt-button',
              disabled: preview === '' || sending || savingDraft, onClick: () => { void saveDraft() },
            }, savingDraft ? t('drafts.saving') : t('drafts.save')),
            h('button', {
              type: 'button', className: 'dsbt-button dsbt-primary',
              disabled: confirmDisabled, onClick: confirm,
            }, sending ? t('sending') : t('confirm')))))
      }

      function Switch({ checked, disabled, onClick, label, description, t }) {
        return h('div', { className: 'dsbt-switchRow' },
          h('button', {
            type: 'button', role: 'switch', className: 'dsbt-switch',
            'aria-checked': checked, 'aria-label': label, disabled,
            onClick,
          }, h('span', { className: 'dsbt-sr' }, checked ? t('switch.on') : t('switch.off'))),
          h('div', { className: 'dsbt-switchText' },
            h('div', { className: 'dsbt-switchLabel' }, label),
            description ? h('div', { className: 'dsbt-hint' }, description) : null))
      }

      function HandbookModal({ ctx, sessionId, Portal, t, onClose }) {
        const [view, setView] = useState(null)
        const [pending, setPending] = useState(true)
        const [error, setError] = useState('')
        const [notice, setNotice] = useState('')
        const alive = useRef(true)
        const paneRef = useRef(null)

        useEffect(() => {
          alive.current = true
          return () => { alive.current = false }
        }, [])

        const run = async (args, showNotice) => {
          setPending(true)
          setError('')
          try {
            const result = await handbookCommand(ctx, sessionId, args)
            if (!alive.current) return
            setView(result.view)
            if (showNotice) setNotice(result.message)
          } catch (failure) {
            if (!alive.current) return
            setError(failure instanceof Error ? failure.message : String(failure))
          } finally {
            if (alive.current) setPending(false)
          }
        }

        useEffect(() => {
          void run('status', false)
        }, [])

        const toggleEnabled = () => {
          if (!view || pending) return
          void run(`enable ${view.enabled ? 'off' : 'on'}`, true)
        }
        const toggleEnforce = () => {
          if (!view || pending || !view.enabled) return
          void run(`enforce ${view.enforce ? 'off' : 'on'}`, true)
        }
        const toggleCapture = () => {
          if (!view || pending || !view.enabled) return
          void run(`capture ${view.capture ? 'off' : 'on'}`, true)
        }
        const initialize = () => { if (!pending) void run('init', true) }

        return h(Overlay, {
          Portal, t, onClose: () => { if (!pending) onClose() }, busy: pending,
          title: t('panel.title'), subtitle: t('panel.subtitle'), initialFocusRef: paneRef, narrow: true,
        },
        h('div', { className: 'dsbt-panel', ref: paneRef, tabIndex: -1 },
          error ? h('div', { className: 'dsbt-error', role: 'alert' }, `${t('panel.error')}: ${error}`) : null,
          view === null
            ? h('div', { className: 'dsbt-loading' }, pending ? t('loading') : t('panel.error'))
            : h(React.Fragment, null,
              error ? h('button', {
                type: 'button', className: 'dsbt-add', disabled: pending,
                onClick: () => { void run('status', false) },
              }, t('retry')) : null,
              h(Switch, {
                t, checked: view.enabled, disabled: pending,
                onClick: toggleEnabled, label: t('enable.label'), description: t('enable.desc'),
              }),
              h(Switch, {
                t, checked: view.enforce, disabled: pending || !view.enabled,
                onClick: toggleEnforce, label: t('enforce.label'), description: view.enabled ? t('enforce.desc') : t('enforce.disabled'),
              }),
              h(Switch, {
                t, checked: view.capture, disabled: pending || !view.enabled,
                onClick: toggleCapture, label: t('capture.label'), description: view.enabled ? t('capture.desc') : t('capture.disabled'),
              }),
              h('div', { className: 'dsbt-infoGrid' },
                h('span', { className: 'dsbt-infoKey' }, t('path.label')),
                h('code', { className: 'dsbt-code' }, view.path)),
              view.available
                ? h('div', { className: 'dsbt-envBlock' },
                  h('div', { className: 'dsbt-labelRow' },
                    h('span', { className: 'dsbt-label' }, t('environments.label')),
                    h('span', { className: 'dsbt-hint' }, `${t('panel.notes')}: ${view.observationCount}`)),
                  view.environments.length === 0
                    ? h('div', { className: 'dsbt-hint' }, t('no.envs'))
                    : h('div', { className: 'dsbt-envList' }, view.environments.map(name => h('div', { className: 'dsbt-env', key: name },
                      h('code', { className: 'dsbt-code' }, name)))))
                : h('div', { className: 'dsbt-emptyBlock' },
                  h('div', { className: 'dsbt-label' }, t('no.index')),
                  h('div', { className: 'dsbt-hint', style: { marginTop: 6 } }, t('initialize.hint')),
                  h('button', {
                    type: 'button', className: 'dsbt-button', disabled: pending, onClick: initialize,
                  }, t('initialize'))),
              notice ? h('div', { className: 'dsbt-notice', role: 'status' }, notice) : null,
              h('div', { className: 'dsbt-panelFootnote' }, t('panel.footnote'))))
        )
      }

      function RadioRow({ name, value, checked, onChange, title, description }) {
        return h('label', { className: 'dsbt-radioRow' },
          h('input', { type: 'radio', name, value, checked, onChange }),
          h('span', { className: 'dsbt-radioText' },
            h('span', { className: 'dsbt-radioTitle' }, title),
            description ? h('span', { className: 'dsbt-hint dsbt-radioDesc' }, description) : null))
      }

      function ContextOptimizerModal({ ctx, sessionId, workspaceCwd, Portal, t, onClose, useProjection }) {
        const pressure = useProjection('contextPressure')
        const used = pressure?.projectedTokens ?? pressure?.pressureTokens
        const percent = Number.isFinite(used) && Number.isFinite(pressure?.contextWindow) && pressure.contextWindow > 0
          ? Math.min(100, Math.round(used / pressure.contextWindow * 100))
          : undefined
        const [settings, setSettings] = useState(null)
        const [error, setError] = useState('')
        const [notice, setNotice] = useState('')
        const [saving, setSaving] = useState(false)

        useEffect(() => {
          let alive = true
          readWorkspaceJson(ctx, sessionId, workspaceCwd, '.dsh/better-task/context.json', {}).then((raw) => {
            if (!alive) return
            const mode = raw?.mode === 'model' || raw?.mode === 'user' || raw?.mode === 'ask' ? raw.mode : 'ask'
            setSettings({
              enabled: raw?.enabled === true,
              thresholdPercent: Number.isInteger(raw?.thresholdPercent) && raw.thresholdPercent >= 1 && raw.thresholdPercent <= 99 ? raw.thresholdPercent : 60,
              mode,
              userChoice: raw?.userChoice === 'compact' ? 'compact' : 'relay',
            })
          }).catch((failure) => {
            if (!alive) return
            setError(failure instanceof Error ? failure.message : String(failure))
            setSettings({ enabled: false, thresholdPercent: 60, mode: 'ask', userChoice: 'relay' })
          })
          return () => { alive = false }
        }, [])

        const update = change => { setNotice(''); setSettings(current => current === null ? current : { ...current, ...change }) }
        const save = async () => {
          if (settings === null || saving) return
          const thresholdPercent = Number(settings.thresholdPercent)
          if (!Number.isInteger(thresholdPercent) || thresholdPercent < 1 || thresholdPercent > 99) {
            setError(t('context.thresholdError'))
            setNotice('')
            return
          }
          setSaving(true)
          setError('')
          setNotice('')
          try {
            await betterTaskCommand(ctx, sessionId, `context-save ${encodePayload({
              enabled: settings.enabled, thresholdPercent, mode: settings.mode, userChoice: settings.userChoice,
            })}`)
            setSettings({ ...settings, thresholdPercent })
            setNotice(t('context.saved'))
          } catch (failure) {
            setError(`${t('context.saveFailed')}: ${failure instanceof Error ? failure.message : String(failure)}`)
          } finally {
            setSaving(false)
          }
        }

        const modeOptions = [
          ['ask', 'context.mode.ask', 'context.mode.ask.desc'],
          ['model', 'context.mode.model', 'context.mode.model.desc'],
          ['user', 'context.mode.user', 'context.mode.user.desc'],
        ]
        return h(Overlay, {
          Portal, t, onClose: () => { if (!saving) onClose() }, busy: saving,
          title: t('context.title'), subtitle: t('context.subtitle'), narrow: true,
        },
        h('div', { className: 'dsbt-panel' },
          error ? h('div', { className: 'dsbt-error', role: 'alert' }, error) : null,
          settings === null
            ? h('div', { className: 'dsbt-loading' }, t('context.loading'))
            : h(React.Fragment, null,
              h('div', { className: 'dsbt-usageCard' },
                h('span', { className: 'dsbt-usageLabel' }, t('context.current')),
                h('strong', { className: 'dsbt-usageValue' }, percent === undefined ? '—' : `${percent}%`),
                percent === undefined
                  ? h('span', { className: 'dsbt-hint' }, t('context.noUsage'))
                  : h('span', { className: 'dsbt-hint' }, `${used.toLocaleString()} / ${pressure.contextWindow.toLocaleString()} tokens`)),
              h(Switch, {
                t, checked: settings.enabled, disabled: saving,
                onClick: () => update({ enabled: !settings.enabled }),
                label: t('context.enabled'), description: t('context.enabled.desc'),
              }),
              h('div', { className: 'dsbt-field' },
                h('label', { className: 'dsbt-label', htmlFor: 'dsbt-context-threshold' }, t('context.threshold')),
                h('div', { className: 'dsbt-number' },
                  h('input', {
                    id: 'dsbt-context-threshold', type: 'number', min: 1, max: 99, step: 1,
                    value: settings.thresholdPercent, disabled: saving,
                    onChange: event => update({ thresholdPercent: event.target.value === '' ? '' : Number(event.target.value) }),
                  }),
                  h('span', { className: 'dsbt-hint' }, '%')),
                h('div', { className: 'dsbt-hint' }, t('context.threshold.desc'))),
              h('fieldset', { className: 'dsbt-radioGroup' },
                h('legend', { className: 'dsbt-label' }, t('context.mode')),
                modeOptions.map(([value, title, description]) => h(RadioRow, {
                  key: value, name: 'dsbt-context-mode', value,
                  checked: settings.mode === value,
                  onChange: () => update({ mode: value }),
                  title: t(title), description: t(description),
                }))),
              settings.mode === 'user'
                ? h('fieldset', { className: 'dsbt-radioGroup' },
                  h('legend', { className: 'dsbt-label' }, t('context.choice')),
                  h(RadioRow, {
                    name: 'dsbt-context-user-choice', value: 'compact', checked: settings.userChoice === 'compact',
                    onChange: () => update({ userChoice: 'compact' }),
                    title: t('context.choice.compact'), description: t('context.choice.compact.desc'),
                  }),
                  h(RadioRow, {
                    name: 'dsbt-context-user-choice', value: 'relay', checked: settings.userChoice === 'relay',
                    onChange: () => update({ userChoice: 'relay' }),
                    title: t('context.choice.relay'), description: t('context.choice.relay.desc'),
                  }))
                : null,
              notice ? h('div', { className: 'dsbt-notice', role: 'status' }, notice) : null,
              h('div', { className: 'dsbt-actions' },
                h('button', {
                  type: 'button', className: 'dsbt-button dsbt-primary', disabled: saving, onClick: () => { void save() },
                }, saving ? t('drafts.saving') : t('context.save'))),
              h('div', { className: 'dsbt-panelFootnote' }, t('context.footnote'))))
        )
      }

      function TaskHubModal({ Portal, t, onClose, onPick }) {
        const options = [
          ['handbook', 'hub.handbook.title', 'hub.handbook.desc'],
          ['context', 'hub.context.title', 'hub.context.desc'],
          ['tasks', 'hub.long.title', 'hub.long.desc'],
        ]
        return h(Overlay, {
          Portal, t, onClose, busy: false, title: t('hub.title'), subtitle: t('hub.subtitle'), narrow: true,
        },
        h('div', { className: 'dsbt-panel' },
          h('div', { className: 'dsbt-hubList' },
            options.map(([id, title, description]) => h('button', {
              key: id, type: 'button', className: 'dsbt-hubCard', onClick: () => onPick(id),
            },
            h('span', { className: 'dsbt-hubTitle' }, t(title)),
            h('span', { className: 'dsbt-hint' }, t(description)),
            h('span', { className: 'dsbt-hubOpen' }, `${t('hub.open')} →`)))))
        )
      }

      function TaskNavIcon({ size = 18 }) {
        return h('svg', {
          viewBox: '0 0 20 20', width: size, height: size, fill: 'none', stroke: 'currentColor',
          strokeWidth: 1.5, strokeLinecap: 'round', strokeLinejoin: 'round', 'aria-hidden': true,
        },
        h('path', { d: 'M3 5.2h14M3 10h14M3 14.8h14' }),
        h('path', { d: 'm5 4.4.9.9 1.8-2M5 9.2l.9.9 1.8-2M5 14l.9.9 1.8-2' }))
      }

      function friendlyTaskError(error, t) {
        const message = error instanceof Error ? error.message : String(error)
        return message === 'LOCAL_SERVICE_UNAVAILABLE' ? t('tasks.serviceDown') : message
      }

      function riskyPreset(value) {
        return value === 'danger-full-access' || value === 'auto'
      }

      async function taskDetailAction(setBusy, setError, setNotice, t, action, notify) {
        setBusy(true)
        setError('')
        setNotice('')
        try {
          const result = await action()
          if (notify) setNotice(t('tasks.notice'))
          return result
        } catch (error) {
          setError(friendlyTaskError(error, t))
          return undefined
        } finally {
          setBusy(false)
        }
      }

      function TaskDetail({ task, jobs, t, ctx, onChanged, sessionsSnapshot, liveSessionIds, presets }) {
        const [busy, setBusy] = useState(false)
        const [error, setError] = useState('')
        const [notice, setNotice] = useState('')
        const [title, setTitle] = useState(task.title)
        const [description, setDescription] = useState(task.description || '')
        const [shared, setShared] = useState({ notes: '', files: [] })
        const [notes, setNotes] = useState('')
        const [wsPath, setWsPath] = useState('')
        const [wsName, setWsName] = useState('')
        const [wsPreset, setWsPreset] = useState('workspace-write')
        const [newSessionTitle, setNewSessionTitle] = useState('')
        const [newSessionWs, setNewSessionWs] = useState(task.workspaces[0]?.id || '')
        const [existingId, setExistingId] = useState('')
        const [existingWs, setExistingWs] = useState(task.workspaces[0]?.id || '')
        const [jobTitle, setJobTitle] = useState('')
        const [jobPrompt, setJobPrompt] = useState('')
        const [jobWs, setJobWs] = useState(task.workspaces[0]?.id || '')
        const [estimate, setEstimate] = useState('3')
        const [autoSend, setAutoSend] = useState(false)
        const [targetSession, setTargetSession] = useState(task.sessions[0]?.sessionId || '')
        const [openJob, setOpenJob] = useState(null)
        const [jobLog, setJobLog] = useState('')
        const [logBusy, setLogBusy] = useState(false)

        const refreshShared = async () => {
          try {
            const snapshot = await serviceRpc('shared.get', { taskId: task.id })
            setShared(snapshot)
            setNotes(snapshot.notes)
          } catch (failure) {
            setError(friendlyTaskError(failure, t))
          }
        }
        useEffect(() => { void refreshShared() }, [task.id])
        useEffect(() => {
          if (!task.workspaces.some(ws => ws.id === newSessionWs)) setNewSessionWs(task.workspaces[0]?.id || '')
          if (!task.workspaces.some(ws => ws.id === existingWs)) setExistingWs(task.workspaces[0]?.id || '')
          if (!task.workspaces.some(ws => ws.id === jobWs)) setJobWs(task.workspaces[0]?.id || '')
          if (!task.sessions.some(item => item.sessionId === targetSession)) setTargetSession(task.sessions[0]?.sessionId || '')
        }, [task.workspaces, task.sessions])

        const loadLog = async (id) => {
          setLogBusy(true)
          try {
            const result = await serviceRpc('job.log', { id })
            setJobLog(result.text || '')
          } catch (failure) {
            setError(friendlyTaskError(failure, t))
          } finally {
            setLogBusy(false)
          }
        }
        const activeJobStatus = openJob === null ? undefined : jobs.find(job => job.id === openJob)?.status
        useEffect(() => {
          if (openJob !== null) void loadLog(openJob)
        }, [openJob, activeJobStatus])

        const addWorkspace = async () => {
          if (wsPath.trim() === '') { setError(t('tasks.needPath')); return }
          if (riskyPreset(wsPreset) && !window.confirm(t('tasks.riskConfirm'))) return
          const result = await taskDetailAction(setBusy, setError, setNotice, t, () => serviceRpc('workspace.add', {
            taskId: task.id, path: wsPath.trim(), name: wsName.trim() || undefined, preset: wsPreset,
          }), true)
          if (result !== undefined) {
            try {
              const view = await ctx.workspaces.create({ path: result.path })
              await serviceRpc('workspace.update', { taskId: task.id, id: result.id, dshWorkspaceId: view.workspaceId })
            } catch (failure) {
              setError(friendlyTaskError(failure, t))
            }
            setWsPath(''); setWsName(''); await onChanged()
          }
        }
        const changePreset = async (ws, preset) => {
          if (riskyPreset(preset) && !window.confirm(t('tasks.riskConfirm'))) return
          const result = await taskDetailAction(setBusy, setError, setNotice, t, () => serviceRpc('workspace.update', {
            taskId: task.id, id: ws.id, preset,
          }), true)
          if (result !== undefined) await onChanged()
        }
        const removeWorkspace = async (ws) => {
          if (!window.confirm(t('tasks.removeConfirm'))) return
          const result = await taskDetailAction(setBusy, setError, setNotice, t, () => serviceRpc('workspace.remove', { taskId: task.id, id: ws.id }), true)
          if (result !== undefined) await onChanged()
        }
        const createSession = async () => {
          if (newSessionWs === '') { setError(t('tasks.needWorkspace')); return }
          const target = task.workspaces.find(ws => ws.id === newSessionWs)
          if (target === undefined) { setError(t('tasks.needWorkspace')); return }
          setBusy(true); setError(''); setNotice('')
          try {
            let dshWorkspaceId = target.dshWorkspaceId
            if (typeof dshWorkspaceId !== 'string' || dshWorkspaceId === '') {
              const view = await ctx.workspaces.create({ path: target.path })
              dshWorkspaceId = view.workspaceId
              await serviceRpc('workspace.update', { taskId: task.id, id: target.id, dshWorkspaceId })
            }
            const sessionId = await ctx.uiWorkspace.connectWorkspace(dshWorkspaceId)
            await serviceRpc('session.add', {
              taskId: task.id, workspaceId: target.id, sessionId,
              title: newSessionTitle.trim() || t('tasks.newSession'), source: 'linked',
            })
            try { await ctx.remote.commands.execute(sessionId, `/permission ${target.preset}`, []) } catch {}
            setNewSessionTitle('')
            await onChanged()
            setNotice(t('tasks.notice'))
          } catch (failure) {
            setError(friendlyTaskError(failure, t))
          } finally {
            setBusy(false)
          }
        }
        const addExisting = async () => {
          if (existingId === '' || existingWs === '') return
          const summary = sessionsSnapshot?.byId?.[existingId]
          const targetWorkspace = task.workspaces.find(ws => ws.id === existingWs)
          if (typeof summary?.cwd === 'string' && targetWorkspace !== undefined
            && summary.cwd.toLowerCase() !== targetWorkspace.path.toLowerCase()) {
            setError(t('tasks.cwdMismatch'))
            return
          }
          const titleText = summary?.title || summary?.projectionValues?.title || existingId
          const result = await taskDetailAction(setBusy, setError, setNotice, t, () => serviceRpc('session.add', {
            taskId: task.id, workspaceId: existingWs, sessionId: existingId, title: titleText, source: 'linked',
          }), true)
          if (result !== undefined) { setExistingId(''); await onChanged() }
        }
        const removeSession = async (sessionId) => {
          if (!window.confirm(t('tasks.removeSessionConfirm'))) return
          const result = await taskDetailAction(setBusy, setError, setNotice, t, () => serviceRpc('session.remove', { taskId: task.id, sessionId }), true)
          if (result !== undefined) await onChanged()
        }
        const saveNotes = async () => {
          const result = await taskDetailAction(setBusy, setError, setNotice, t, () => serviceRpc('shared.saveNotes', { taskId: task.id, notes }), true)
          if (result !== undefined) setShared(current => ({ ...current, notes: result.notes }))
        }
        const uploadFiles = async (event) => {
          const files = Array.from(event.target.files || [])
          if (files.length === 0) return
          const ok = await taskDetailAction(setBusy, setError, setNotice, t, async () => {
            for (const file of files) {
              const base64 = await fileToBase64(file)
              await serviceRpc('shared.upload', { taskId: task.id, name: file.name, base64 })
            }
            return true
          }, true)
          event.target.value = ''
          if (ok) await refreshShared()
        }
        const deleteFile = async (file) => {
          if (!window.confirm(t('tasks.deleteFileConfirm'))) return
          const ok = await taskDetailAction(setBusy, setError, setNotice, t, () => serviceRpc('shared.deleteFile', { taskId: task.id, path: file.path }), true)
          if (ok) await refreshShared()
        }
        const submitJob = async () => {
          if (jobWs === '' || jobPrompt.trim() === '') return
          if (autoSend && targetSession === '') return
          const result = await taskDetailAction(setBusy, setError, setNotice, t, () => serviceRpc('job.submit', {
            taskId: task.id, workspaceId: jobWs, title: jobTitle.trim() || t('tasks.longTask'), prompt: jobPrompt,
            autoSend, ...(autoSend ? { targetSessionId: targetSession } : {}),
            estimatedHours: Number(estimate) || 3,
          }), true)
          if (result !== undefined) { setJobTitle(''); setJobPrompt(''); await onChanged() }
        }
        const cancelJob = async (job) => {
          if (!window.confirm(t('tasks.cancelConfirm'))) return
          const result = await taskDetailAction(setBusy, setError, setNotice, t, () => serviceRpc('job.cancel', { id: job.id }), true)
          if (result !== undefined) await onChanged()
        }

        const removeTask = async () => {
          if (!window.confirm(t('tasks.deleteConfirm'))) return
          const result = await taskDetailAction(setBusy, setError, setNotice, t, () => serviceRpc('task.delete', { taskId: task.id }), false)
          if (result !== undefined) await onChanged()
        }
        const options = presets.length > 0 ? presets : [
          { value: 'read-only', name: 'Read only', description: '' },
          { value: 'workspace-write', name: 'Workspace write', description: '' },
          { value: 'danger-full-access', name: 'Full access', description: '' },
        ]
        const presetSelect = (value, onChange, ariaLabel) => h('select', {
          className: 'dsbt-taskSelect', value, 'aria-label': ariaLabel, disabled: busy, onChange,
        }, options.map(option => h('option', { key: option.value, value: option.value }, option.name || option.value)))

        const existingChoices = (sessionsSnapshot?.ids || [])
          .filter(id => !task.sessions.some(item => item.sessionId === id) && sessionsSnapshot?.byId?.[id]?.blank !== true)
        return h('div', { className: 'dsbt-taskDetail' },
          error ? h('div', { className: 'dsbt-error', role: 'alert' }, error) : null,
          notice ? h('div', { className: 'dsbt-notice', role: 'status' }, notice) : null,
          h('div', { className: 'dsbt-taskCard' },
            h('div', { className: 'dsbt-taskCardHead' },
              h('h2', { className: 'dsbt-taskDetailTitle' }, task.title),
              h('button', { type: 'button', className: 'dsbt-button dsbt-danger', disabled: busy, onClick: () => { void removeTask() } }, t('tasks.delete'))),
            h('label', { className: 'dsbt-label' }, t('tasks.newTitle')),
            h('input', { className: 'dsbt-taskInput', type: 'text', value: title, disabled: busy, onChange: event => setTitle(event.target.value) }),
            h('label', { className: 'dsbt-label' }, t('tasks.newDescription')),
            h('textarea', { className: 'dsbt-taskTextarea', rows: 2, value: description, disabled: busy, onChange: event => setDescription(event.target.value) }),
            h('div', null, h('button', {
              type: 'button', className: 'dsbt-button', disabled: busy || title.trim() === '',
              onClick: () => { void taskDetailAction(setBusy, setError, setNotice, t, () => serviceRpc('task.update', { taskId: task.id, title, description }), true).then(result => { if (result !== undefined) return onChanged() }) },
            }, t('tasks.save')))),
          h('div', { className: 'dsbt-taskCard' },
            h('h3', { className: 'dsbt-taskSectionTitle' }, t('tasks.workspaces')),
            task.workspaces.length === 0 ? h('div', { className: 'dsbt-hint' }, t('tasks.needWorkspace')) : null,
            task.workspaces.map(ws => h('div', { className: 'dsbt-taskRow', key: ws.id },
              h('div', { className: 'dsbt-taskRowMain' },
                h('strong', null, ws.name),
                h('code', { className: 'dsbt-taskPath' }, ws.path)),
              presetSelect(ws.preset, event => { void changePreset(ws, event.target.value) }, t('tasks.preset')),
              h('button', { type: 'button', className: 'dsbt-button dsbt-danger', disabled: busy, onClick: () => { void removeWorkspace(ws) } }, t('tasks.removeItem')))),
            h('div', { className: 'dsbt-taskAddRow' },
              h('input', { className: 'dsbt-taskInput dsbt-taskGrow', type: 'text', value: wsPath, disabled: busy, placeholder: t('tasks.pathPlaceholder'), onChange: event => setWsPath(event.target.value) }),
              h('button', { type: 'button', className: 'dsbt-button', disabled: busy, onClick: () => { void ctx.uiWorkspace.pickDirectory().then(path => { if (typeof path === 'string') setWsPath(path) }).catch(error => setError(friendlyTaskError(error, t))) } }, t('tasks.chooseDir'))),
            h('div', { className: 'dsbt-taskAddRow' },
              h('input', { className: 'dsbt-taskInput', type: 'text', value: wsName, disabled: busy, placeholder: t('tasks.newTitle'), onChange: event => setWsName(event.target.value) }),
              presetSelect(wsPreset, event => setWsPreset(event.target.value), t('tasks.preset')),
              h('button', { type: 'button', className: 'dsbt-button', disabled: busy || wsPath.trim() === '', onClick: () => { void addWorkspace() } }, t('tasks.addWorkspace')))),
          h('div', { className: 'dsbt-taskCard' },
            h('h3', { className: 'dsbt-taskSectionTitle' }, t('tasks.sessions')),
            task.sessions.map(item => h('div', { className: 'dsbt-taskRow', key: item.sessionId },
              h('div', { className: 'dsbt-taskRowMain' },
                h('strong', null, item.title),
                h('span', { className: 'dsbt-hint' }, `${task.workspaces.find(ws => ws.id === item.workspaceId)?.name || ''}${item.source === 'long-task' ? ` · ${t('tasks.background')}` : ''}`)),
              h('button', { type: 'button', className: 'dsbt-button', onClick: () => ctx.uiWorkspace.openSession(item.sessionId) }, t('tasks.open')),
              h('button', { type: 'button', className: 'dsbt-button dsbt-danger', disabled: busy, onClick: () => { void removeSession(item.sessionId) } }, t('tasks.removeItem')))),
            h('div', { className: 'dsbt-taskAddRow' },
              h('input', { className: 'dsbt-taskInput', type: 'text', value: newSessionTitle, disabled: busy, placeholder: t('tasks.sessionTitle'), onChange: event => setNewSessionTitle(event.target.value) }),
              h('select', { className: 'dsbt-taskSelect', value: newSessionWs, 'aria-label': t('tasks.workspace'), disabled: busy, onChange: event => setNewSessionWs(event.target.value) },
                task.workspaces.length === 0 ? h('option', { value: '' }, t('tasks.chooseWorkspace')) : task.workspaces.map(ws => h('option', { key: ws.id, value: ws.id }, ws.name))),
              h('button', { type: 'button', className: 'dsbt-button dsbt-primary', disabled: busy || newSessionWs === '', onClick: () => { void createSession() } }, t('tasks.newSession'))),
            h('div', { className: 'dsbt-taskAddRow' },
              existingChoices.length > 0
                ? h('select', { className: 'dsbt-taskSelect dsbt-taskGrow', value: existingId, 'aria-label': t('tasks.addExisting'), disabled: busy, onChange: event => setExistingId(event.target.value) },
                  h('option', { value: '' }, t('tasks.pickExisting')),
                  existingChoices.map(id => h('option', { key: id, value: id }, `${sessionsSnapshot?.byId?.[id]?.title || sessionsSnapshot?.byId?.[id]?.projectionValues?.title || id}`)))
                : h('input', { className: 'dsbt-taskInput dsbt-taskGrow', type: 'text', value: existingId, disabled: busy, placeholder: t('tasks.addExisting'), onChange: event => setExistingId(event.target.value) }),
              h('select', { className: 'dsbt-taskSelect', value: existingWs, 'aria-label': t('tasks.workspace'), disabled: busy, onChange: event => setExistingWs(event.target.value) },
                task.workspaces.length === 0 ? h('option', { value: '' }, t('tasks.chooseWorkspace')) : task.workspaces.map(ws => h('option', { key: ws.id, value: ws.id }, ws.name))),
              h('button', { type: 'button', className: 'dsbt-button', disabled: busy || existingId === '' || existingWs === '', onClick: () => { void addExisting() } }, t('tasks.addExisting')))),
          h('div', { className: 'dsbt-taskCard' },
            h('h3', { className: 'dsbt-taskSectionTitle' }, t('tasks.shared')),
            h('label', { className: 'dsbt-label' }, t('tasks.notes')),
            h('textarea', { className: 'dsbt-taskTextarea', rows: 5, value: notes, disabled: busy, onChange: event => setNotes(event.target.value) }),
            h('div', null, h('button', { type: 'button', className: 'dsbt-button', disabled: busy, onClick: () => { void saveNotes() } }, t('tasks.saveNotes'))),
            h('div', { className: 'dsbt-taskFileList' },
              shared.files.length === 0 ? h('div', { className: 'dsbt-hint' }, t('tasks.noFiles')) : shared.files.map(file => h('div', { className: 'dsbt-taskFileRow', key: file.path },
                h('code', { className: 'dsbt-taskPath' }, file.path),
                h('span', { className: 'dsbt-hint' }, `${Math.max(1, Math.round(file.bytes / 1024))} KB`),
                h('button', { type: 'button', className: 'dsbt-button dsbt-danger', disabled: busy, onClick: () => { void deleteFile(file) } }, t('tasks.removeItem'))))),
            h('label', { className: 'dsbt-button dsbt-taskFileLabel' }, t('tasks.upload'),
              h('input', { type: 'file', multiple: true, disabled: busy, onChange: event => { void uploadFiles(event) } }))),
          h('div', { className: 'dsbt-taskCard' },
            h('h3', { className: 'dsbt-taskSectionTitle' }, t('tasks.longTask')),
            h('div', { className: 'dsbt-hint' }, t('tasks.longDesc')),
            h('input', { className: 'dsbt-taskInput', type: 'text', value: jobTitle, disabled: busy, placeholder: t('tasks.jobTitle'), onChange: event => setJobTitle(event.target.value) }),
            h('textarea', { className: 'dsbt-taskTextarea', rows: 3, value: jobPrompt, disabled: busy, placeholder: t('tasks.promptPlaceholder'), onChange: event => setJobPrompt(event.target.value) }),
            h('div', { className: 'dsbt-taskAddRow' },
              h('select', { className: 'dsbt-taskSelect', value: jobWs, 'aria-label': t('tasks.workspace'), disabled: busy, onChange: event => setJobWs(event.target.value) },
                task.workspaces.length === 0 ? h('option', { value: '' }, t('tasks.chooseWorkspace')) : task.workspaces.map(ws => h('option', { key: ws.id, value: ws.id }, ws.name))),
              h('input', { className: 'dsbt-taskInput dsbt-taskHours', type: 'number', min: 0, step: 0.5, value: estimate, disabled: busy, 'aria-label': t('tasks.estimate'), onChange: event => setEstimate(event.target.value) }),
              h('span', { className: 'dsbt-hint' }, t('tasks.estimate'))),
            h('label', { className: 'dsbt-check' }, h('input', { type: 'checkbox', checked: autoSend, disabled: busy, onChange: event => setAutoSend(event.target.checked) }), h('span', null, t('tasks.autoSend'))),
            autoSend ? h('select', { className: 'dsbt-taskSelect', value: targetSession, 'aria-label': t('tasks.targetSession'), disabled: busy, onChange: event => setTargetSession(event.target.value) },
              task.sessions.length === 0 ? h('option', { value: '' }, t('tasks.chooseTarget')) : task.sessions.map(item => h('option', { key: item.sessionId, value: item.sessionId }, item.title))) : null,
            h('div', null, h('button', { type: 'button', className: 'dsbt-button dsbt-primary', disabled: busy || jobWs === '' || jobPrompt.trim() === '', onClick: () => { void submitJob() } }, t('tasks.submit'))),
            h('h3', { className: 'dsbt-taskSectionTitle' }, t('tasks.jobs')),
            jobs.length === 0 ? h('div', { className: 'dsbt-hint' }, t('tasks.noJobs')) : jobs.slice().sort((a, b) => String(b.createdAt).localeCompare(String(a.createdAt))).map(job => h('div', { className: 'dsbt-taskJob', key: job.id },
              h('div', { className: 'dsbt-taskRow' },
                h('div', { className: 'dsbt-taskRowMain' },
                  h('strong', null, job.title),
                  h('span', { className: 'dsbt-hint' }, `${t(`tasks.status.${job.status}`)} · ${job.id}${job.sessionId ? ` · ${job.sessionId}` : ''}`)),
                h('button', { type: 'button', className: 'dsbt-button', onClick: () => { if (openJob === job.id) setOpenJob(null); else setOpenJob(job.id) } }, openJob === job.id ? t('tasks.hideLog') : t('tasks.showLog')),
                ['queued', 'running'].includes(job.status) ? h('button', { type: 'button', className: 'dsbt-button dsbt-danger', disabled: busy, onClick: () => { void cancelJob(job) } }, t('tasks.cancel')) : null),
              openJob === job.id ? h('div', { className: 'dsbt-taskLog' },
                h('div', { className: 'dsbt-taskRow' },
                  h('span', { className: 'dsbt-hint' }, t('tasks.logNote')),
                  h('button', { type: 'button', className: 'dsbt-button', disabled: logBusy, onClick: () => { void loadLog(job.id) } }, t('tasks.refreshLog'))),
                h('pre', { className: 'dsbt-taskLogBody' }, jobLog || t('tasks.noLog'))) : null))))
      }

      function TasksPage(props) {
        const { t, pluginContext: ctx } = props
        const sessionsSnapshot = typeof props.useSessions === 'function' ? props.useSessions(value => value) : undefined
        const liveSessionIds = (sessionsSnapshot?.ids || []).filter(id => ctx.sessions?.binding?.(id) !== undefined)
        const [data, setData] = useState(null)
        const [error, setError] = useState('')
        const [notice, setNotice] = useState('')
        const [title, setTitle] = useState('')
        const [description, setDescription] = useState('')
        const [selectedId, setSelectedId] = useState(null)
        const [busy, setBusy] = useState(false)
        const [presets, setPresets] = useState([])

        const refresh = async () => {
          try {
            const next = await serviceRpc('list')
            setData(next)
            setError('')
            return next
          } catch (failure) {
            setError(friendlyTaskError(failure, t))
            return undefined
          }
        }
        const retry = () => {
          setError('')
          void refresh()
        }
        useEffect(() => {
          let alive = true
          const tick = async () => {
            try {
              const next = await serviceRpc('list')
              if (alive) { setData(next); setError('') }
            } catch (failure) {
              if (alive) setError(friendlyTaskError(failure, t))
            }
          }
          void tick()
          const timer = setInterval(() => { void tick() }, 3000)
          return () => { alive = false; clearInterval(timer) }
        }, [])
        useEffect(() => {
          let alive = true
          ctx.remote.permissionPresets.catalog().then((result) => {
            if (alive && result?.ok && Array.isArray(result.value?.options)) setPresets(result.value.options)
          }).catch(() => {})
          return () => { alive = false }
        }, [])
        useEffect(() => {
          if (data === null) return
          if (selectedId !== null && data.tasks.some(task => task.id === selectedId)) return
          setSelectedId(data.tasks[0]?.id ?? null)
        }, [data, selectedId])

        const tasks = data?.tasks || []
        const selected = tasks.find(task => task.id === selectedId)
        const selectedJobs = selected ? (data?.jobs || []).filter(job => job.taskId === selected.id) : []
        const createTask = async () => {
          if (busy || title.trim() === '') return
          setBusy(true)
          setError('')
          try {
            const task = await serviceRpc('task.create', { title, description })
            setTitle('')
            setDescription('')
            await refresh()
            setSelectedId(task.id)
            setNotice(t('tasks.notice'))
          } catch (failure) {
            setError(friendlyTaskError(failure, t))
          } finally {
            setBusy(false)
          }
        }
        return h('div', { className: 'dsbt-taskPage' },
          h('div', { className: 'dsbt-taskHead' },
            h('h1', { className: 'dsbt-taskPageTitle' }, t('tasks.title')),
            h('p', { className: 'dsbt-taskSubtitle' }, t('tasks.subtitle'))),
          error ? h('div', { className: 'dsbt-error dsbt-taskGlobalNotice', role: 'alert' }, error) : null,
          notice ? h('div', { className: 'dsbt-notice dsbt-taskGlobalNotice', role: 'status' }, notice) : null,
          data === null ? h('div', { className: 'dsbt-hint' }, error ? '' : t('context.loading')) : null,
          data !== null ? h('div', { className: 'dsbt-taskLayout' },
            h('aside', { className: 'dsbt-taskSide' },
              h('div', { className: 'dsbt-taskCard' },
                h('h2', { className: 'dsbt-taskSideTitle' }, t('tasks.create')),
                h('input', { className: 'dsbt-taskInput', type: 'text', value: title, disabled: busy, placeholder: t('tasks.newTitle'), onChange: event => setTitle(event.target.value) }),
                h('textarea', { className: 'dsbt-taskTextarea', rows: 3, value: description, disabled: busy, placeholder: t('tasks.newDescription'), onChange: event => setDescription(event.target.value) }),
                h('button', { type: 'button', className: 'dsbt-button dsbt-primary', disabled: busy || title.trim() === '', onClick: () => { void createTask() } }, t('tasks.create'))),
              h('div', { className: 'dsbt-taskList' },
                tasks.length === 0 ? h('div', { className: 'dsbt-hint' }, t('tasks.empty')) : tasks.slice().sort((a, b) => String(b.updatedAt).localeCompare(String(a.updatedAt))).map(task => h('button', {
                  key: task.id, type: 'button', className: task.id === selectedId ? 'dsbt-taskItem dsbt-taskItemActive' : 'dsbt-taskItem',
                  onClick: () => { setSelectedId(task.id); setNotice('') },
                }, h('strong', null, task.title), h('span', { className: 'dsbt-hint' }, `${task.sessions.length} · ${task.workspaces.length}`)))),
            ),
            h('section', { className: 'dsbt-taskDetailPane' },
              selected === undefined
                ? h('div', { className: 'dsbt-taskCard' }, h('div', { className: 'dsbt-hint' }, t('tasks.choose')))
                : h(TaskDetail, {
                  key: selected.id, task: selected, jobs: selectedJobs, t, ctx,
                  onChanged: async () => { await refresh() }, sessionsSnapshot, liveSessionIds, presets,
                }))) : null)
      }

      const CSS = `
.dsbt-toolbar{display:flex;align-items:center;gap:2px;flex:0 0 auto}
.dsbt-trigger{appearance:none;display:inline-flex;align-items:center;gap:5px;height:28px;padding:0 7px;border:1px solid transparent;border-radius:8px;background:transparent;color:var(--dsw-alias-label-secondary);font:inherit;font-size:12px;line-height:1;white-space:nowrap;cursor:pointer}
.dsbt-trigger:hover{background:var(--dsw-alias-bg-layer-2);color:var(--dsw-alias-label-primary)}
.dsbt-trigger:focus-visible,.dsbt-button:focus-visible,.dsbt-close:focus-visible,.dsbt-add:focus-visible,.dsbt-chip:focus-visible,.dsbt-template:focus-visible,.dsbt-draftToggle:focus-visible,.dsbt-draftOpen:focus-visible,.dsbt-draftDelete:focus-visible,.dsbt-iconButton:focus-visible,.dsbt-switch:focus-visible,.dsbt-panel:focus-visible,.dsbt-dialog:focus-visible{outline:2px solid var(--dsw-alias-brand-primary);outline-offset:2px}
.dsbt-backdrop{position:fixed;inset:0;z-index:10000;display:flex;align-items:center;justify-content:center;padding:20px;box-sizing:border-box;background:color-mix(in srgb,var(--dsw-alias-label-primary) 32%,transparent);backdrop-filter:blur(2px)}
.dsbt-dialog{display:flex;flex-direction:column;width:min(960px,94vw);max-height:min(90vh,900px);min-height:0;box-sizing:border-box;overflow:hidden;background:var(--dsw-alias-bg-overlay);color:var(--dsw-alias-label-primary);border:1px solid var(--dsw-alias-border-l2);border-radius:18px;box-shadow:0 24px 70px color-mix(in srgb,var(--dsw-alias-label-primary) 24%,transparent);outline:none}
.dsbt-dialog.dsbt-narrow{width:min(620px,94vw)}
.dsbt-header{display:flex;align-items:flex-start;justify-content:space-between;gap:16px;padding:18px 22px 14px;border-bottom:1px solid var(--dsw-alias-border-l1);flex:none}
.dsbt-title{margin:0;font-size:17px;line-height:1.35;font-weight:650;letter-spacing:.01em}
.dsbt-subtitle{margin:4px 0 0;color:var(--dsw-alias-label-secondary);font-size:12px;line-height:1.55}
.dsbt-close{appearance:none;border:0;background:transparent;color:var(--dsw-alias-label-secondary);width:30px;height:30px;border-radius:8px;font-size:22px;line-height:1;cursor:pointer;flex:none}
.dsbt-close:hover{background:var(--dsw-alias-bg-layer-2);color:var(--dsw-alias-label-primary)}
.dsbt-content{display:flex;flex-direction:column;min-height:0;flex:1}
.dsbt-grid{display:grid;grid-template-columns:minmax(0,1.2fr) minmax(275px,.8fr);flex:1;min-height:0}
.dsbt-form{display:flex;flex-direction:column;gap:18px;padding:18px 22px 22px;overflow:auto;min-height:0}
.dsbt-templateBar{display:flex;align-items:center;flex-wrap:wrap;gap:8px}
.dsbt-templates{display:inline-flex;padding:3px;gap:2px;border:1px solid var(--dsw-alias-border-l1);border-radius:10px;background:var(--dsw-alias-bg-layer-2)}
.dsbt-template{appearance:none;border:0;border-radius:7px;background:transparent;color:var(--dsw-alias-label-secondary);padding:5px 10px;font:inherit;font-size:12px;font-weight:600;line-height:1.4;cursor:pointer}
.dsbt-template:hover{color:var(--dsw-alias-label-primary)}
.dsbt-template[aria-pressed="true"]{background:var(--dsw-alias-bg-overlay);color:var(--dsw-alias-label-primary);box-shadow:0 1px 2px color-mix(in srgb,var(--dsw-alias-label-primary) 16%,transparent)}
.dsbt-relayMode > :not(.dsbt-draftBar):not(.dsbt-relayEditor){display:none}
.dsbt-draftBar{display:flex;flex-direction:column;gap:8px;padding-bottom:12px;border-bottom:1px solid var(--dsw-alias-border-l1)}
.dsbt-draftActions{display:flex;align-items:center;flex-wrap:wrap;gap:8px}
.dsbt-draftToggle{appearance:none;border:1px solid var(--dsw-alias-border-l2);border-radius:8px;background:var(--dsw-alias-bg-layer-2);color:var(--dsw-alias-label-primary);padding:4px 10px;font:inherit;font-size:12px;font-weight:600;line-height:1.4;cursor:pointer}
.dsbt-draftToggle:hover{border-color:var(--dsw-alias-brand-primary)}
.dsbt-draftCurrent{flex:1;min-width:120px}
.dsbt-draftList{display:flex;flex-direction:column;gap:6px;max-height:210px;overflow:auto;border:1px solid var(--dsw-alias-border-l1);border-radius:10px;background:var(--dsw-alias-bg-layer-2);padding:6px}
.dsbt-draftItem{display:flex;align-items:stretch;gap:6px}
.dsbt-draftOpen{appearance:none;display:flex;flex:1;min-width:0;flex-direction:column;align-items:flex-start;gap:2px;border:0;border-radius:7px;background:transparent;color:inherit;padding:6px 8px;font:inherit;text-align:left;cursor:pointer}
.dsbt-draftOpen:hover{background:var(--dsw-alias-bg-overlay)}
.dsbt-draftTitle{font-size:12.5px;font-weight:600;line-height:1.5;color:var(--dsw-alias-label-primary);overflow-wrap:anywhere}
.dsbt-draftMeta{font-size:11.5px;line-height:1.5;color:var(--dsw-alias-label-secondary)}
.dsbt-draftDelete{appearance:none;flex:none;border:0;border-radius:7px;background:transparent;color:var(--dsw-alias-label-secondary);padding:0 8px;font:inherit;font-size:11.5px;cursor:pointer}
.dsbt-draftDelete:hover{color:var(--dsw-alias-state-error-primary);background:var(--dsw-alias-bg-overlay)}
.dsbt-relayEditor textarea{width:100%;min-height:250px;resize:vertical}
.dsbt-field{display:flex;flex-direction:column;gap:7px;min-width:0}
.dsbt-labelRow{display:flex;align-items:baseline;flex-wrap:wrap;gap:8px}
.dsbt-label{font-size:13px;font-weight:650;line-height:1.4}
.dsbt-hint{font-size:12px;line-height:1.55;color:var(--dsw-alias-label-secondary)}
.dsbt-form textarea,.dsbt-panel input[type="number"]{font:inherit;color:var(--dsw-alias-label-primary);background:var(--dsw-alias-bg-layer-2);border:1px solid var(--dsw-alias-border-l1);border-radius:10px;padding:9px 11px;line-height:1.55;outline:none;box-sizing:border-box}
.dsbt-form textarea{width:100%;resize:vertical;min-height:38px}
.dsbt-form textarea:focus,.dsbt-panel input[type="number"]:focus{border-color:var(--dsw-alias-brand-primary)}
.dsbt-form textarea::placeholder{color:var(--dsw-alias-state-idle-primary);opacity:.85}
.dsbt-row{display:flex;align-items:flex-start;gap:6px;min-width:0}
.dsbt-row textarea{flex:1;min-width:0}
.dsbt-iconButton{appearance:none;display:inline-flex;align-items:center;justify-content:center;flex:none;width:30px;height:34px;border:1px solid transparent;border-radius:8px;background:transparent;color:var(--dsw-alias-label-secondary);font:inherit;font-size:16px;line-height:1;cursor:pointer}
.dsbt-iconButton:hover{background:var(--dsw-alias-bg-layer-2);color:var(--dsw-alias-label-primary)}
.dsbt-star[aria-pressed="true"]{color:var(--dsw-alias-state-warn-primary);background:color-mix(in srgb,var(--dsw-alias-state-warn-primary) 12%,transparent)}
.dsbt-add{appearance:none;align-self:flex-start;border:0;border-radius:7px;background:transparent;color:var(--dsw-alias-brand-primary);padding:3px 5px;margin-left:-5px;font:inherit;font-size:12px;line-height:1.5;cursor:pointer}
.dsbt-add:hover{background:color-mix(in srgb,var(--dsw-alias-brand-primary) 10%,transparent)}
.dsbt-add:disabled{opacity:.5;cursor:not-allowed}
.dsbt-chips{display:flex;flex-wrap:wrap;gap:6px}
.dsbt-chip{appearance:none;border:1px solid var(--dsw-alias-border-l1);border-radius:999px;background:var(--dsw-alias-bg-layer-2);color:var(--dsw-alias-label-primary);font:inherit;font-size:12px;line-height:1.45;text-align:left;padding:5px 9px;cursor:pointer}
.dsbt-chip:hover{border-color:var(--dsw-alias-brand-primary)}
.dsbt-previewPane{display:flex;flex-direction:column;min-height:0;min-width:0;border-left:1px solid var(--dsw-alias-border-l1);background:var(--dsw-alias-bg-layer-1)}
.dsbt-previewHeader{padding:18px 20px 8px;color:var(--dsw-alias-label-secondary);font-size:12px;font-weight:650;letter-spacing:.02em;flex:none}
.dsbt-previewBody{margin:0;padding:2px 20px 22px;overflow:auto;white-space:pre-wrap;overflow-wrap:anywhere;font:12.5px/1.7 ui-monospace,SFMono-Regular,Consolas,"Liberation Mono",monospace;color:var(--dsw-alias-label-primary);flex:1;min-height:0}
.dsbt-previewEmpty{padding:8px 20px 22px;color:var(--dsw-alias-label-secondary);font-size:12px;line-height:1.65}
.dsbt-footer{display:flex;align-items:flex-start;justify-content:space-between;gap:14px;flex:none;flex-wrap:wrap;padding:12px 20px;border-top:1px solid var(--dsw-alias-border-l1);background:var(--dsw-alias-bg-overlay)}
.dsbt-footInfo{display:flex;flex-direction:column;gap:6px;min-width:180px;flex:1}
.dsbt-actions{display:flex;align-items:center;gap:8px;flex:none}
.dsbt-button{appearance:none;display:inline-flex;align-items:center;justify-content:center;min-height:34px;padding:6px 14px;border-radius:9px;border:1px solid var(--dsw-alias-border-l2);background:var(--dsw-alias-bg-layer-1);color:var(--dsw-alias-label-primary);font:inherit;font-size:13px;font-weight:600;line-height:1.25;cursor:pointer}
.dsbt-button:hover:not(:disabled){background:var(--dsw-alias-bg-layer-2)}
.dsbt-primary{background:var(--dsw-alias-brand-primary);border-color:var(--dsw-alias-brand-primary);color:var(--dsw-alias-bg-base)}
.dsbt-primary:hover:not(:disabled){background:var(--dsw-alias-brand-primary);opacity:.9}
.dsbt-button:disabled{opacity:.48;cursor:not-allowed}
.dsbt-check{display:flex;align-items:flex-start;gap:7px;font-size:12px;line-height:1.55;color:var(--dsw-alias-label-primary);cursor:pointer}
.dsbt-check input{margin:2px 0 0;accent-color:var(--dsw-alias-brand-primary)}
.dsbt-warn,.dsbt-error,.dsbt-notice{font-size:12px;line-height:1.55;border-radius:8px;padding:6px 9px}
.dsbt-warn{color:var(--dsw-alias-state-warn-primary);background:color-mix(in srgb,var(--dsw-alias-state-warn-primary) 11%,transparent)}
.dsbt-error{color:var(--dsw-alias-state-error-primary);background:color-mix(in srgb,var(--dsw-alias-state-error-primary) 11%,transparent)}
.dsbt-notice{color:var(--dsw-alias-label-primary);background:var(--dsw-alias-bg-layer-2)}
.dsbt-panel{display:flex;flex-direction:column;gap:18px;padding:18px 22px 22px;overflow:auto;min-height:0}
.dsbt-switchRow{display:flex;align-items:flex-start;gap:12px}
.dsbt-switch{appearance:none;position:relative;flex:none;width:38px;height:22px;margin-top:1px;padding:0;border-radius:999px;border:1px solid var(--dsw-alias-border-l2);background:var(--dsw-alias-bg-layer-2);cursor:pointer;transition:background .15s ease,border-color .15s ease}
.dsbt-switch::after{content:"";position:absolute;top:2px;left:2px;width:16px;height:16px;border-radius:50%;background:var(--dsw-alias-label-secondary);transition:transform .15s ease}
.dsbt-switch[aria-checked="true"]{background:var(--dsw-alias-brand-primary);border-color:var(--dsw-alias-brand-primary)}
.dsbt-switch[aria-checked="true"]::after{transform:translateX(16px);background:var(--dsw-alias-bg-base)}
.dsbt-switch:disabled{opacity:.45;cursor:not-allowed}
.dsbt-switchText{display:flex;flex-direction:column;gap:4px;min-width:0}
.dsbt-switchLabel{font-size:13px;font-weight:650;line-height:1.5}
.dsbt-sr{position:absolute;width:1px;height:1px;padding:0;margin:-1px;overflow:hidden;clip:rect(0,0,0,0);white-space:nowrap;border:0}
.dsbt-infoGrid{display:grid;grid-template-columns:auto minmax(0,1fr);gap:8px 14px;align-items:center;padding:12px 0;border-top:1px solid var(--dsw-alias-border-l1);border-bottom:1px solid var(--dsw-alias-border-l1)}
.dsbt-infoKey{font-size:12px;color:var(--dsw-alias-label-secondary)}
.dsbt-code{display:inline-block;font:12px/1.5 ui-monospace,SFMono-Regular,Consolas,"Liberation Mono",monospace;background:var(--dsw-alias-bg-layer-2);border:1px solid var(--dsw-alias-border-l1);border-radius:6px;padding:2px 7px;color:var(--dsw-alias-label-primary)}
.dsbt-envBlock,.dsbt-emptyBlock{display:flex;flex-direction:column;gap:9px}
.dsbt-envList{display:flex;flex-direction:column;gap:8px}
.dsbt-env{display:flex;align-items:center;flex-wrap:wrap;gap:8px}
.dsbt-warnTag{font-size:11px;color:var(--dsw-alias-state-warn-primary)}
.dsbt-emptyBlock{padding:12px 14px;border:1px dashed var(--dsw-alias-border-l2);border-radius:11px}
.dsbt-loading{padding:22px 0;color:var(--dsw-alias-label-secondary);font-size:13px}
.dsbt-usageCard{display:flex;align-items:baseline;flex-wrap:wrap;gap:10px;padding:12px 14px;border:1px solid var(--dsw-alias-border-l1);border-radius:11px;background:var(--dsw-alias-bg-layer-1)}
.dsbt-usageLabel{font-size:12px;color:var(--dsw-alias-label-secondary)}
.dsbt-usageValue{font-size:24px;line-height:1.2;font-weight:650;color:var(--dsw-alias-label-primary)}
.dsbt-number{display:flex;align-items:center;gap:8px}
.dsbt-number input[type="number"]{width:92px}
.dsbt-radioGroup{display:flex;flex-direction:column;gap:8px;margin:0;padding:0;border:0;min-width:0}
.dsbt-radioGroup legend{padding:0;margin-bottom:7px}
.dsbt-radioRow{display:flex;align-items:flex-start;gap:8px;padding:8px 10px;border:1px solid var(--dsw-alias-border-l1);border-radius:9px;background:var(--dsw-alias-bg-layer-1);cursor:pointer}
.dsbt-radioRow:hover{border-color:var(--dsw-alias-border-l2)}
.dsbt-radioRow input{flex:none;margin:3px 0 0;accent-color:var(--dsw-alias-brand-primary)}
.dsbt-radioText{display:flex;flex-direction:column;gap:2px;min-width:0}
.dsbt-radioTitle{font-size:12.5px;font-weight:600;line-height:1.5;color:var(--dsw-alias-label-primary)}
.dsbt-radioDesc{display:block}
.dsbt-hubList{display:flex;flex-direction:column;gap:10px}
.dsbt-hubCard{appearance:none;display:grid;grid-template-columns:minmax(0,1fr) auto;gap:4px 14px;align-items:center;text-align:left;border:1px solid var(--dsw-alias-border-l1);border-radius:12px;background:var(--dsw-alias-bg-layer-1);padding:14px 16px;color:inherit;font:inherit;cursor:pointer}
.dsbt-hubCard:hover{border-color:var(--dsw-alias-brand-primary);background:var(--dsw-alias-bg-layer-2)}
.dsbt-hubCard:focus-visible{outline:2px solid var(--dsw-alias-brand-primary);outline-offset:2px}
.dsbt-hubTitle{font-size:14px;font-weight:650;color:var(--dsw-alias-label-primary)}
.dsbt-hubCard .dsbt-hint{grid-column:1/2}
.dsbt-hubOpen{grid-column:2;grid-row:1/3;align-self:center;color:var(--dsw-alias-brand-primary);font-size:12px;font-weight:600;white-space:nowrap}
.dsbt-taskPage{height:100%;overflow:auto;padding:24px 28px 72px;background:var(--dsw-alias-bg-base);color:var(--dsw-alias-label-primary);box-sizing:border-box}
.dsbt-taskHead{max-width:1320px}
.dsbt-taskPageTitle{margin:0;font-size:22px;line-height:1.35;font-weight:650}
.dsbt-taskSubtitle{margin:6px 0 18px;color:var(--dsw-alias-label-secondary);font-size:13px;line-height:1.6}
.dsbt-taskLayout{display:grid;grid-template-columns:280px minmax(0,1fr);gap:18px;max-width:1320px;align-items:start}
.dsbt-taskSide{display:flex;flex-direction:column;gap:12px;position:sticky;top:0;max-height:calc(100vh - 80px);overflow:auto}
.dsbt-taskCard{display:flex;flex-direction:column;gap:10px;min-width:0;padding:14px;border:1px solid var(--dsw-alias-border-l1);border-radius:12px;background:var(--dsw-alias-bg-layer-1)}
.dsbt-taskCardHead{display:flex;justify-content:space-between;align-items:flex-start;gap:12px}
.dsbt-taskSideTitle,.dsbt-taskDetailTitle,.dsbt-taskSectionTitle{margin:0;color:var(--dsw-alias-label-primary);font-weight:650}
.dsbt-taskSideTitle{font-size:14px}
.dsbt-taskDetailTitle{font-size:18px}
.dsbt-taskSectionTitle{font-size:14px;margin-top:4px}
.dsbt-taskPage input[type="text"],.dsbt-taskPage input[type="number"],.dsbt-taskPage textarea,.dsbt-taskPage select{font:inherit;color:var(--dsw-alias-label-primary);background:var(--dsw-alias-bg-layer-2);border:1px solid var(--dsw-alias-border-l1);border-radius:9px;padding:7px 9px;line-height:1.5;outline:none;box-sizing:border-box;min-width:0}
.dsbt-taskPage textarea{width:100%;resize:vertical}
.dsbt-taskPage input[type="text"]:focus,.dsbt-taskPage input[type="number"]:focus,.dsbt-taskPage textarea:focus,.dsbt-taskPage select:focus{border-color:var(--dsw-alias-brand-primary)}
.dsbt-taskInput{width:100%}
.dsbt-taskGrow{flex:1}
.dsbt-taskHours{width:85px;flex:none}
.dsbt-taskSelect{max-width:220px}
.dsbt-taskRow{display:flex;align-items:flex-start;gap:8px;flex-wrap:wrap}
.dsbt-taskRowMain{display:flex;flex-direction:column;gap:2px;flex:1;min-width:120px}
.dsbt-taskPath{font:11.5px/1.5 ui-monospace,SFMono-Regular,Consolas,"Liberation Mono",monospace;color:var(--dsw-alias-label-secondary);overflow-wrap:anywhere}
.dsbt-taskAddRow{display:flex;align-items:center;gap:8px;flex-wrap:wrap}
.dsbt-taskList{display:flex;flex-direction:column;gap:6px}
.dsbt-taskItem{appearance:none;display:flex;flex-direction:column;align-items:flex-start;gap:3px;width:100%;text-align:left;padding:9px 11px;border:1px solid transparent;border-radius:10px;background:transparent;color:var(--dsw-alias-label-primary);font:inherit;cursor:pointer;box-sizing:border-box}
.dsbt-taskItem:hover{background:var(--dsw-alias-bg-layer-2)}
.dsbt-taskItem:focus-visible{outline:2px solid var(--dsw-alias-brand-primary);outline-offset:2px}
.dsbt-taskItemActive{background:var(--dsw-alias-bg-layer-2);border-color:var(--dsw-alias-brand-primary)}
.dsbt-taskItem .dsbt-hint{font-size:11px}
.dsbt-taskDetail{display:flex;flex-direction:column;gap:12px;min-width:0}
.dsbt-taskDetailPane{min-width:0}
.dsbt-taskFileList,.dsbt-taskJob{display:flex;flex-direction:column;gap:8px}
.dsbt-taskFileRow{display:flex;align-items:center;gap:8px;flex-wrap:wrap}
.dsbt-taskFileLabel{position:relative;overflow:hidden}
.dsbt-taskFileLabel input{position:absolute;inset:0;width:100%;opacity:0;cursor:pointer}
.dsbt-taskJob{border-top:1px solid var(--dsw-alias-border-l1);padding-top:10px}
.dsbt-taskLog{display:flex;flex-direction:column;gap:8px}
.dsbt-taskLogBody{margin:0;max-height:300px;overflow:auto;white-space:pre-wrap;overflow-wrap:anywhere;font:12px/1.6 ui-monospace,SFMono-Regular,Consolas,"Liberation Mono",monospace;background:var(--dsw-alias-bg-layer-2);border:1px solid var(--dsw-alias-border-l1);border-radius:9px;padding:10px;color:var(--dsw-alias-label-primary)}
.dsbt-danger{color:var(--dsw-alias-state-error-primary)}
.dsbt-danger:hover:not(:disabled){background:color-mix(in srgb,var(--dsw-alias-state-error-primary) 10%,transparent)}
.dsbt-taskGlobalNotice{max-width:1320px}
.dsbt-panelFootnote{font-size:11.5px;line-height:1.65;color:var(--dsw-alias-label-secondary);padding-top:12px;border-top:1px solid var(--dsw-alias-border-l1)}
@media (max-width:900px){.dsbt-taskLayout{grid-template-columns:1fr}.dsbt-taskSide{position:static;max-height:none}}
@media (max-width:760px){.dsbt-backdrop{padding:10px}.dsbt-grid{grid-template-columns:1fr;overflow:auto}.dsbt-form{overflow:visible}.dsbt-previewPane{border-left:0;border-top:1px solid var(--dsw-alias-border-l1);min-height:180px}.dsbt-previewBody{max-height:260px}.dsbt-header{padding:14px 16px 11px}.dsbt-form,.dsbt-panel{padding-left:16px;padding-right:16px}.dsbt-footer{padding:10px 14px}}
@media (prefers-reduced-motion:reduce){.dsbt-switch,.dsbt-switch::after{transition:none}}
`

      function Toolbar(props) {
        const { t } = props
        const Portal = props.useDocumentPortal()
        const projectedCwd = props.useProjection('workingDirectory')
        const sessions = typeof props.useSessions === 'function' ? props.useSessions(state => state) : undefined
        const workspaceCwd = typeof projectedCwd === 'string'
          ? projectedCwd
          : sessions?.byId?.[props.sessionId]?.cwd
        const [mode, setMode] = useState(null)
        const style = h('style', { key: 'dsbt-style', dangerouslySetInnerHTML: { __html: CSS } })
        const openQuickInput = () => setMode('structure')
        const openTaskOptimization = () => setMode('optimize')
        const pickOptimization = (id) => {
          if (id === 'tasks') {
            setMode(null)
            props.pluginContext.layout.selectPanel('better-task')
            return
          }
          setMode(id)
        }
        return h(React.Fragment, null,
          style,
          h('div', { className: 'dsbt-toolbar', role: 'group', 'aria-label': `${t('toolbar.structure')} / ${t('toolbar.optimize')}` },
            h('button', {
              type: 'button', className: 'dsbt-trigger',
              'aria-label': t('toolbar.structure'), title: t('toolbar.structure'), onClick: openQuickInput,
            }, h(Icon, { kind: 'list' }), t('toolbar.structure')),
            h('button', {
              type: 'button', className: 'dsbt-trigger',
              'aria-label': t('toolbar.optimize'), title: t('toolbar.optimize'), onClick: openTaskOptimization,
            }, h(Icon, { kind: 'book' }), t('toolbar.optimize'))),
          mode === 'structure' ? h(StructureModal, {
            ...props, Portal, workspaceCwd, onClose: (accepted) => setMode(null),
          }) : null,
          mode === 'optimize' ? h(TaskHubModal, {
            Portal, t, onClose: () => setMode(null), onPick: pickOptimization,
          }) : null,
          mode === 'handbook' ? h(HandbookModal, {
            ctx: props.pluginContext, sessionId: props.sessionId, Portal, t, onClose: () => setMode(null),
          }) : null,
          mode === 'context' ? h(ContextOptimizerModal, {
            ctx: props.pluginContext, sessionId: props.sessionId, workspaceCwd, Portal, t, useProjection: props.useProjection,
            onClose: () => setMode(null),
          }) : null)
      }

      function apply(ctx) {
        ctx.effect(() => ctx.locale.register(NS, { zh, en }), 'dsh-better-task: locales')
        const BoundToolbar = props => h(Boundary, null, h(Toolbar, { ...props, pluginContext: ctx }))
        const BoundTasksPage = props => h(Boundary, null,
          h('style', { key: 'dsbt-task-style', dangerouslySetInnerHTML: { __html: CSS } }),
          h(TasksPage, { ...props, pluginContext: ctx }))
        ctx.slots.inject('conversation.input.left', () => ctx.slots.register({
          name: 'conversation.input.left',
          id: 'dsh-better-task',
          order: 20,
          locale: NS,
        }, BoundToolbar))
        ctx.slots.inject('main', () => ctx.slots.register({
          name: 'main',
          key: 'better-task',
          locale: NS,
        }, BoundTasksPage))
        ctx.slots.inject('sidebar.panellist', () => ctx.slots.register({
          name: 'sidebar.panellist',
          id: 'better-task',
          order: 20,
          label: () => ctx.locale.bind(NS)('taskNav'),
          locale: NS,
        }, TaskNavIcon))
      }

      return {
        inject: ['slots', 'remote', 'remote:commands', 'remote:workspaceFiles', 'remote:permissionPresets', 'locale', 'uiWorkspace', 'sessions', 'workspaces', 'layout'],
        apply,
        __test: { formatPrompt, parseStatus },
      }
    },
  })
})()
