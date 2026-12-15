# DropHop

**Drop a file in a box, it lands in the right drawer.** DropHop is a small tray app for Windows (and macOS) that automatically renames and files your downloads, so the Downloads folder never turns into a junk drawer again.

![DropHop main screen](docs/thiet-ke/man-hinh.png)

> The interface is in Vietnamese. English UI is on the roadmap; contributions welcome.

## How it works

- A **box** (*hộp*) is a folder inside `Downloads\Kho`, usually one per project.
- Save a download into a box and DropHop renames it by a **recipe** and moves it into the right **drawer** (*ngăn*) by file type:
  `Kho\<Box>\<Drawer>\yyyy-MM\`
- 8 drawers: Video, Images, Subtitles, Documents, Audio, Archives, Installers, Other.
- Default recipe `{date}_{source}_{name}`, for example
  `2026-12-05_youtube_meo-con-dao-pho-buoi-toi.mp4`.
  The source (YouTube, Google Drive, Canva, Kling…) is read from the file's download origin (`Zone.Identifier` on Windows, `kMDItemWhereFroms` on macOS). Each box can have its own recipe.
- **Never deletes a file.** It only renames and moves. Files with identical content go to `Kho\_Trung` (*trùng* = duplicate). Every action is logged.
- Live preview ("Thử món"): see exactly what a sample file would be renamed to before saving a recipe.
- Light, dark, or follow-system theme. Runs quietly in the tray (~46 MB RAM, ~0.1% CPU when idle) and can start with Windows.

## Install

Download the latest installer from the [Releases](../../releases) page (or from the **Actions → Artifacts** of the latest build).

1. Run `DropHop Setup x.y.z.exe`. The installer is not code-signed yet, so Windows SmartScreen may warn: choose *More info → Run anyway*.
2. Open DropHop and create a box.
3. Windows 11 hides new tray icons behind the **^** button: drag DropHop onto the taskbar once.
4. Turn on *Start with Windows* in ⚙ settings if you like.

App data lives in `%APPDATA%\DropHop\` (settings, recipes, log, duplicate index).

## Development

Electron + plain TypeScript (no UI framework), bundled with esbuild, packaged with electron-builder. Core logic is tested with Vitest.

```powershell
npm install
npm test                    # core tests
npm start                   # build and run the app
node scripts/kiem-cdp.mjs   # end-to-end check: drives the real app on an empty profile
npm run dist                # typecheck + test + icons + build + Windows NSIS installer in release\
npm run dist:mac            # macOS .dmg (universal)
```

| Folder | Contents |
|---|---|
| `src/core/` | Pure Node core: naming (`ten.ts`, `datten.ts`), recipes (`quytac.ts`), the watcher (`kho.ts`), log (`nhatky.ts`), macOS download source (`macnguon.ts`) |
| `src/main/` | Electron main process: tray, window, IPC, auto-start |
| `src/renderer/` | Plain HTML/TS interface ("bento box" concept), light/dark |
| `scripts/` | build, icon generation, end-to-end check |
| `docs/thiet-ke/` | Design mockups |
| `.github/workflows/` | Windows and macOS installer builds |

Note: keep `appId` (`com.korn19520.drophop`) and `productName` (`DropHop`) unchanged: changing `productName` moves the app's data folder.

## Roadmap

- English interface
- One level of sub-boxes
- Optional AI naming based on file content

## License

[MIT](LICENSE)
