# Spatial Goldberg 操作指南
[English](goldberg-guide-en.md) · 适用于课程场景 `final-goldberg`。中文说明保留面板上的英文按钮名。

## 第一次试跑

1. 在课程主页打开 **final-goldberg**。电脑和 VR 都选 **Workshop → Example**。出现替换提示时，在 3.5 秒内再按一次同一按钮会覆盖当前布局。
2. 按 **Run**。先看右上方的重锤，再看左侧的骨牌。两条支路各放出一颗球。

```text
Start ball → Wood → Seesaw → Domino → Gate ─┐
Mass → Gate ────────────────────────────────┴→ Bucket → Flag lift
```

3. 按 **Reset** 回到搭建状态。即使显示 `Stopped` 也要先复位。**Undo** 撤销自己的上一次编辑，**Clear** 清空搭建的零件，只保留初始球。

**想改第一颗球的位置？** 选 **Start ball**，再在轨道起点上方点一下或用右手捏合。放好后工具会自动切回 Wood。微调时用 **Select → 点中球 → Move**。额外的球由 **Gate** 自带。VR 放置初始球时，在轨道上方慢慢移动右手。出现绿色圆环时，球会对准轨道中心线，放置高度由手决定。

## 电脑面板

```text
Spatial Goldberg
├─ 顶栏
│  ├─ SOLO / 房间名与人数
│  ├─ Workshop
│  │  └─ Example / Join room / Leave room
│  └─ Present → Exit view
├─ 左侧
│  ├─ 3D view → 3D / Front / Top / Side → ＋ / − / Drawing plane
│  ├─ Start ball
│  └─ Clear
└─ 底栏
   ├─ Select → 点中零件 → 编辑栏
   ├─ Parts 或当前工具名 → 分类 → 道具
   ├─ Undo / Run
   └─ 运行中 → Trace / Reset
```

- **搭建**　左键点放单件，按住拖动画轨道或骨牌，松开完成。按 Esc 取消当前草稿或回到 Select。Ctrl/Cmd + Z 撤销。
- **移动视角**　W / S 前后移动，A / D 左右平移。右键拖动旋转视角，中键拖动平移，滚轮缩放。
- **对齐深度**　Front 和初始 3D 在 XY 平面画，滑块调 Z。Top 俯视调 Y，Side 侧视调 X。正面看似相接却撞不到时，切到 Top 检查前后错位。
- **演示**　Present 隐藏工具栏。空格键切换 Run / Reset，按 Esc 或 Exit view 退出演示。

## VR 空间面板

在左前方找面板。手靠近按钮捏合，或用手柄射线指向按钮按扳机。抓住顶部金色横条可移动面板。拖动时面板自动朝向头显，松手后位置和角度固定。

```text
Select       Parts       Run
Undo         Workshop    Start ball
Bring here   Clear       Hide

Select → 选中零件 → 编辑页 → Done
Parts  → < Prev / Next > → 选道具，或 Done 返回
Workshop
└─ Example       Join studio       Done
                 └─ 加入后变为 Go solo
Hide → Tools / Undo / Run
Run  → Trace / Bring here / Reset
```

- **右手搭建**　把右手移到零件应该出现的位置，捏合或按扳机。画线时保持按住，沿空间路径移动再松开。落点跟随右手，射线用于点面板。
- **左手移动与试跑**　左摇杆按视线方向水平移动。在面板外短捏左手或短按左扳机切换 Run / Reset。
- **找回面板或机器**　面板收起时按 Tools 展开。面板找不到时，在面板外长按左扳机或保持左手捏合约 0.55 秒。**Bring here** 把机器移到自己面前，其他人的视角保持不变。

## Parts 道具目录

电脑点击分类名，VR 用 **< Prev** 和 **Next >** 循环翻页。选中道具后直接在场景中放置。

```text
Parts
├─ 1/4 Guide    → Wood / Rubber / Spring pad / Funnel
├─ 2/4 Trigger  → Set launcher / Domino / Mass
├─ 3/4 Transfer → Seesaw / Gate / Pendulum
└─ 4/4 Finish   → Flag lift / Bucket / Stamp
```

### 1 · Guide 引导球路

- **Wood 木轨**　拖出一段缓降曲线，让球平稳滚下。木轨回弹小，适合作为第一段。路径过短或近乎竖直时，拉长水平距离再画。
- **Rubber 橡胶轨**　画法与 Wood 相同，回弹更强。让球从上方落到轨面，再在弹起后的落点接下一段。
- **Spring pad 弹板**　点放一块长 26 cm 的短弹板。调 tilt 改变坡度，再转动整块板对准目标。
- **Funnel 漏斗**　接住落入开口的下落小球，把它导向中心。调 width 扩大接球范围，出口下方接轨道。

