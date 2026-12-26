# 版本规则

当前公开版本是 **0.1.0-beta.1**。

## 公开版本

`package.json` 的 `version` 使用标准语义化版本 `MAJOR.MINOR.PATCH`，可选地加预发布后缀（例如 `0.1.0-beta.1`）。它是公开版本的唯一来源；预发布后缀不是独立的内部开发序号。

- `PATCH`：兼容的修复或小调整。
- `MINOR`：向后兼容的新补丁、新模板或新的可选开关。
- `MAJOR`：需要用户迁移的不兼容变化。

每次公开版本变化，同步更新 `package.json`、本文件、`README.md` 和 `CHANGELOG.md`。发布标签和提交说明只使用该公开版本，例如 `v0.1.0-beta.1`；不要添加第四段数字或把内部开发序号写进公开版本、标签或提交说明。

`engines.dsh` 是该公开版本声明支持的 DSH 版本范围，不代表项目自身版本。当前声明为 `^0.3.0-rc.5`，实际验证版本写在 README。

发布前运行：

```powershell
npm run verify
```

## 开发过程的本地记录

维护者可以在 `docs/internal/` 里记录开发序号和阶段笔记。这个目录被 `.gitignore` 排除，不属于公开仓库、发布包或版本标签，也不应该出现在提交说明、README、CHANGELOG、标签或其他公开说明里。

`npm run version:dev` 只用于维护那份本地记录，不会改动 `package.json`。没有这份内部记录的人依然可以克隆、测试和构建公开版本。
