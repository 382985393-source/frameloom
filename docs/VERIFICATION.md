# 帧织 FrameLoom 0.2.3

隔离浏览器通过 126 项检查，包括工作区 28 项、字幕 26 项、编辑器 32 项和自定义流程 40 项。最小视口 942×550。覆盖中英文、菜单键盘操作、字幕样式展开、草稿、工程保存与恢复、音频波形及 MP4 导出。两个 Windows 原生测试入口均核对许可显示、分段编辑和预览定位。未操作物理鼠标，未手动验证系统文件对话框。

The isolated browser passed 126 checks, including 28 workspace, 26 caption, 32 editor and 40 custom video checks. The smallest viewport was 942×550. Coverage included both languages, menu navigation, caption styles, drafts, projects, waveform visibility and MP4 export. Native tests checked license visibility, caption selection and seeking in both languages. OS file dialogs were not exercised manually.

# 帧织 FrameLoom 0.2.2

本次检查聚焦字幕输入框、常驻编辑按钮、局部修改、整段选择、播放定位、键盘操作和中英文布局。此前的导出与许可验收见下文。

This update focuses on visible caption fields, per-caption Edit buttons, caret placement, full-text selection, playback, keyboard navigation and both interface languages. Earlier export and attribution checks follow.

# 帧织 FrameLoom 0.2.1

仅调整分镜选择框宽度与版本标识。复核中英文高缩放截图、镜头编辑和样片导出。下列 0.2.0 记录适用于未修改的功能。

Only the clip selector width and version labels changed. Check both languages at high display scaling, shot controls and sample exports. The 0.2.0 results below cover unchanged features.

# 帧织 FrameLoom 0.2.0 · 本地预览验收 / Local preview verification

## 中文

- 自定义流程通过 38 项检查，单模板回归通过 30 项。覆盖中英文、4 档窗口、1 镜和 12 镜、混合文案和图片、自动匹配、自选时间、输入限制、草稿、撤销、工程重开及导出。重新打开后比较了同一时间点的缩小画面。隔离浏览器未观察到应用请求本机服务之外的资源。
- Windows 中英文测试入口验证直达自定义窗口、署名与许可、系统朗读、工程和成片保存。两份样片均为 17 秒、24 fps、408 帧，横版 1920×1080 和竖版 1080×1920，H.264 视频和 AAC 音轨。程序退出后完整解码，两种语言的四段均有声音。抽帧核对了第 087 套的 18.6–20.3 秒选段。
- 未逐一导出全部自选组合，未在 4 核 8 GB 设备实测。测试版用自动测试路径替代系统保存窗口。原 133 套模板数据未改动，原有横竖屏动态取帧记录见下。

## English

- 38 custom-video checks and 30 editor regression checks passed. Coverage included both languages, four window sizes, one and twelve shots, mixed visuals, keyword selection, trims, timing, validation, draft recovery, undo, projects and export. A downsampled frame matched after reopening. The isolated browser test observed no app requests outside the local server.
- The native test build checked direct launch, visible license credits, Windows speech, projects and MP4 output. Landscape 1920×1080 and portrait 1080×1920 examples had 408 frames at 24 fps over 17 seconds with H.264 and AAC. Both decoded after exit. All four shots contained audio. Spot checks confirmed the 18.6–20.3 second trim of template 087.
- The full combination space and 4-core 8 GB hardware were not tested. Native tests used fixed test destinations in place of the save dialog. The original 133 scene files are unchanged. Their earlier frame checks are recorded below.

# 帧织 FrameLoom 0.1.0 · 本地预览验收 / Local preview verification

## 中文

- 模板库含 133 个可运行场景。浏览器逐套检查 16:9 和 9:16 的输出尺寸及两个时间点的像素差异，266 组通过。检查覆盖动态取帧，未逐帧审片。
- 30 项编辑测试覆盖中文和英文、4 档窗口布局、查找收藏、撤销重做、图文音频、取消导出、恶意文件格式拒绝、完整工程保存与重开、草稿与许可。测试导出的 720p 竖屏样本为 30 fps、4 秒、120 帧。
- Windows x64 原生测试版使用和便携版共用的主程序，另加隔离测试入口及测试保存路径。中文模板 085 和英文模板 131 分别导出 1920×1080 和 1080×1920 的 MP4。H.264 视频各 24 秒、576 帧，系统朗读生成的 AAC 音轨各 24 秒，解码检查有声。应用退出后再次核对文件。
- 已修复高缩放预览区偏小、连续保存的第二个文件被运行时阻止，以及过早退出可能中断保存的问题。最终仅在受信任的应用页面放行连续下载，交付版保留用户保存确认。
- 仍需在更多 Windows 系统、不同显卡和 4 核 8 GB 机器上评估性能。没有逐一导出所有时长与编码组合。未使用鼠标验收系统原生文件选择窗口。

## English

- All 133 scenes rendered distinct frames at two timestamps in both 16:9 and 9:16. The 266 checks tested frame differences and dimensions, not every frame.
- Thirty editor checks covered both languages, four viewport sizes, project round trips, media imports, invalid data, editing, favorites and cancellation. The vertical 720p sample contained 120 frames at 30 fps.
- The native test build used isolated test file destinations. After exit, both 24-second H.264 files were readable with 576 frames and non-silent AAC narration. The Chinese example was landscape and the English example portrait, both 1080p.
- High-DPI layout, sequential file saving and closing during a pending download were addressed. The normal build uses native save dialogs. No manual pointer testing was performed on those dialogs.
- Performance on other Windows devices, including 4-core 8 GB machines, remains unverified. Only selected MP4 combinations were exported.