### 2 · Trigger 启动连锁

- **Set launcher 初始球**　与 Start ball 是同一个工具。每次放置都会更新唯一的起点，运行时球从这里自由下落。
- **Domino 骨牌**　点一下放一块，拖一笔沿路径等距排一列。按绘制方向依次倒下，Reverse 可反向。不同笔画之间不会自动续传，连续的一列尽量一笔画完。
- **Mass 重锤**　从放置点竖直下落，穿过轨道，可撞击机关。第一次靠近自由小球时给它一次向上、沿场景 +X 方向的推力。在 VR 里，把重锤放在闸门的黄铜闩锁或跷跷板红端上方，看到绿色圆环再松手。

### 3 · Transfer 传递动作

- **Seesaw 跷跷板**　撞击默认朝向的左端，右端抬升推动下一件机关。用 pivot 移动支点，让输出端够到第一块骨牌。
- **Gate 闸门**　自带一颗等待释放的球和短出口轨。让骨牌末端撞到闩锁，球就会滚出。
- **Pendulum 摆锤**　击中摆球后，它沿固定弧线摆出一次。把下一个触发点放在摆球扫过的位置。

### 4 · Finish 收尾

- **Flag lift 升旗器**　小球落进接杯，杯子下降，旗子升起。倒下的骨牌也能直接触发升旗。
- **Bucket 翻斗**　第一颗球留在斗里，第二颗到达才翻转并倒出两颗球。适合等两条支路都完成后再继续。
- **Stamp 印章**　撞击触发区后，印章在卡片上压出红色对勾，适合做紧凑的终点。

## Select 编辑与参数

选 **Select**，再点中或抓住已有零件。电脑底部出现编辑栏，VR 面板切到零件页。

- **Move** 整体移动。电脑方向键沿当前平面每次微调 1 cm。**Bend** 用于多点路径，抓住要改变的位置拖动即可局部弯曲。
- **↶ / ↷** 或 **Turn - / Turn +** 每次绕竖直轴旋转 15°。**Reverse** 只给骨牌换向。**Copy / Delete** 复制或删除选中件，初始球没有这两个选项。
- 下面四种道具有额外参数。电脑按 **− / +**，VR 按 **Adjust - / Adjust +**。长度用米，倾角用弧度。

| 道具 | 参数含义 | 默认值 | 每次变化 | 范围 |
|---|---|---:|---:|---|
| Domino | spacing 骨牌中心间距 | 0.09 | 0.005 | 0.055 … 0.16 |
| Spring pad | tilt 弹板倾角 | 0.22 | 0.05 | −1.25 … 1.25 |
| Funnel | width 入口半径 | 0.16 | 0.02 | 0.08 … 0.28 |
| Seesaw | pivot 支点偏移 | 0 | 0.01 | −0.09 … 0.09 |

## Workshop 练习与协作

**练习重锤与双闸门**

1. 载入 **Workshop → Example**，按 Run。右侧重锤先打开右闸门，第一颗球会在翻斗里等待。左边的骨牌推开另一道闸门后，第二颗球到达，翻斗才会倾倒。
2. 按 Reset，用 Select 把重锤移到闸门外侧约 20 cm，再试跑。翻斗只收到一颗球，旗子会停在下方。复位后用 Undo 恢复重锤位置。
3. 如果第一块没倒，按 Reset 后把整列移近抬升端。如果中间断了，找骨牌下方的红色连接段，减小 spacing 或用 Bend 拉缓急弯。方向相反就按 Reverse。
4. 如果球错过目标，运行时打开 **Trace**，沿点状球路查看偏差。复位后调整轨道或接球位置，再试一次。

**电脑和 VR 一起搭建**

- 两端连接同一服务器和端口。VR 选 **Workshop → Join studio**，电脑选 **Workshop → Join room** 并输入 `studio`。
- 房间共享布局和试跑，各自控制视角与工具。可同时编辑不同零件。所有人松手后再 Run。只有房主能用预设或 Clear 替换共享布局。
- 电脑按 **Leave room**，VR 按 **Go solo**，回到本机作品。单人作品保存在当前浏览器。房间在最后一人离开 30 分钟后或服务器重启时清除。
