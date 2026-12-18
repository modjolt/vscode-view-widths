# VS Code, with a side bar width for each view

<!-- modjolt:generated start -->
<img src="images/modjolt-mark.png" alt="ModJolt" width="160">

**Official [ModJolt](https://github.com/modjolt/modjolt) mod.** ModJolt: you describe the feature you want in an app, Claude Code builds it, and ModJolt keeps it working when the app updates. Not endorsed by Microsoft or the VS Code project.

![VS Code with workbench.sideBar.viewWidths set to a default of 340 and 520 for Source Control: the Explorer opens at 340 px, Source Control at 520 px and Search back at 340 px](images/view-widths.png)

Give every side bar view its own width in [VS Code](https://github.com/microsoft/vscode) **1.151.0**: Source Control wide, the Explorer narrow, set in `settings.json` or remembered from where you dragged it. The secondary side bar, where the chat opens, gets its own width too.

[422 people asked for this](https://github.com/microsoft/vscode/issues/158603), and the request has been open since August 2022 (counted on 2026-12-18).

**Get it.** Code - OSS 1.151.0 with this mod, next to your VS Code (your settings and extensions are not touched). On Linux x64:

```bash
curl -fsSL https://github.com/modjolt/vscode-view-widths/releases/download/v1/code-oss-view-widths-linux-x64.tar.gz | tar xz && ./VSCode-linux-x64/code-oss
```

Then set `workbench.sideBar.viewWidths` or `workbench.sideBar.rememberWidthPerView` in its settings. [All downloads](https://github.com/modjolt/vscode-view-widths/releases/latest): Linux x64, macOS (Intel; on Apple silicon it runs through Rosetta 2) and Windows x64. It is Code - OSS, not Microsoft's build: no Microsoft branding, telemetry or extension marketplace.

**Asked for in** [vscode #158603](https://github.com/microsoft/vscode/issues/158603).

## Install

**Runs on macOS.** Its checks need a browser, so they do not run on a Mac: ModJolt adds the mod and marks it NOT CHECKED ON THIS MAC. Not tried on Linux yet.

**1.** Once, in Claude Code:

```text
/plugin install modjolt --marketplace modjolt/modjolt
```

**2.** Paste:

```text
Give me microsoft/vscode with this exact mod: https://github.com/modjolt/vscode-view-widths/tree/03465864f60aa1715c68ef1d4c7680e7091402dd/view-widths and nothing else. Use ModJolt from its Claude Code plugin; if ModJolt is not installed, stop and ask me to run /plugin install modjolt --marketplace modjolt/modjolt first. Use a fresh copy of the VS Code version the mod names. VS Code needs Node.js 24.22.3 and pnpm (corepack enable) on PATH before the install. After the install and before the import, run pnpm run build-fast once in that copy: it builds plain VS Code with VS Code's own command, outside ModJolt's isolation, and without it the import fails, because a first build writes files the isolation refuses. Then set the build command with modjolt config build 'mkdir -p .build/bin && corepack enable --install-directory .build/bin pnpm && PATH="$PWD/.build/bin:$PATH" node build/next/build-fast.ts'. Ask me to approve in a terminal where node -v prints v24.22.3. If the approval says the build folder could not be brought up to date, run pnpm run build-fast once more, with that Node.js, before the import. Show me what the mod changes and stop for my own approval before any third-party code runs. Then open the working app.
```

Nothing from the mod runs until you approve it in your own terminal. The link is pinned to commit `03465864f60aa1715c68ef1d4c7680e7091402dd`.

## What it does and does not do

Three settings, in `settings.json`:

```json
{
  "workbench.sideBar.viewWidths": {
    "default": 340,
    "workbench.view.scm": 520,
    "workbench.view.search": 420
  },
  "workbench.secondarySideBar.viewWidths": { "default": 560 },
  "workbench.sideBar.rememberWidthPerView": true
}
```

**A width per view.** `workbench.sideBar.viewWidths` takes the id of a view and a width in pixels. The side bar takes that width when you open the view, for example Source Control at 520 and the Explorer at 340. `default` is for every view without its own entry, and it is also the width when the window starts. Change the setting and the open view follows at once.

**The secondary side bar too.** `workbench.secondarySideBar.viewWidths` works the same for the bar on the other side, where the chat opens. `{ "default": 560 }` gives it room from the first start.

**Or let it remember.** With `workbench.sideBar.rememberWidthPerView`, each view keeps the width you last dragged it to, in both side bars.

**View ids.** `workbench.view.explorer`, `workbench.view.search`, `workbench.view.scm`, `workbench.view.debug`, `workbench.view.extensions`. Views of extensions are `workbench.view.extension.` and the extension's container id, for example `workbench.view.extension.test` for Testing.

**Without the settings nothing changes**: the side bar keeps one width for every view, as before.

**Limits.** The width applies when a view opens, so dragging still works as always for the view that is open. VS Code's own minimum sizes still apply, so in a narrow window a bar can come out narrower than its setting. The panel at the bottom is not covered. It is a change to the source, so it works in a VS Code you build yourself (Code - OSS), not in the one downloaded from Microsoft. Code - OSS does not come set up for Microsoft's extension marketplace.

**Without ModJolt.** It is an ordinary patch. With Node.js 24.22.3 and pnpm:

```bash
git clone --depth 1 -b 1.151.0 https://github.com/microsoft/vscode.git vscode-view-widths-app
cd vscode-view-widths-app
curl -fsSL https://raw.githubusercontent.com/modjolt/vscode-view-widths/main/view-widths/patch.diff | git apply
pnpm install --frozen-lockfile
pnpm run build-fast
./scripts/code.sh
```

It goes together with [vscode-ui-font](https://github.com/modjolt/vscode-ui-font) and [vscode-mouse-shortcuts](https://github.com/modjolt/vscode-mouse-shortcuts).

**Until now** the thread's best workarounds were keyboard shortcuts that grow or shrink the side bar step by step ([dannypernik's](https://github.com/microsoft/vscode/issues/158603#issuecomment-2499641770)) or a multi-command sequence that resets it ([Logonz's](https://github.com/microsoft/vscode/issues/158603#issuecomment-3375753220)). This patch makes the width a setting.

**Tests.** The checks open the built workbench in Chrome, click the views in the activity bar, drag the side bar's edge with real mouse events and measure the bars. Without the patch, three of them fail and the fourth, that one width stays for every view, passes; with it all four pass. VS Code's own type check passes.

**Create.** Ask Claude to extend this mod and keep these checks. That stays on your machine until you share it.

**Share.** A mod you publish is a community mod under your name. It is not an official ModJolt mod.

## Checks and the tested code

| | Application runtime | Check record |
|---|---|---|
| macOS | Native. Installed, built and the feature tried on a Mac, 2026-12-18, with ModJolt 0.4.0-rc.6. | Its checks need a browser and do not run on a Mac when you add the mod. They passed on the maintainers' Mac when the mod was saved, 2026-12-18. Code: VS Code 1.151.0, mod tree `03465864f60aa1715c68ef1d4c7680e7091402dd`. Evidence: `view-widths/images/view-widths.png` in that tree. Checks: `widths`, `remember`, `secondary` and `stock-unchanged`. |
| Linux | The app can run on Linux. | Not recorded. |

Checked with Node.js 24. Node.js 24.22.3 and pnpm. VS Code is large: about 5 GB on disk, and about 5 minutes to install and build on the Mac it was tested on. The download at the top needs neither Node.js nor ModJolt.

## Licence

Independent mod, not endorsed by Microsoft or the VS Code project; the code change follows VS Code's MIT licence ([UPSTREAM-LICENSE](view-widths/UPSTREAM-LICENSE)); this repository's own files (checks, docs) are MIT ([LICENSE](LICENSE)).

Made with [ModJolt](https://github.com/modjolt/modjolt). Make the feature. Keep the change. Share the feature, not the fork.
<!-- modjolt:generated end -->
