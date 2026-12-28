# 参与开发

## 环境

- Node.js 24 或更新（测试使用 Node 24 的 `--test-isolation=none`）。
- DeepSeek Harness `0.4.0-rc.1`，用于真实页面验证。
- 插件是纯 ESM JavaScript，没有构建步骤；不要引入浏览器端需要编译才能运行的源码。

## 本地检查

```powershell
npm test
npm run check
```

需要真实界面或工具守卫验证时，把整个项目目录作为本地 bundle 安装到 DSH，在独立会话或一次性工作区操作。不要把测试用环境手册、记录或开关留在用户的工作区。

## 修改约定

- 使用两空格缩进、单引号和行尾分号；保持现有纯 JavaScript 风格。
- 每个补丁独立，入口明确。不要为了一个新功能改变默认任务流程；默认行为应与没装插件时一致。
- 会阻断工具或写入文件的开关必须默认关闭，名称和说明必须写明实际强制范围。
- 不新增自定义会话事件类型。需要状态时优先放 Host/工作区，界面状态从现有标准属性和命令读取。
- 环境手册仍然只是提醒。新增任何“强制”描述前，确认机制真的能保证它，并给出测试。
- 改动用户可见行为时同步更新公开的 `docs/`、`README.md` 和 `CHANGELOG.md`。维护者自己的过程笔记放在被忽略的 `docs/internal/`，不要提交。

## 版本

公开版本遵循标准语义化版本（可带预发布后缀，如 `0.1.0-beta.2`），修改时同步更新 `package.json`、README、CHANGELOG、`docs/release-notes.md` 和公开文档。提交说明、标签和发布说明只使用这个公开版本号，不混入内部开发序号。

维护者如需记录本地开发序号，使用：

```powershell
npm run version:dev
```

该命令只写被 Git 忽略的 `docs/internal/version.json`，不会修改 `package.json`。内部序号不得进入提交说明、公开文档、发布标签或发布包。规则详见 [docs/versioning.md](docs/versioning.md)。

## 测试对象

- `tests/handbook.test.js`：设置、文档边界、索引、未复核记录和路径安全。
- `tests/host.test.js`：用一个模拟 Host 上下文验证工具、守卫、提示片段和命令接线。
- `tests/task-optimizer.test.js`：上下文设置、结构化/接力草稿、交接文档和提醒文本。
- `tests/context-runtime.test.js`：阈值注入、询问拦截、提醒重置和 `save_handoff`。
- `tests/client.test.js`：任务说明与接续反馈两种模板的文本拼接，以及状态文本解析。

真实页面验证不能由这些测试替代，尤其是插槽渲染、模态框键盘行为、发送确认、草稿读取和真实上下文注入。
