Code - OSS 1.151.0, the open-source build of VS Code, with one patch: [`view-widths/patch.diff`](https://github.com/modjolt/vscode-view-widths/blob/main/view-widths/patch.diff). It adds `workbench.sideBar.viewWidths` and `workbench.secondarySideBar.viewWidths`, a width for each side bar view with a default, and `workbench.sideBar.rememberWidthPerView`, which keeps the width each view was dragged to.

Built from VS Code's source at commit `b0a88f1ae0e77a6c2f8c67a67ff4f514ab307a97` (1.151.0) by [the workflow in this repository](https://github.com/modjolt/vscode-view-widths/blob/main/.github/workflows/release.yml). Before the release, the mod's own checks ran in Chrome against the same source, and each download was started on its own system. Check a file with `gh attestation verify <file> -R modjolt/vscode-view-widths`, or with `SHA256SUMS.txt`.

| File | For |
|---|---|
| `code-oss-view-widths-linux-x64.tar.gz` | Linux, x64. Run `VSCode-linux-x64/code-oss` |
| `code-oss-view-widths-macos-x64.zip` | macOS, Intel. On Apple silicon it runs through Rosetta 2 |
| `code-oss-view-widths-windows-x64.zip` | Windows, x64. Run `Code - OSS.exe` |

This is Code - OSS, not Microsoft's Visual Studio Code: it has no Microsoft branding, telemetry or extension marketplace. Extensions come from [Open VSX](https://open-vsx.org) if you set it up, or from `.vsix` files. Your VS Code settings and extensions are not touched; it keeps its own.

On macOS the app is not signed by a developer. After unzipping, run `xattr -dr com.apple.quarantine "Code - OSS.app"` once, or macOS will say it is damaged.

Not made or endorsed by Microsoft.
