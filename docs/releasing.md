# 发布流程

公开版本号以 `package.json` 的 `version` 为唯一来源。当前版本是 **0.1.0-beta.2**。每次公开版本变化，同步更新 `package.json`、`README.md`、`docs/versioning.md`、`CHANGELOG.md` 和本次专用的 `docs/release-notes.md`；`docs/internal/version.json` 的内部开发序号不属于公开版本。

发布由 **Git tag** 驱动。不要直接手工运行 `npm publish` 或先创建 GitHub Release，正常发布统一走 `.github/workflows/release.yml`。

## 一次性设置

- GitHub 仓库与 npm 包的 `repository.url` 对应：`https://github.com/ST-Kdream/dsh-better-task`。
- 在 npm 包的 Trusted Publishing 设置中登记 GitHub Actions：仓库 `ST-Kdream/dsh-better-task`、工作流文件名 `release.yml`，允许直接发布。这样工作流使用 GitHub OIDC 换取短期 npm 发布凭据，不需要长期 `NPM_TOKEN`。
- 仓库 Actions 保持启用；工作流自己声明 `contents: write` 和 `id-token: write`。

`npm trust github dsh-better-task --file release.yml --repo ST-Kdream/dsh-better-task --allow-publish -y` 可用于登记上述关系。它只需要维护者本机已有的 npm 登录和二次验证，不会把密码写入仓库。

## 发布前

1. 修改功能和文档后，更新 `package.json` 的 `version`。
2. 同步更新 `README.md` 的当前版本、`docs/versioning.md`、`CHANGELOG.md` 中对应版本段落。
3. **只写当前版本**到 `docs/release-notes.md`。这是覆盖式文件，不累计历史；历史保存在 `CHANGELOG.md`。格式固定：

   ```markdown
   # 0.1.0-beta.2

   ## 新增内容
   - ...

   ## 修改与优化
   - ...

   ## 修复问题
   - ...
   ```

   三个二级标题都必须存在且非空。工作流会把这个文件原文作为 GitHub Release 正文。
4. 本地完整验证：

   ```powershell
   npm run verify
   npm pack --dry-run
   git status --short
   ```

5. 提交版本和说明文件，确认工作区干净，**取得维护者的发布许可**后再打 tag。

## 推送 tag 后发生什么

```powershell
git tag -a v0.1.0-beta.2 -m "dsh-better-task 0.1.0-beta.2"
git push origin main
git push origin v0.1.0-beta.2
```

推送 `v*` tag 会触发 `Release` 工作流：

1. `node scripts/release-gate.mjs` 读取 tag。它会确认：
   - tag 类型是 tag ref，且该 tag 在 GitHub 上存在；
   - tag 去掉 `v` 后与 `package.json` 的 `version` 完全一致；
   - 该版本按 SemVer 大于最新已发布的 GitHub Release 版本（考虑预发布版本、数值型预发布标识，并忽略草稿）；不存在旧 Release 时视为可发布；
   - `docs/release-notes.md` 的 H1 是当前版本，且包含“新增内容 / 修改与优化 / 修复问题”三节和非空内容。
2. 若不比现有最新 Release 新，gate 输出 `publish=false`，后续发布步骤跳过，不重复发布。
3. 若通过：先运行 `npm run verify`，再用 npm 11.17 的 Trusted Publishing（GitHub OIDC，`--provenance`、`--access public`、`--tag latest`）发布到 npm。npm 11 要求预发布版本显式指定 tag；这里使用 `latest`，让通过 gate 的版本成为默认安装版本。若该版本已在 npm，跳过重复发布。
4. 之后用 `npm pack --pack-destination dist` 生成 tarball，并用 `docs/release-notes.md` 作为正文创建 GitHub Release。版本字符串含 `-` 时带 `--prerelease`；标题为 `dsh-better-task v<version>`，附件为 `dist/*.tgz`。

发布顺序是 npm 先于 GitHub Release：只有 npm 发布成功（或该版本已存在）之后才会创建 GitHub Release，因此 GitHub Release 是本次发布完成的标志；中途 npm 失败时下一次同一 tag 重跑仍会重新评估。工作流不使用 `NPM_TOKEN` secret，也不要求 `setup-node` 写入 `registry-url` 的占位 token。

## 发布后核对

```powershell
npm view dsh-better-task@0.1.0-beta.2 version dist.tarball
npm dist-tag ls dsh-better-task
```

- npm：<https://www.npmjs.com/package/dsh-better-task>
- GitHub Releases：<https://github.com/ST-Kdream/dsh-better-task/releases>
- Actions：<https://github.com/ST-Kdream/dsh-better-task/actions>
- 仓库 topics 保持包含 `dsh-plugin`。
- 在一个干净的 DSH 环境中安装刚发布的版本并做一次实际操作；发布后 24 小时内安装器可能跳过新版本，这时写明确版本号。

发布工作流不使用 `--tag beta` 等频道标签，而是对通过 gate 的版本显式使用 `--tag latest`，因此公开发布的版本（包括预发布版本）会成为 npm 的 `latest`。如需额外频道标签，可由维护者在 npm 侧单独用 `npm dist-tag add` 维护，不能影响 `latest` 和安装说明。

全新包首次登记时 npm 可能先创建 `0.0.0-stage` 临时占位并异步生效；这是 npm 的已知行为。不要因此重复 `npm publish`，轮询 registry，直到真实版本出现、`dist.tarball` 可下载再对外宣传。

## awesome-dsh-plugin

收录流程仍按 [awesome-dsh-plugin 的贡献指南](https://github.com/awesome-dsh-plugin/awesome-dsh-plugin/blob/main/contributing.md)：只提交 `data/plugins/ST-Kdream__dsh-better-task.yml`，不手工编辑生成的 README。发布新版本通常不需要改收录条目；描述变化时单独更新并确认 `check`、`Submission gate` 的当前结果。
