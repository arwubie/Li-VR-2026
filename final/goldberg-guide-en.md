# Spatial Goldberg field guide
[中文版](goldberg-guide-zh.md) · For the `final-goldberg` course scene.

## First run

1. Open **final-goldberg** from the course menu. Choose **Workshop → Example** on either device. If prompted, pressing the same button again within 3.5 seconds replaces the current layout.
2. Press **Run**. Watch the upper-right weight, then the dominoes on the left. Each branch releases one ball.

```text
Start ball → Wood → Seesaw → Domino → Gate ─┐
Mass → Gate ────────────────────────────────┴→ Bucket → Flag lift
```

3. Press **Reset** to return to building, even after `Stopped` appears. **Undo** reverses your last edit. **Clear** removes the build and leaves a single start ball.

**Moving the first marble?** Choose **Start ball**, then click or pinch with your right hand just above the track entrance. The tool switches back to Wood. For finer changes, use **Select → pick the ball → Move**. Each **Gate** supplies another marble. In VR, move slowly above the track until a green ring appears. The start ball snaps over the centerline at your hand height.

## Desktop panel

```text
Spatial Goldberg
├─ Header
│  ├─ SOLO / room name and player count
│  ├─ Workshop
│  │  └─ Example / Join room / Leave room
│  └─ Present → Exit view
├─ Left edge
│  ├─ 3D view → 3D / Front / Top / Side → ＋ / − / Drawing plane
│  ├─ Start ball
│  └─ Clear
└─ Footer
   ├─ Select → pick a part → edit controls
   ├─ Parts or current tool name → category → part
   ├─ Undo / Run
   └─ Playback → Trace / Reset
```

- **Build** — Click to place a part. Drag to draw a track or domino row and release to finish. Esc cancels a draft or returns to Select. Ctrl/Cmd + Z undoes an edit.
- **Navigate** — W / S move forward and back. A / D strafe left and right. Right-drag to orbit, middle-drag to pan and scroll to zoom.
- **Align depth** — Front and the initial 3D view draw in XY with a Z slider. Top adjusts Y and Side adjusts X. If parts appear to touch from the front but miss each other, check their depth in Top.
- **Present** hides the toolbar. Space toggles Run / Reset. Esc or Exit view restores the editor.

## VR panel

Look to your front left. Pinch near a button or aim the controller ray and press the trigger. Grab the gold top bar to move the panel. While dragging, the panel turns to face your headset. Release to lock its position and angle.

```text
Select       Parts       Run
Undo         Workshop    Start ball
Bring here   Clear       Hide

Select → pick a part → edit page → Done
Parts  → < Prev / Next > → choose a part or return with Done
Workshop
└─ Example       Join studio       Done
                 └─ changes to Go solo after joining
Hide → Tools / Undo / Run
Run  → Trace / Bring here / Reset
```

- **Build with your right hand** — Move to the intended position and pinch or squeeze the trigger. Hold, trace a path through space and release to draw. Placement follows the hand position. Use the ray for panel buttons.
- **Move and test with your left hand** — The left stick moves horizontally relative to your view. Away from the panel, a short left pinch or trigger press toggles Run / Reset.
- **Recover the panel or machine** — Tools expands a folded panel. To recall a lost panel, hold the left trigger or pinch with your left hand away from the panel for about 0.55 seconds. **Bring here** brings the machine in front of you without affecting other players’ views.

## Parts directory

Click a category on desktop. In VR, cycle through pages with **< Prev** and **Next >**. Choose a part, then place it in the scene.

```text
Parts
├─ 1/4 Guide    → Wood / Rubber / Spring pad / Funnel
├─ 2/4 Trigger  → Set launcher / Domino / Mass
├─ 3/4 Transfer → Seesaw / Gate / Pendulum
└─ 4/4 Finish   → Flag lift / Bucket / Stamp
```

### 1 · Guide the marble

