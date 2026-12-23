# Chainworks · A collaborative Rube Goldberg machine in VR

[English controls](../final/goldberg-guide-en.md) · [中文操作指南](../final/goldberg-guide-zh.md) · [Five-minute demo](../final/chainworks-demo.md)

For my final project, I built **Chainworks**, a WebXR scene where a headset user and a desktop user can draw tracks, place mechanisms and run a Rube Goldberg machine together. I gave them a simple goal, raising a flag, and made the interesting part deciding how to get there.

In the example machine, a weight opens the right gate almost immediately. Its marble lands in a bucket and waits. On the left, the starting marble rolls down a wooden track, hits a seesaw and knocks over a row of dominoes. The last tile opens the other gate. Only when the second marble arrives does the bucket tip and release both marbles into the flag cup.

That pause after the first marble lands is my favorite part of the demonstration. It gives the audience time to work out what the machine is waiting for.

## How to try it

1. Follow the [course setup instructions](../README.md#how-to-setup-the-environment). From the repository root, run `npm start`. Open [the course menu](http://localhost:2026/) on the computer and choose **final-goldberg**. For VR, use the course’s WebXR setup to reach the same computer from the headset.
2. If you have a build you want to keep, choose **Workshop → Save** in the solo sandbox. Select **Workshop → Example** and press the same button again within 3.5 seconds if prompted.
3. Press **Run** and watch the bucket. Press **Reset**, move the weight away from the right gate with **Select**, then run again. The first branch still works, but one marble cannot tip the bucket. Reset and **Undo** to restore the weight.
4. To build together, choose **Workshop → Room → Join room** on desktop and enter `studio`. In VR choose **Workshop → Room → Join studio**. The first person to join hosts the room and can switch levels. Joining opens the room’s machine. Leaving restores your local work.

## What players can build

The sandbox has 13 tools across four shelves. **Guide** contains tracks, a spring pad and a funnel. **Trigger** contains the start ball, dominoes and a falling weight. **Transfer** contains the seesaw, gate and pendulum. **Finish** contains the flag lift, bucket and stamp. Each gate carries its own marble, which makes it possible to start a second route later in the run.

I designed three challenges for **Workshop → Challenges**. Gold locks identify fixed parts. The Parts menu shows the remaining inventory, and a row of seven dominoes costs seven tiles even if it was drawn in one stroke.

| Challenge | What the player must do | Third-star objective |
|---|---|---|
| Chain Reaction | Place at least one Wood track, Seesaw and Domino, then trigger the flag. | Use exactly one wooden track and topple at least seven tiles. |
| Around the Wall | Route the starting marble around either side of a solid divider and into the cup. | Use at most two tracks, counting spring pads. |
| Double Trouble | Open both gates and catch a marble released from the tipping bucket. | Catch both gate marbles after they pass through the bucket. |

Triggering the flag without meeting the level conditions earns one star. Two stars complete the level. A third rewards the extra objective. **Parts → Guide** offers a reference solution for the selected tool. Draw from green to gold, or place a single part on a green point. Players can turn the guide off and try another route.

## How I translated hand movement into geometry

In VR, I use the controller ray to select buttons on a panel built from Clay geometry. To build, I transform the right hand’s position into the machine’s local coordinates. The stroke follows the hand even after the player has moved around the table. On desktop, a mouse ray intersects the current drawing plane. Both inputs produce a list of 3D points.

I used two ways to make those points easier to control. **Vertical** holds depth constant and **Horizontal** holds height constant. **Snap** aligns nearby endpoints and mechanism inputs. These controls address different problems. A player can draw a level row of dominoes and still miss the gate by a few centimeters.

For each usable track segment, I calculate a tangent along the stroke, a horizontal side vector and an upward surface normal. The renderer uses this frame to orient the track and rails. The physics code uses the same frame to resolve contact. For dominoes, I carry the unused distance from one segment into the next so spacing stays consistent through corners and changes in drawing speed.

## How I simulate and share a run

I advance the machine in fixed steps of 1/240 second. Marbles respond to gravity, track surfaces and side rails. A seesaw rotates around its pivot, a pendulum follows a single arc and a bucket counts arrivals. These constrained mechanisms let me test exactly where one action hands off to the next.

**Predict** runs a separate copy of the simulation while the player holds a part or draws. It previews up to 1.6 seconds of the starting marble’s path. **Trace** shows samples recorded during playback. Comparing them helps locate the first missed contact.

The WebSocket server checks edits, locks parts while they are held and enforces the shared inventory. Each player keeps a personal view, tool selection and undo history. In a multiplayer challenge, everyone presses **Ready**. The last vote starts the run. An edit or membership change clears the votes. The server advances up to eight physics steps per update and sends the simulation tick and final result. Each device renders locally, so a desktop player can inspect the route from above while the VR player watches at table height.

## What I checked and what remains

The automated checks cover all three reference solutions, fixed parts, inventory recovery, the wall collision, plane constraints, local saves and simulated XR panel input. The two-client test also verifies that the players receive the same completion tick and three-star result for Double Trouble.

From the repository root, run the first two commands offline. The last command needs the course server running on port 2026 and creates a separate test room.

```sh
node --test tests/final-goldberg.test.mjs
node --test --test-name-pattern='Chainworks|Goldberg|XR toolbar|course scene runs|VR placement' tests/final-prototype-scenes.test.mjs
node tests/goldberg-live.mjs 2026
```

Near-vertical track segments cannot support rolling, and dominoes propagate within a single stroke. I use one continuous stroke for a row. The three save slots and best scores belong to the current browser. Shared rooms live in server memory and expire 30 minutes after the last player leaves or when the server restarts. A physical headset check is still needed to assess hand alignment, label readability and frame rate.

## Source map

| Area | Files |
|---|---|
| Scene, movement and input | [final-goldberg.js](../js/scenes/final-goldberg.js) |
| Desktop controls, VR tray and rendering | [Controls](../js/util/goldberg-controls.mjs) · [View](../js/util/goldberg-view.mjs) |
| Track geometry, collisions and mechanisms | [Physics](../js/util/goldberg-physics.mjs) · [Machine](../js/util/goldberg-machine.mjs) |
| Challenges, editing rules and synchronization | [Workshop](../js/util/goldberg-room.mjs) · [WebSocket server](../server/goldberg.mjs) |
