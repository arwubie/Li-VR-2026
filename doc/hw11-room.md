# hw11 --room

For this assignment, I decorated my physical room with virtual objects in a mixed reality scene called `hw11-room`. I built a room outline that I can align with my real walls, then added a record display, Christmas decorations and an interactive snow globe. I used my own album-cover images and a local audio file for eternal sunshine. The scene uses the course's Clay renderer, controller beams and WebXR setup, with simple geometric models for the decorations.

## What I built

I wanted the room to feel like a personal music corner with a Christmas atmosphere. Instead of replacing the physical room with a virtual environment, I placed objects around its walls and on the desk. The real room remains visible through the headset's passthrough view.

On the west wall, I arranged eight album covers in two rows: positions, SOUR, Short n' Sweet, HIT ME HARD AND SOFT, eternal sunshine, evermore, folklore and The Tortured Poets Department. Each cover has a small walnut-colored shelf and a matching virtual record partly showing behind its sleeve. I chose the record colors from the supplied covers, including mint, lavender, blue, dark teal, brown and gray. These are visual choices for the scene rather than reproductions of particular vinyl editions.

I made the covers 30 cm wide and kept the shelves compact so the display fits comfortably on one wall. Selecting an album makes its record rotate and changes the decorative lights to a related color. Only eternal sunshine has an audio file, so the other records provide a visual interaction without playing music.

I placed a small Christmas tree and three presents on the floor in the southwest corner. The tree has layered green branches, colored ornaments, spiral lights and a gold star. A wreath with a red bow hangs on the south wall. I added evergreen trim around the record display, high wall lights, hanging stars, snowflakes and a gold crescent on the east wall. I left the north wall clear because that is where my physical window is.

On the desk, I added a snow globe with a wooden base, a miniature tree, a transparent shell and small snow particles. I kept the surrounding text minimal. The only scene labels are NORTH, EAST, SOUTH and WEST; I removed the earlier control descriptions, album captions and tracking text.

## How you can use it

Start the course server from the repository root with `npm start`. Open `http://localhost:2026` on the computer or `http://<computer-LAN-IP>:2026` on the headset, following the WebXR setup in the repository README. Choose `hw11-room` and enter XR on the Quest. The existing framework requests an immersive AR session so the physical room remains visible.

The calibration outline is visible when the scene opens. I use the left joystick to move it along the room's east-west and north-south axes. The right joystick turns the room or changes its floor height. Holding the left grip makes these adjustments slower for fine alignment. Once the walls and floor match, I can save the alignment with A and hide the guides with X. The four direction names remain visible.

Point either controller at an album cover or its record and press the trigger to select it. The record turns slowly, and the lights adopt its color. Selecting the same album again clears the selection and restores the warm lighting. Selecting a different album changes the active record.

Selecting eternal sunshine also plays the supplied local track. Selecting it again or choosing another album stops the sound. The track plays once rather than looping. Its sound source stays at the record display, while the listener follows the headset's position and orientation.

Point at the tree's top star and press the trigger to turn the decorative lights off or on. Point at the snow globe and press the trigger to start about six seconds of swirling snow. The snow stays inside the glass sphere and settles again when the animation finishes.

## What each button and input does

| Control or input | What you can do with it |
| --- | --- |
| Left joystick while the guides are visible | Move the room along its east-west and north-south axes. |
| Right joystick left or right while the guides are visible | Turn the room around its calibration origin. |
| Right joystick up or down while the guides are visible | Raise or lower the room's floor position. |
| Hold the left grip while moving a joystick | Make slower, finer alignment adjustments. |
| X on the left controller | Show or hide the calibration guides and enable or disable joystick alignment. |
| Y on the left controller | Show or hide the estimated furniture footprints. |
| A on the right controller | Save the current alignment in this browser. |
| B on the right controller | Restore the saved alignment and show the guides for checking. |
| Trigger while pointing at a cover or record | Select or deselect the album; eternal sunshine also starts or stops its track. |
| Trigger while pointing at the tree's top star | Turn the decorative lights off or on. |
| Trigger while pointing at the snow globe | Start the short snow animation. |
| Physical headset movement | Look around and walk through the decorated physical room. |

The joysticks adjust the room only while calibration is visible. They do not provide virtual walking in this scene. Hiding the guides lets me walk physically without accidentally changing the saved placement through the alignment controls.

## How I matched the physical room

I started from the supplied floor plan, which labels the room as 15 feet 10 inches by 10 feet. I converted those dimensions to metres and used the supplied 2.74 m height for the first version. I then adjusted the dimensions through headset checks against the actual wall corners. The current configuration is 5.476 m east-west, 3.298 m north-south and 2.94 m high. These are the current fitted values, not new tape measurements.

