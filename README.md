# India Unbound 1.2

An original, third-person 3D life simulator set in Gulmohar Nagar, a fictional neighbourhood in Punjab. You start with ₹25,000, two groceries in your kitchen and a motorbike in front of you.

## Play offline

Open **out/India_Unbound.html** in desktop Chrome or Edge with WebGL 2 and graphics acceleration enabled. All fonts, textures and game code are embedded in the file. The game works offline. Give the world a few seconds to load. Click or press a key to enable audio.

If the frame rate is low, press **Esc** and choose **Settings → Graphics → Performance**. This lowers the resolution, updates shadows less often and skips wet-road reflections, tyre spray and the camera effects pass. Desktop keyboard and mouse are recommended. Touch controls are also included for phones and tablets in landscape orientation.

## What changed in 1.2

New games begin at 5:02 pm after a shower. Walk up the market road to see the warm light on the asphalt, then switch **Settings → Weather** to **Drizzle**. Passing vehicles throw spray from the back wheels. Neighbours carry umbrellas in the rain and put them away when they enter a building. Headlights illuminate the road after dark.

Your car and motorcycle share tyre grip between steering and braking. Braking hard on a wet bend increases the turning radius. In a straight-line game test from 36 km/h, the same car stops in about 5.3 m on a clear road and 7.9 m in drizzle. Those are simulated distances from the moment the brakes are applied. The jump uses gravity of 9.81 m/s² with a take-off speed tuned for a 54 cm rise.

Drag to orbit the character and use the mouse wheel to see the new facial contours, fabric folds, denim stitching, leather bag and trainers. The interior of each car has front and rear seats and a right-hand steering wheel. A driver appears when the car is occupied. Brake lights respond to slowing traffic and your controls.

House 27 has a reading area, a furnished kitchen, a bed and a cricket match on the TV. Shopfronts have illustrated signs and price boards. Look inside for the salon mirrors, the gaming PCs and the weight racks. Ceiling fans turn and the clocks track game time.

Quality mode uses the scene depth to darken contact points under objects and soften distant details. The camera also adjusts the highlights and colour for daylight, indoor lighting and night. Devices without floating-point render targets automatically use the simpler camera renderer. Previous saves keep their time of day, weather and preferences when loaded from the same browser location.

## A clearer view of the street

The interface starts transparent. The district name fades after five seconds. Key hints disappear after about six seconds on foot or four seconds after entering a vehicle. The next relevant action appears when you approach a shop, neighbour or parked vehicle.

Press **Esc** or tap the pause icon in the upper right. Choose **Settings** with the mouse or use the arrow keys and Enter. Tap a setting to cycle through its values.

| Setting | Effect |
| --- | --- |
| Menu background | Transparent keeps the world visible behind the options. Shaded adds dark backing for contrast. |
| Interface | Adaptive shows time, cash, map and meters. Minimal hides these while you explore on foot. It brings the map back while you drive or follow a route. |
| Control hints | Auto-hide shows a short reminder. Off keeps the action prompt and hides the reminders. |
| Weather | After rain adds puddles and reflections in Quality mode. Clear dries the streets. Drizzle adds falling rain, lower visibility and a longer braking distance. |
| Graphics | Quality favours reflections and shadows. Performance reduces the work needed to render the street. |
| Sound | Toggles the sound of the neighbourhood, including rain, footsteps, vehicle engines and horns. |

**U** toggles the entire interface. **Esc** still opens the menu. Use **Esc → Controls** to review the keys at any time.

## First five minutes

1. Walk to the red motorbike ahead on the left and press **F**. Use **W** to accelerate and **A** or **D** to steer. Brake with **Space** before exiting.
2. Find **House 27** across from Crown Cuts. Walk through the open door and press **E** inside. Cook a meal, change an owned shirt or sleep until morning.
3. Open **M**, select **Bansal Mart**, then follow the orange direction line. Enter the shop and take a delivery. The first order goes to Nehru Park. Press **E** within four metres of the target to collect ₹450.
4. Visit Pixel Adda. For ₹80 you can play Gully Sprint and win ₹250 if you avoid traffic for 20 seconds. Use A and D or tap a lane.
5. Walk up to a neighbour and press **E**. Ask about work or buy them chai. They remember previous meetings, and you can share tea once per in-game day.

## Controls