- **Wood** — Draw a gentle downhill curve. Low rebound makes this a reliable first track. If a stroke is too short or steep, extend it horizontally.
- **Rubber** — Draw it like Wood. Its stronger rebound lets a falling ball bounce across a gap. Place the next track where it lands.
- **Spring pad** — Place a 26 cm bouncy strip with one click or pinch. Adjust tilt for slope and turn the pad to aim it.
- **Funnel** — Centers a descending marble within its opening. Increase width to catch a wider spread and put a track below the outlet.

### 2 · Trigger a chain

- **Set launcher** — Same tool as Start ball. Each placement relocates the unique starting marble. It drops under gravity when the run starts.
- **Domino** — Tap for one tile or draw an evenly spaced row. Tiles fall in stroke order. Reverse flips the order. Separate strokes do not automatically chain, so draw a continuous row in one stroke.
- **Mass** — Drops straight through rails and can strike mechanisms. The first free marble it reaches gets a single upward kick toward scene +X. In VR, hold it above a brass gate latch or the red end of a seesaw. Release when the green ring appears.

### 3 · Transfer motion

- **Seesaw** — In its default orientation, a hit on the left raises the right end. Adjust pivot to position the fulcrum so the rising end reaches the first domino.
- **Gate** — Includes a held marble and a short exit rail. Aim the last domino at the latch to release the built-in marble.
- **Pendulum** — Hit the bob to start a single sweep along a fixed arc. Place the next trigger in its path.

### 4 · Finish the chain

- **Flag lift** — A marble lands in the cup, the cup lowers and the flag rises. A falling domino can also trigger the lift directly.
- **Bucket** — Holds the first marble, then tips and releases both when the second arrives. Use it to wait for two paths to finish.
- **Stamp** — A hit presses a red check mark onto the card. Use it as a compact end signal.

## Select and adjust

Choose **Select**, then click or grab an existing part. The desktop footer or VR panel shows its editing controls.

- **Move** shifts the whole part. Desktop arrow keys nudge it 1 cm in the current plane. **Bend** reshapes a multi-point path around the point you drag.
- **↶ / ↷** or **Turn - / Turn +** rotate 15° around the vertical axis per press. **Reverse** changes domino order. **Copy / Delete** duplicate or remove the selection. Both are unavailable for the start ball.
- Four parts have an extra setting. Use **− / +** on desktop or **Adjust - / Adjust +** in VR. Lengths are in meters and tilt is in radians.

| Part | Setting | Default | Per press | Range |
|---|---|---:|---:|---|
| Domino | spacing between tile centers | 0.09 | 0.005 | 0.055 … 0.16 |
| Spring pad | tilt of the pad | 0.22 | 0.05 | −1.25 … 1.25 |
| Funnel | width measured as inlet radius | 0.16 | 0.02 | 0.08 … 0.28 |
| Seesaw | pivot offset | 0 | 0.01 | −0.09 … 0.09 |

## Workshop practice and collaboration

**Practice with the weight and two gates**

1. Load **Workshop → Example** and press Run. The weight opens the right gate first. Its ball waits in the bucket until the dominoes open the left gate and a second ball arrives.
2. Reset, then use Select to move the weight about 20 cm outward, clear of the latch. Run again. With only one marble in the bucket, the flag stays down. Reset and Undo to restore the weight.
3. If the first tile stays up, Reset and move the row closer to the rising end. If the chain breaks midway, look for red links under the tiles. Reduce spacing or soften a sharp turn with Bend. Use Reverse if the row falls the wrong way.
4. If a marble misses, enable **Trace** during playback. Follow the dotted path to see where it went. Reset, adjust the track or catcher and try again.

**Build together across desktop and VR**

- Connect both devices to the same server and port. In VR choose **Workshop → Join studio**. On desktop choose **Workshop → Join room** and enter `studio`.
- The room shares the layout and playback. Views and tools are personal. Edit different parts simultaneously and release all parts before Run. Only the host can replace the shared build with a preset or Clear.
- Choose **Leave room** on desktop or **Go solo** in VR to return to your local build. Solo work is saved in the current browser. Rooms expire 30 minutes after the last player leaves or when the server restarts.
