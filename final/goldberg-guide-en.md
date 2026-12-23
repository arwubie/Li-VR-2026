# Chainworks field guide
[中文版](goldberg-guide-zh.md) · For the `final-goldberg` course scene.

[Project write-up](../doc/final-goldberg.md) · [Demo script](chainworks-demo.md)

## First run

1. Open **final-goldberg** from the course menu. Choose **Workshop → Example** on either device. If prompted, pressing the same button again within 3.5 seconds replaces the current layout.
2. Press **Run**. Watch the upper-right weight, then the dominoes on the left. Each branch releases one ball.

```text
Start ball → Wood → Seesaw → Domino → Gate ─┐
Mass → Gate ────────────────────────────────┴→ Bucket → Flag lift
```

3. Press **Reset** to return to building, even after `Stopped` appears. **Undo** reverses your last edit. In the sandbox, **Clear** removes the build and leaves a single start ball.

**Moving the first marble?** In Sandbox choose **Set launcher**, then click or pinch with your right hand just above the track entrance. The tool switches back to Wood. For finer changes, use **Select → pick the ball → Move**. Each **Gate** supplies another marble. In VR, move slowly above the track until a green ring appears. The start ball snaps over the centerline at your hand height.

## Desktop panel

```text
Chainworks
├─ Header
│  ├─ SOLO / room name and player count
│  ├─ Workshop
│  │  ├─ Challenges / Sandbox / Example / Parts demo / Save / Load
│  │  └─ Room → Join room / Leave room
│  └─ Present → Exit view
├─ Left edge
│  ├─ 3D view → 3D / Front / Top / Side → ＋ / − / Drawing plane
│  ├─ Tools → Free / Vertical / Horizontal / Snap / Predict / Guide
│  ├─ Set launcher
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
- **Present** hides the toolbar. Space starts or resets a run. In a multiplayer challenge, Space toggles Ready before playback. Esc or Exit view restores the editor.

## VR panel

Look to your front left. Pinch near a button or aim the controller ray and press the trigger. Grab the gold top bar to move the panel. While dragging, the panel turns to face your headset. Release to lock its position and angle.

```text
Select       Parts       Run
Undo         Tools       Clear
Workshop     Set launcher Hide

Select → pick a part → edit page → upper-left arrow
Parts  → < Prev / Next > → choose a part or use the upper-left arrow
Workshop → Challenges / Sandbox / Example / Parts demo / Save / Load
         → Room → Join studio / Go solo
Tools → Free / Vertical / Horizontal / Snap / Predict
      → Guide / Bring here
Hide → Tools / Undo / Run
Run  → Trace / Bring here / Reset
```

- **Build with your right hand** — Move to the intended position and pinch or squeeze the trigger. Hold, trace a path through space and release to draw. Placement follows the hand position. Use the ray for panel buttons.
- **Move and test with your left hand** — The left stick moves horizontally relative to your view. Away from the panel, a short left pinch or trigger press starts or resets a run. Before a multiplayer challenge starts, it toggles Ready.
- **Recover the panel or machine** — Tools expands a folded panel. To recall a lost panel, hold the left trigger or pinch with your left hand away from the panel for about 0.55 seconds. **Tools → Bring here** brings the machine in front of you without affecting other players’ views.

Use **Set launcher** from the sandbox home panel. The upper-left arrow returns from any submenu.

## Three challenges

Open **Workshop → Challenges**, choose a level and press again if prompted. Gold locks mark fixed parts, including the start ball and goal. **Parts** shows remaining stock. Each domino counts individually. The challenge Guide button shows placement hints. The Guide shelf in the sandbox contains track tools. Delete, undo or shorten a row to recover stock. **Clear** removes only your additions in a challenge. **Workshop → Sandbox** restores the build you had before entering.

| Level | Available parts | Required to finish | Third star |
|---|---|---|---|
| 1 · Chain Reaction | Wood ×2, Seesaw ×1, Domino ×12 | Place at least one Wood track, Seesaw and Domino, then trigger the flag. Inventory sets the maximum. | Use one wood track and topple at least seven tiles. |
| 2 · Around the Wall | Wood ×2, Rubber ×1, Spring pad ×1, Funnel ×1 | Pass around either side of the wall and land in the flag cup. | Use at most two tracks, counting the pad. |
| 3 · Double Trouble | Domino ×12, Gate ×1, Mass ×1, Bucket ×1, Wood ×1, Funnel ×1 | Open both gates and catch a marble released from the tipping bucket. | Catch both gate marbles after they leave the bucket. |

Activating the flag alone earns one star. Completing the chain earns two. The bonus earns a third. Your browser remembers the best score. Choose **Next level** after a win, or **Sandbox** after level three. **Reset** lets you adjust a failed build.

**Workshop → Challenges → Reference answers** loads one verified, editable solution per level. For a recording, start with a solution and adjust a single piece to show what changes. In solo mode, **Workshop → Parts demo → Parts** opens four shelves of individual demonstrations. Choose a part to run its example, use **Replay** to repeat it and **Exit demo** to return to your build.

### Building aids

- **Tools → Free / Vertical / Horizontal** draws freely, holds depth Z or holds height Y. In VR a temporary grid follows the starting plane. On desktop Vertical selects Front and Horizontal selects Top. Return to Free to change depth.
- **Snap** aligns tracks with nearby endpoints and funnel entrances. Rows snap near seesaw outputs and gate latches. Turn it off for precise manual placement.
- **Predict** previews up to 1.6 seconds of the start ball’s motion while you hold a part or draw. Release to hide the dots. **Trace** shows recorded paths during playback.
- **Parts → Guide** turns on Snap and Free and shows an optional solution for the selected part. Place single parts on green dots. Draw from green to gold for tracks and rows. The guide aligns straight strokes and orientation. Turn it off to solve independently.
- **Workshop → Save / Load** offers three local slots in the solo sandbox. Confirm before overwriting a slot. Room and challenge builds stay separate.

### Guided walkthrough

1. **Chain Reaction** — Enable Guide. Draw one Wood slope down to the right. Place the Seesaw, then draw Domino from the lifting end to the latch. Reaching the gold dot places seven tiles.
2. **Around the Wall** — Draw Wood from under the ball toward the near side of the divider. Place a Funnel at the turn. Draw another Wood track from the outlet toward the cup. Inspect the route from above.
3. **Double Trouble** — Complete the left branch with Domino and Gate. Put a Mass over the right latch and a Bucket between the outlets. Guide aligns the bucket. Release all parts. Press Run when playing solo, or have both players press Ready.

## Parts in the sandbox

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

- **Set launcher** — Available on the sandbox home panel and in the Trigger shelf. Each placement relocates the unique starting marble. It drops under gravity when the run starts.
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

- Connect both devices to the same server and port. In VR choose **Workshop → Room → Join studio**. On desktop choose **Workshop → Room → Join room** and enter `studio`.
- The first player to join hosts the room. Joining opens the shared build and leaves your local build separate. The room shares the layout and playback. Views and tools are personal. Edit different parts simultaneously and release all parts before Run in the sandbox. In a shared challenge, each player presses Ready. Press again to withdraw. Edits and membership changes clear all votes. Only the host can replace the shared build with a preset or Clear.
- Choose **Leave room** on desktop or **Go solo** in VR to return to your local build. Solo work is saved in the current browser. Rooms expire 30 minutes after the last player leaves or when the server restarts.
