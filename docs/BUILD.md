# 构建与测试 / Build and test

## 中文

在 Windows x64 上使用 Python 3.10+ 和 .NET Framework 4.8 自带的 C# 编译器。以普通用户身份在工程根目录执行以下命令生成便携目录。首次构建只下载固定版本的 WebView2 SDK 并验证 SHA-512。已缓存时可以断网构建，软件运行时无需 Python、Node.js 或此 SDK 的开发工具。

    python -B -X utf8 tools/build.py

结果路径记录在 .work/release-path.txt。编译使用 desktop/mark.ico。可选的浏览器测试需要 Node.js、playwright-core 和 Microsoft Edge。在工程目录内准备测试依赖后运行。

    node tests/templates.cjs
    node tests/editor.cjs
    node tests/custom.cjs
    node tests/captions.cjs
    node tests/workspace.cjs

第一项检查 133 个模板的两种比例和动态帧。第二项检查编辑、草稿、文件、媒体及导出。第三项检查文案拆镜、图片、自选片段、时长与自定义工程重开。最后两项检查分段输入、文件菜单、键盘与小窗口布局。原生测试版可用 --captions 单测字幕区域。若需生成原生测试版，执行以下命令，依次启动 .work/test-path.txt 指向的目录内的两个入口。测试版运行在独立数据目录中，用测试路径代替系统保存对话框，依赖已安装的中英文桌面语音，不得用于交付。

    python -B -X utf8 tools/build.py --test

首次测试时可传入 --custom --create 验证自定义入口和中英文配音。不同测试批次使用独立测试目录。常规构建后执行 python -B -X utf8 tools/package.py 生成本地便携包和源码包。同版本压缩包已存在时脚本停止。保留 LICENSE、NOTICE.md 和 licenses 文件夹。发布包应从干净目录构建，并排除 .work、个人草稿、音视频工程、私有测试数据及版本控制目录。

## English

Build on Windows x64 with Python 3.10+ and the .NET Framework 4.8 C# compiler. Run python -B -X utf8 tools/build.py from the project root as a standard user. The build obtains and verifies the pinned WebView2 SDK if it is absent. Cached builds can run offline. The resulting folder is listed in .work/release-path.txt. No Python or Node.js is required at runtime.

Optional tests require Node.js, playwright-core and Microsoft Edge. Run node tests/templates.cjs for both aspect ratios and frame changes. Run node tests/editor.cjs for editing, media, projects and export. Run node tests/custom.cjs for script splitting, timing, photo import, custom trims and project restoration. The optional command python -B -X utf8 tools/build.py --test produces isolated native smoke-test executables with automatic test destinations. Run the two entries sequentially in the folder named in .work/test-path.txt with desktop voices installed. Use node tests/captions.cjs and node tests/workspace.cjs to verify caption editing, File, keyboard interaction and narrow windows. Use --captions for a native caption check or --custom --create for the custom video test, with a fresh test build for each batch. Never ship the test build. After a normal build, run python -B -X utf8 tools/package.py for local portable and source archives. Existing archives are never overwritten. Retain LICENSE, NOTICE.md and the licenses folder. Keep local data, .work, test outputs, private project files and version history out of packages.

