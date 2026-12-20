# Quillplane · 纸羽

**把中英文笔记、公式和练习题排成手写页面。** 在浏览器里调整笔画、纸张与行距，导出 PNG、PDF 或一组练习与答案。所有编辑和导出都在本机完成。

Quillplane is a browser-based handwriting editor for Chinese and English notes, equations and practice sheets. Open `docs/index.html` locally to try it offline. No account or installation is required.

**[在线试用 · Live demo](https://stevenzeng2403-crypto.github.io/Quillplane/)**　·　**[Windows 免安装版](https://github.com/stevenzeng2403-crypto/Quillplane/releases/download/v2.3.0/Quillplane-Han23-Windows.zip)**　·　[离线网页版](https://github.com/stevenzeng2403-crypto/Quillplane/releases/download/v2.3.0/Quillplane-Han23.html)　·　[版本说明](https://github.com/stevenzeng2403-crypto/Quillplane/releases/tag/v2.3.0)

## 2.3 · 纸面编辑与拍摄效果

![六种导出效果](docs/scenes.jpg)

**直接改纸面**　单击正文、标题、图形、页眉或页脚就能编辑。改动会实时预览，按 Enter 应用，Esc 取消。点正文下方的空白处可以在段落末尾新增一行。长段落自动换行时，会打开对应的整段原文。练习版隐藏的答案不能直接编辑，切回完整笔记即可修改。

**改公式**　点击独立公式或段落中的行内公式，可以在下方的小框里改数字和变量。工具栏可插入分数、根式、上下标、求和、积分和矩阵。公式框里按 Tab 可跳到下一个花括号里的字段。支持常用 LaTeX 子集，不包含完整 TeX 环境或自动计算。更改题目中的数值后，请自行核对结果。

**导入你自己的纸张**　在「纸张」选择、拖入或粘贴 JPG、PNG、WebP 图片。建议用正面拍摄、光线均匀的纸张照片。可旋转、裁切、调整位置或叠加格线。底图会在本机转为 JPEG，最长边至多 2520 像素。项目会包含压缩底图，分享前请留意隐私。所有页面共用同一张底图。

**调整光影**　在「光影」选择窗边晨光、暖灯夜读、百叶午后、冷调书桌、阴天柔光，或者保留干净的原稿。可调整桌面、色温、颗粒、暗角、旋转、透视及留边。导出 PNG 和 PDF 都会保留效果。

**桌面操作**　顶部两个面板按钮可隐藏左右栏，Ctrl 或 ⌘ 加滚轮可缩放纸张。按 Page Up 或 Page Down 翻页。文稿修改支持撤销和重做。排版页可调字距、正文起点、公式大小、字形旋转幅度等。新选项会保存到项目中。旧版请保留原项目副本。

[下载上一个版本 2.2.0](https://github.com/stevenzeng2403-crypto/Quillplane/releases/tag/v2.2.0)

![同一段文字的四种笔迹效果](docs/handwriting.png)

*最后一组使用六个模拟样字校准，展示风格变化。*

## 快速开始

[下载源码](https://github.com/stevenzeng2403-crypto/Quillplane/archive/refs/heads/main.zip) 后，解压并用浏览器打开 `docs/index.html` 即可试用。

- Windows 免安装包解压后运行 Quillplane.exe。启动器使用本机浏览器，优先寻找 Edge 或 Chrome，并把内嵌网页写到系统临时目录。程序未做代码签名。
- 单文件版先下载到本地，再用新版 Edge 或 Chrome 打开。聊天软件的文件预览可能禁止脚本运行。
- 项目不会自动保存。用 Ctrl / ⌘ + S 保存 .quill.json 项目。直接分享程序包不会带上你写的字。

## 试试个人笔迹

1. 在「纸笔设置 → 校准个人笔迹」用鼠标、手写笔或触屏写右上角的小字。从「木」开始，建议按正常笔顺写满方格的大部分，每写完一个字点「记下这个字」。六个样字都写好后，绿色圆点会标出全部六格。
2. 对比右侧的「清风徐来山水之间」。这八个字都没有参加校准。调节风格强度，点击「应用到文稿」。可在纸笔设置暂时关闭个人笔迹。切换到系统字体或选择外部字体会暂停中文笔画效果。再次应用风格会切换到内置笔迹。
3. 要在其他文稿中复用，可在校准窗口点「导出风格」，然后在另一份文稿中点「导入风格」选择 .hand.json，再点「应用到文稿」。新一轮校准重新估算参数，若需保留上一次风格，请先导出。
4. 想保留某一个字的具体写法，请用「录入我的笔迹」。录入的单字优先显示。单字样本随项目保存，分享项目时请留意其中的原始笔迹和文稿内容。

校准仅估算字形宽度、竖画倾斜、横画上扬角、笔压和几类笔画的弯曲程度。内置笔画仍决定字的基本形状。算法不核对所写字符，不训练神经网络。使用鼠标时通常只有固定压力。校准窗口关闭时清除本轮采样点，独立风格文件只存特征和强度。

## 运笔控制

- 书写速度改变转角、倾斜、提笔和回放速度，工整硬笔的变化更轻。
- 部件变化按笔画位置估算左右或上下分组。分隔不清的字可能不拆分。「笔迹变化」设为零时，随机部件变化也会停止。
- 跨字牵丝只适用于自然连写。只连接同一行内距离和方向合适的相邻汉字，调到零可关闭。为便于阅读，可先试速度 55 和牵丝 30。
- 支持读取旧版 v2 项目。新版运笔算法会改变部分字形。如需完全保留旧版外观，请保留原程序或导出旧版 PDF。内置字库以外的汉字回退到可用字体。

## 开发与测试

在源码目录用 Python 3.10 或更高版本运行下列命令。生成网页只需要标准库。

~~~sh
python build.py --test
~~~

生成的 Quillplane.html 为单文件程序。用浏览器打开 test.html 可运行本地测试，包含 6 个模拟校准样字、未录入字对比、旧项目兼容、风格参数导入导出、标点断笔和导出文件头验证。测试页面顶部可以保存对照图。打开 test-studio.html 可检查 2.3 的照片、字体、纸面编辑和光影功能。单独构建应用可省略 --test。

运行 `python build.py --pages` 可以同时刷新 `docs/index.html`。更新线上示例时，将这个文件和源码一起提交。

在 Windows PowerShell 中运行 .\build.ps1 将 Quillplane.html 内嵌进 Quillplane.exe。构建启动器需要 .NET Framework 4.x C# 编译器。运行 Quillplane.exe --verify 可检查释放的页面和浏览器检测。返回 0 表示成功，2 表示没有找到标准位置的 Edge 或 Chrome。

| 模块 | 内容 |
| --- | --- |
| index.template.html、strings.js | 应用外壳与界面文案 |
| profile.js、han.js | 特征统计、笔画分组、牵丝、压感绘制 |
| studio.html、studio.css、studio.js、replay.js | 个人笔迹校准与笔顺回放 |
| engine.js、layout.js | 字形、公式、图形、分页 |
| desktop.js、workspace.css、workspace.html | 桌面布局与控制面板 |
| direct.js、camera.js | 纸面编辑、底图和镜头光影 |
| project.js、export.js | 项目格式与文件导出 |

## 反馈与贡献

欢迎通过 Issues 反馈缺字、笔顺、排版和导出问题。请附上浏览器版本、操作步骤和简短的示例文本。请用虚构内容复现问题，避免上传私人笔迹和文稿。提交修改前请在浏览器中运行 `test.html`。

## 数据和许可

应用代码按 MIT 许可发布，见 LICENSE。字体和字形数据有各自的许可。

- 汉字数据源为 [Make Me a Hanzi](https://github.com/skishore/makemeahanzi) 的 graphics.txt。2026-12-20 提取并简化了中线点列，将坐标量化为 8 位并转换成 han.b64，共 9,574 个字及部件。修改后的数据沿用 Arphic Public License，见 ARPHICPL.TXT。Copyright (C) 1999 Arphic Technology Co., Ltd. 无担保。若需重新生成，可运行 python pack.py graphics.txt。上游版本可能变动。
- 英文笔迹 Quillplane Pen 使用修改后的 [Caveat](https://github.com/googlefonts/caveat) 字形子集，见 OFL.txt。

- 新增 [Indie Flower](https://github.com/google/fonts/tree/main/ofl/indieflower)、[Patrick Hand](https://github.com/google/fonts/tree/main/ofl/patrickhand)、[Kalam](https://github.com/google/fonts/tree/main/ofl/kalam) 三款英文字体。原始字体及各自的 SIL Open Font License 保存在 fonts 目录。新增圆头、清瘦、疾书三种中文运笔风格，沿用原有汉字笔画数据。