| Input | On foot | Driving |
| --- | --- | --- |
| W A S D or arrow keys | Move relative to the camera | Accelerate, steer, brake or reverse |
| Drag over the world | Orbit the view | Look around, then auto-centre |
| Q / Z | Turn camera left / right | Look left / right |
| Mouse wheel / V | Zoom / centre view | Zoom / centre view |
| Shift | Run | — |
| Space | Jump | Brake |
| E | Interact, talk or enter | Deliver parcel or get out |
| F | Use a nearby parked vehicle | Get out when stopped |
| H | — | Horn |
| M | District map and waypoints | District map and waypoints |
| P / Escape | Pause, close menus or return home | Pause, close menus or recover vehicle |
| U | Hide or show interface | Hide or show interface |

On touch devices, use the left pad to move or steer, drag on the world to look around and tap the right buttons for actions. Tap the small map to open the full map.

## Neighbourhood guide

| Map icon | Place | What to do |
| --- | --- | --- |
| H | House 27 | Cook, sleep, rest, change clothes and save |
| B | Crown Cuts | Change hair or choose a turban |
| D | Gill Dhaba | Buy tea, paratha or a thali |
| G | Iron Akhara | Finish a set of squats to improve running speed |
| P | Pixel Adda | Play the traffic-dodging arcade game |
| K | Bansal Mart | Buy groceries or accept a delivery |
| T | Ludhiana Co. | Buy and wear a different shirt |
| R | Singh Motors | Repair or refuel your last vehicle |

Blue dots mark parked vehicles. Cars and bikes parked around the district are usable. Moving cars and auto-rickshaws follow traffic lights and slow down for obstacles. At dusk, streetlights switch on and your headlamp illuminates the road. The dotted line shows the direction to your target. Roads lead around buildings.

## Saving

The game tries to save in browser local storage every eight seconds and when a menu closes. Your progress belongs to the current browser profile and origin. A moved or renamed HTML file, private browsing, or a browser that blocks local file storage may make an earlier save unavailable. Use **Menu → Save progress** to check. **New game** includes a reset confirmation.

If local file storage is blocked, using the development server on one consistent port gives the game a stable origin. Save data includes money, stats, inventory, time, weather, conversation history, delivery progress, vehicle state and location. Display and sound preferences are stored separately, so starting a new game retains them. The save key is compatible with the first release.

## Development

Use Node.js 20 or later. In the extracted project directory run the following commands.

```sh
npm ci
npm run dev
```

Open [the local game](http://127.0.0.1:5173) and refresh after changing the source. Run `npm run build` to produce the portable HTML. The included build already runs without installing anything.

| File | Responsibility |
| --- | --- |
| src/game.js | Main loop, input, third-person camera and pause handling |
| src/engine.js | Three.js, geometry batching, lighting and materials |
| src/optics.js | Depth-based contact shadows, colour mapping, antialiasing and light spill |
| src/atmosphere.js | Rain, tyre spray, puddle reflections, headlamps and street lighting |
| src/details.js | Market props, menus, home furnishings, working fans and clocks |
| src/portrait.js | Head geometry and placement of facial textures |
| src/city.js | Layout, traffic signals, interior props, shop locations and collision boundaries |
| src/people.js | Procedural characters, two-bone leg motion and animations |
| src/motors.js | Cars, bikes, auto-rickshaws and traffic routes |
| src/sim.js | Movement, steering, contacts, NPC routines and persistence |
| src/ui.js | HUD, map, business actions and Gully Sprint |
| src/audio.js | Engine pitch, passing traffic, rain, footsteps and activity sounds |
| build.mjs | Bundles Three.js, game code, licences and assets into one HTML file |

For automated checks, install Python 3 and Playwright, run `python -m playwright install chromium` and then `python tests/smoke.py`. Run `python tests/braking.py` to check stopping distances, cornering under braking and both graphics modes. The optional BROWSER_PATH environment variable selects a local Chromium executable. The test harness opens the #studio fragment, which advances the same simulation with a controlled clock. Open the plain URL for normal play.

## Scope

This is a small, stylised browser prototype. The eight marked ground-floor interiors are playable. Other buildings provide the skyline and street boundaries. Neighbours use local decision rules, schedules, remembered interactions and authored dialogue. No remote language model or account is required. Vehicle handling uses a simplified bicycle model with lateral slip, ground contact, spring damping and collision response. It does not model deformable bodywork or full mechanical suspension. Prices and street names are fictional.

The code uses Three.js under the MIT licence. The bundled subsets of Barlow Condensed, DM Sans and Noto Sans are covered by their included font licences. The five image sheets in assets contain AI-generated facades, surface textures, fabric and wood textures, posters and portraits of fictional adults. The characters share four face textures. Their 3D shapes, clothing, animation rigs, cars, buildings and street props are built in code. The cricket image on the television is a decorative still. See the licenses directory for notices.
#   I n d i a n - U n b o u n d  
 