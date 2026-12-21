# 声乐练习室

手机浏览器中的音阶跟唱、录音对照、粤语单字听辨和七天练习记录。使用 HTTPS 打开后可申请麦克风权限。也可导入录音。

**[打开手机练习室](https://sageone-ls.github.io/vocal-practice/)** · [练「呼」时的舌位与头位](https://sageone-ls.github.io/vocal-practice/#body)

## 钢琴找音与跟唱

打开[跟练回听](https://sageone-ls.github.io/vocal-practice/#listen)，默认从 E3 开始。导入过课堂时点「回到音阶」，用下拉列表可以切回原课堂。简谱固定 A2 为 1，按 A4 = 440 Hz 合成，点数字可单听琴键。可手动切换起音，或按半音连续升调到 G3 起、D4 最高。单组重播与连续升调互斥。

- 课堂四组从 E3、F3、F♯3、G3 起音，重复次数简化为各一次。
- [完整十一组简谱](A2-D4.png) 将相同音型向下移到 A2，前七组为推算。每组九个音，原速每音 0.7 秒，组间留两秒。

## 自主练习

[进入网页](https://sageone-ls.github.io/vocal-practice/#breath) · [学习路线与录音复盘模板](学习路线.md) · [oeng 真人听辨](https://sageone-ls.github.io/vocal-practice/#oeng) · [发声原理和院校资料](https://sageone-ls.github.io/vocal-practice/#body) · [学习档案](https://sageone-ls.github.io/vocal-practice/#journal)

气息练习和强气息各有独立的 15 分钟累计计时器。一次只运行一段，隐藏页面会自动暂停。轻吹由本人标记是否平稳。个人安排与院校评分表分别标注。

按本机日期记录练习、自评、老师复核和隔日复现情况。档案支持导出 Markdown，可放在 Obsidian。听辨题测量辨认单音的能力，不能给自己的发音打分。

## 课堂文件

点「导入课堂」选旧版声乐练习室导出的 HTML 或多份普通音频。应用只提取旧版文件的时间表、音频和两段参考音，不执行其中的脚本。课堂副本保存在本站的 IndexedDB。导入过旧版课堂时，新版会保留它。新增课堂可在下拉列表中切换，清除只影响选中的一堂。单次最多选择 12 个文件，总大小不超过 75 MB。个人录音需要手动下载。手机换浏览器、清除站点数据后需重新导入。请保留原文件。

## 数据与隐私

网页没有上传接口。服务器会收到页面和所选读音包的请求。课堂素材、用户输入和笔记留在本地。音高走势仅供听辨，不用于诊断发声机能。日常只维护 GitHub Pages 网页版。完成代码修改后提交、推送，并核对线上版本。

## 公开素材

- [香港语言学学会《电脑用汉字粤语拼音表》](https://github.com/lshk-org/jyutping-table) 提取汉字和读音并去重。
- [粵音資料集叢 · kt](https://github.com/jyutnet/jyutnet-cantonese-syllables/tree/63cfcef984350adf691b4bef0a0c067f755d3993/sound/kt) 的 5,358 个单音保持原音，转为 Base64 并分组。
- 两项资料均依 [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/) 使用。