I used the northwest floor corner as the room-local origin, with X pointing east, Y pointing up and Z pointing south. Four transformed transparent squares represent the walls from floor to ceiling. Thin edges, corner markers and floor ticks help with alignment. I kept the furniture dimensions and estimated positions in one configuration file. Their optional footprints show the bed, desk, chair and bookcase without adding large virtual furniture models to the normal view.

The yellow octahedron is a temporary desk-position marker rather than a model of the desk surface. Its center is now 0.70 m above the floor, following the placement adjustment. The snow globe uses the same height reference for its base. The marker disappears with the calibration guides, and I removed the earlier floating color-test sphere.

All decorations are children of the same room coordinate system. Moving or turning the room therefore moves the records, tree, wreath, snow globe and sound source together. I keep the room transformation rigid rather than scaling it to make the walls fit.

The first version was difficult to align and appeared to move in the same direction as the user. I gave this scene its own copy of the alignment matrix and paused the framework's older world-dragging and automatic origin-restoration paths while it is active. The scene reapplies that fixed matrix without deriving it from the head position. The headset feedback after this change confirmed that the movement problem was resolved. Leaving the scene restores the previous input configuration for the other assignments.

I save alignment locally rather than broadcasting one person's tracking origin to other clients. Restoring a matrix does not create a persistent spatial anchor. If the headset recenters, the browser origin changes or the tracking reference changes between sessions, I need to check the physical corners and align the room again.

## How I made the decorations interactive

I built the models from the same kinds of shapes used in my earlier assignments: cubes for shelves and gift boxes, cones for tree branches and stars, spheres for ornaments and lights, and rings and cylinders for records, ribbons and the snow-globe base. The album images are textures on square sleeves and small circular record labels. I did not add another rendering library or import a large decoration model.

For controller selection, I transform the beam into each object's local coordinates. I test the record cards as small rectangles and the star and globe as spheres, then use the nearest valid hit. This keeps a nearby object from selecting a record behind it. I also account for the smaller record-card scale so its hit distance can still be compared with the other decorations.

The snow animation uses twenty small spheres with different starting phases. Their positions move around the miniature tree while staying inside the globe. The lights change color and brightness gently; they are visible decorative geometry rather than lights projected onto the physical walls.

For eternal sunshine, I use the browser's native Web Audio API to load `photo/eternal.mp3`. I resume the audio context from the native XR trigger event, then connect the decoded track to a positional source. I cache the decoded buffer so selecting the same record again does not download and decode it again. A late download cannot start music after I have already deselected the album. Leaving the scene stops playback and releases its audio resources.

## What I checked and what I found

I ran the room, input and audio tests together:

```sh
node --test tests/hw11-room.test.mjs tests/hw11-room-input.test.mjs tests/hw11-room-audio.test.mjs
```

All nine automated checks passed, along with the JavaScript syntax and diff checks.

| What I checked | What happened |
| --- | --- |
| Build the room and adjust its dimensions | The east and north reference walls stayed fixed while the opposite sides changed. |
| Raise the ceiling | The floor stayed in place while the configured height increased. |
| Move the simulated headset and inject an unexpected origin change | The room retained its stored alignment. |
| Leave the scene | The previous controller and world-alignment handlers were restored. |
| Load the eight local covers | Every image was available and assigned to its texture slot. |
| Select a record after calibration and resizing | The selected record rotated and changed the light palette. |
| Aim at overlapping interactive objects | The nearer valid hit took priority. |
| Select the snow globe | Snow started and remained inside the sphere. |
| Select, stop and reload the local track | Playback followed selection, reused the decoded audio and stopped on exit. |
| Cancel selection while audio was still loading | The completed download did not start unwanted playback. |
| Check the wall decoration groups and scene labels | New wall decorations were limited to west, east and south, and only four direction labels remained. |

These tests use the repository's matrix functions with simulated scene nodes, controller input, storage and audio objects. They check placement and interaction logic, but they do not replace listening to the track or checking the transparent globe and added decorations on the headset. The physical walking issue has been checked through headset feedback; the latest audio and decorative details still need that final live check.

The main files are `js/scenes/hw11-room.js`, `js/util/hw11-room-config.mjs`, `js/util/hw11-room-calibration.mjs`, `js/util/hw11-room-decor-config.mjs`, `js/util/hw11-room-decor.mjs` and `js/util/hw11-room-audio.mjs`. The supplied images and track are in `photo/`, and the scene is registered in `js/scenes/scenes.js`.
