# 发布流程

公开版本号以 `package.json` 的 `version` 为唯一来源。当前发布是 **0.1.0-beta.1**，使用带预发布后缀的标准 SemVer；`docs/internal/version.json` 的内部开发序号不属于公开版本，也不能写进提交、标签或发布说明。

## 发布前

1. 更新 `package.json` 的 `version`。
2. 同步更新 `README.md` 的当前版本、`docs/versioning.md` 和 `CHANGELOG.md` 的版本段落；功能或安装方式变化时一并更新相关文档。
3. 运行完整检查。没有构建步骤，没有运行时依赖，测试直接跑 Node 内置的 test runner：

   ```powershell
   npm run verify
   npm pack --dry-run
   ```

4. 检查 `npm pack --dry-run` 的文件列表不包含 `docs/internal/`、测试产物、日志或本机数据。
5. 需要维护者本地开发序号时运行 `npm run version:dev`；它只写被忽略的 `docs/internal/version.json`，不要提交该目录。

## 发布步骤

版本提交到 `main` 后，发布 tag 和 npm 包：

```powershell
# 工作区应干净
git status --short
git tag -a v0.1.0-beta.1 -m "dsh-better-task 0.1.0-beta.1"
git push origin main
git push origin v0.1.0-beta.1
```

推送 `v*` tag 会触发 `.github/workflows/release.yml`：

1. 重新运行 `npm run verify`；
2. `npm pack --pack-destination dist` 生成 `dsh-better-task-<version>.tgz`；
3. 若仓库 Actions secret `NPM_TOKEN` 存在，运行 `npm publish --access public`；
4. 创建 GitHub Release，上传 tarball，标题为 `dsh-better-task v<version>`；版本带连字符时标记为 prerelease。

没有配置 `NPM_TOKEN` 时，Release 仍会创建，只是跳过 npm 发布。此时在有权发布该包的机器上手动发布：

```powershell
npm login --auth-type=web
npm whoami
npm publish --access public
```

`NPM_TOKEN` 应是能发布 `dsh-better-task` 的 npm token，只保存在 GitHub 仓库的 Actions secret 中，不写入仓库。不要使用 `--tag next` 发布后却让 README 默认安装 `latest`；当前只有一个 beta 时可以用 `npm dist-tag add dsh-better-task@0.1.0-beta.1 latest` 让 `dsh plugin add dsh-better-task` 解析到这个版本。

首次发布是异步的，npm 会先为全新包创建 `0.0.0-stage` 临时占位，并把提交的版本放进待发布队列。**不要在这时重复 `npm publish`**：会得到 `E409 Cannot publish over previously staged version`。轮询 `https://registry.npmjs.org/dsh-better-task`，直到 `versions` 中出现真实版本、`dist-tags.latest` 指向它、`dist.tarball` 下载成功再对外宣传。0.1.0-beta.1 的首次登记约在几十秒到两分钟内完成。

也可以在 GitHub Actions 中开启 npm Trusted Publishing 代替长期 token；本仓库的 workflow 只保留了 `NPM_TOKEN` 路径，启用 OIDC 时请同步调整 workflow 的权限和认证。

## 发布后核对

```powershell
npm view dsh-better-task@0.1.0-beta.1 version dist.tarball
```

- npm 页面：<https://www.npmjs.com/package/dsh-better-task>
- GitHub Release：<https://github.com/ST-Kdream/dsh-better-task/releases>
- GitHub 仓库 topics 必须包含 `dsh-plugin`。
- 在一个干净的 DSH profile 中安装刚发布的版本；安装包名在发布 24 小时内可能被解析器跳过，这时显式写版本号。

## awesome-dsh-plugin 收录

按照 [awesome-dsh-plugin 的贡献指南](https://github.com/awesome-dsh-plugin/awesome-dsh-plugin/blob/main/contributing.md)，只添加一个数据文件，不手工修改其生成的 README：

```text
data/plugins/ST-Kdream__dsh-better-task.yml
```

内容约定：

```yaml
url: https://github.com/ST-Kdream/dsh-better-task
name: ST-Kdream/dsh-better-task
category: workflow
description:
  en: Optional task-execution patches for DSH with Quick Input drafts, an environment handbook, a context-use reminder, a multi-workspace task center, and detached background tasks.
  zh: 为 DSH 提供可选的任务执行补丁：快捷输入草稿、环境手册、上下文利用提醒、多工作区任务中心，以及可脱离 DSH 运行的后台长任务。
```

提交前确认仓库声明了 `dsh.bundle` 和 `cordis.patch.yml`、真实可用、创建满 1 天、已有 `dsh-plugin` topic。新仓库刚创建时未满 1 天会被自动检查拦下，等满足条件后再看状态；不要手动编辑生成后的 README。

本次投稿通过 fork 仓库新分支添加上述 YAML，再向上游发起 PR。
