# 版本规则

当前公开版本是 **0.1.0-beta.2**。

## 公开版本

`package.json` 的 `version` 使用标准语义化版本 `MAJOR.MINOR.PATCH`，可选地加预发布后缀（例如 `0.1.0-beta.2`）。它是公开版本的唯一来源；预发布后缀不是独立的内部开发序号。

- `PATCH`：兼容的修复或小调整。
- `MINOR`：向后兼容的新补丁、新模板或新的可选开关。
- `MAJOR`：需要用户迁移的不兼容变化。

每次公开版本变化，同步更新 `package.json`、本文件、`README.md`、`CHANGELOG.md` 和覆盖式的 `docs/release-notes.md`。发布标签和提交说明只使用该公开版本，例如 `v0.1.0-beta.2`；不要添加第四段数字或把内部开发序号写进公开版本、标签或提交说明。

`engines.dsh` 是该公开版本声明支持的 DSH 最低版本，不代表项目自身版本。当前声明为 **`>=0.4.0-rc.1`**，不设版本上限。DSH 的兼容检查使用 SemVer 的 `includePrerelease`，因此仅下限范围也会接受更新的预发布版和正式版；这是为避免 DSH 频繁更新时反复修改声明和重新发布。实际验证版本写在 README，兼容性仍以真实接口验证为准。

发布说明由 tag 触发的 `Release` 工作流读取 `docs/release-notes.md` 生成，该文件只保存当前版本的“新增内容 / 修改与优化 / 修复问题”三节，不累计历史；历史记录保留在 `CHANGELOG.md`。流程细则见 `docs/releasing.md`。

发布前运行：

```powershell
npm run verify
```

## 开发过程的本地记录

维护者可以在 `docs/internal/` 里记录开发序号和阶段笔记。这个目录被 `.gitignore` 排除，不属于公开仓库、发布包或版本标签，也不应该出现在提交说明、README、CHANGELOG、标签或其他公开说明里。

`npm run version:dev` 只用于维护那份本地记录，不会改动 `package.json`。没有这份内部记录的人依然可以克隆、测试和构建公开版本。
