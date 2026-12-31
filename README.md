# FrameLoom · Turn a script into an animated MP4 offline on Windows

[简体中文](README.zh-CN.md) · [Windows portable build and source](https://github.com/382985393-source/frameloom/releases/tag/v0.2.3) · [Release notes](CHANGELOG.md)

**Prerelease** · Download FrameLoom-0.2.3-win-x64.zip, verify its SHA-256 against SHA256SUMS.txt, extract it and run FrameLoom.exe.

## How do I turn a script into a vertical MP4 with captions?

In FrameLoom, press Ctrl+N and paste one shot per line, from 1 to 12 shots. Choose a 9:16 canvas, adjust animation, captions and system narration for each shot, preview the result and export the MP4. Use 16:9 for landscape video.

### Where do the visuals come from?

FrameLoom v0.2.3 matches keywords to existing animation clips and animated text. Pick replacements from 133 templates or add your own images. Editing and export run locally without an online model account or API key.

### Which Windows systems can run FrameLoom?

FrameLoom runs on Windows 10 or 11 x64 with the WebView2 Runtime and .NET Framework 4.8 installed. Extract the complete portable Windows ZIP and open FrameLoom.exe for the English interface.

### Why does the narration still read the old captions?

After editing captions or shot duration in FrameLoom, regenerate the narration in Audio and preview the timing again. Importing a local audio file replaces the existing narration track.

### How do I save an editable project and export a 1080p MP4?

Press Ctrl+S in FrameLoom to save a .frameloom project with its images and audio. Press Ctrl+E and choose 1080p at 24 or 30 fps for the MP4. Reopen the project with Ctrl+O for later edits. Check the embedded media before sharing the project.

## Start

1. Extract the entire portable package to a writable folder. Keep the executables, DLLs, ui and licenses folders together.
2. Run FrameLoom.exe for English or 帧织.exe for Chinese. The language switch is in the upper right.
3. Requires Microsoft Edge WebView2 Runtime and .NET Framework 4.8 on Windows 10/11 x64. If either component is missing, obtain its offline installer from Microsoft. The editor runs locally.
4. FrameLoom-Data is created beside the program folder. It contains drafts, favorites, temporary files and local runtime data. Keep it private.

## Workspace

- Use File to open or save a project and view licenses. Single templates also offer Restore captions and Reset template.
- Custom video or Ctrl+N starts a blank script. To continue your current custom project, select Edit shots in Captions.
- Choose 16:9 or 9:16 next to playback. The timeline adds a waveform when audio is present. Export video saves the MP4.

## Create a custom video

1. Click Custom video above Templates or press Ctrl+N. Launch with --create to open the form directly. Try the example or paste a paragraph to split by sentence. Use one shot per line for manual breaks. Limit each shot to 150 characters.
2. Pick the aspect ratio, visuals and a desktop voice. Local keyword rules choose existing clips or motion graphics, with Signal rings as the fallback. Change any shot to Alpine dawn, Planetary orbit, Signal rings, one of the 133 templates or an image. The editor cannot synthesize arbitrary characters or actions from a prompt.
3. Import images fills shots in selection order, starting at shot one. Photo changes just that shot. You can also make a video from photos alone. Use up to 12 JPG, PNG or WebP files up to 10 MB each. Photos are converted locally to WebP up to 1920 pixels on the long edge and embedded in the project. They use a centered crop and a slow push or pull.
4. Set each shot in whole seconds for a total of 3–120 seconds. In the clip menu, Trim selects at least 0.1 seconds from the original animation. For example, try 18.6–20.3 seconds from template 087 for the prism. The shot duration sets playback time separately.
5. Select Generate preview. If a voice is selected the narration follows shot timing. With No narration, use the Audio tab to import your own soundtrack later. Edit shots reopens the storyboard. Regenerate narration when changing text or timing. Editing total duration in the timeline rescales shots to whole seconds.
6. The editor keeps one custom draft separately from the original templates. Last video restores it. Press Ctrl+S to save separate projects. Version 0.2.0 reads 0.1.0 template projects. Opening custom videos requires a compatible version starting with 0.2.0.

## Edit captions

Expand Caption style for font, size, color, position and backdrop. In Captions, click text to place the cursor. Select the pencil marked Edit to select the whole caption. Enter moves to the next caption. The play button starts at that segment. Regenerate existing narration in Audio after changing the text.

## Edit a single template

1. Filter by category, name or number. Use the heart on a thumbnail to favorite it. Switching templates keeps one local draft per template.
2. Press Space to play or pause. Drag the timeline to scrub. Choose a landscape or vertical layout and change duration from 3 to 120 seconds to retime the animation.
3. Captions use five equal segments, each up to 150 characters. Edit individually or paste one line per segment. Adjust font, color, position and backdrop.
4. In Visuals, import a single JPG, PNG or WebP up to 10 MB. Drag the overlay to move it. Adjust size and opacity. Pause to replace visible canvas labels. Matching labels change together. Images, textures and text embedded in drawing paths may be fixed. Camera and scene motion follow the chosen template.
5. Under Audio, choose an installed Windows desktop voice to read the captions, or import one WAV, MP3 or M4A file up to 30 MB. Audio is trimmed to video length. Short clips can loop. Regenerate narration after changing captions or duration. Each new track replaces the previous one. If no voice is installed, use a local audio file.
6. Ctrl+S saves a .frameloom project including imported media. Use Ctrl+O to open a project. Save separate files for different versions. Check embedded media before sharing.
7. Export video offers 480p, 720p or 1080p at 24 or 30 fps. Choose a file location after encoding finishes. Long clips and high-resolution images require more memory. Try 720p for a first export. Some scenes require WebGL support from the graphics driver.

Use the arrow keys for 1/24 second steps or Shift plus an arrow for one second. F enlarges the preview. Esc exits. Ctrl+K searches, Ctrl+Z undoes, Ctrl+Y redoes, Ctrl+E exports.

## Licenses and assets

The original editor code is source available under [Community License 1.0](LICENSE). See [copyright and notices](NOTICE.md). Personal use, internal business use and free sharing are free under the terms. Paid resale, rebranded sales, paid bundles and paid SaaS require a separate written license. © 2026 FrameLoom contributors. These terms apply only to original material the contributors may license. FrameLoom is an independent, unofficial application.

The app retains the license notices for explainer-video, Three.js, mp4-muxer and the WebView2 SDK. See licenses and the in-app Licenses panel. Keep map and photo credits with exports of template 41. Third-party content is subject to its own rights. Prerecorded site narration, account and billing features are excluded. This preview is unsigned. For template 41, keep the visible credits and include the [sources, changes and license links](licenses/CREDITS.md) with published videos.

See docs/BUILD.md for build instructions. 中文说明见 README.zh-CN.md。

