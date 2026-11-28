# Visual design decision

## Socratic review

**Whose experience changes?** The player should feel like a person in a workplace and a town. A place should make the next relevant action easier to discover. The control dashboard still supports scanning dates, calculations, records, and the full list of decisions.

**Which facts constrain the design?** Office authority, dates, outcomes, and personal state come from the existing simulation. The art can establish atmosphere and help the player recognize functions such as the case desk and the supervisor’s office. It depicts representative spaces.

**What alternatives are plausible?** A free-roaming 3D office gives strong spatial presence, with added camera, collision, accessibility, and production demands. A top-down tile game supports greater walkable area, with less immediate legibility for furniture and human-scale rooms at a small screen size. Illustrated isometric rooms with point-and-click stations preserve recognizable places and expose actions directly.

**What would distinguish them?** Start a case from the desk, bring it to the supervisor, take a break at home, and switch back into the dashboard. Confirm that players can find those routes using both small-screen and keyboard controls, with the same time and save history.

**Decision.** Use an isometric civic illustration style with layered ink detail, restrained green and terracotta, and warm wood. Show avatar movement as feedback when changing stations. Revisit free movement and the art style when playtesting reveals where the station approach limits meaningful play.

## Artwork prompt set

The built-in image generation tool used this shared prompt.

The runtime artwork is stored in [src/assets/world](../../src/assets/world) as workplace.webp, home.webp, civic-hall.webp, executive-office.webp, and avatar.webp.

> Game environment asset, 3:2 landscape. A professional hand-painted 2.5D isometric cutaway for a grounded American civic life game. Tight orthographic three-quarter view looking diagonally into a large room as a tabletop architectural diorama. Crisp dark ink edge details, stylized realistic objects, fine painted texture, warm sun, restrained forest-green, clay-red, brass, cream and walnut palette. Display the entire rectangular floor and both back walls. Let the diorama fill 90% of the frame with a soft solid dark forest green #182b29 studio stage around its full silhouette. Front walls removed. Leave a continuous clear aisle around front and between stations for a separate mobile avatar. Artwork only, no people, text, labels, logos, watermarks, symbols or interface. Landmarks should read cleanly at a thumbnail.

| Asset | Scene prompt |
| --- | --- |
| Workplace | A modest federal agency office in Philadelphia, present day. Show a practical walnut casework desk with two stacks of cream folders, a green bankers lamp and computer at roughly 33% across, 57% down; tall blue-green record shelves and file drawers at roughly 25% across, 33% down; a distinct supervisor desk and spare chair at roughly 68% across, 47% down; and a visible hallway doorway with mat to the front-right. Tall back windows show a faint Philadelphia skyline. Muted terracotta carpet, blue-green walls, clerical equipment, a potted plant, and extraordinary environmental detail. No crowded furniture in the front aisle. |
| Home | An inviting compact city apartment. A rust-colored sofa with a cream blanket and rug at left, oval dining table with two place settings and a warm pendant at right, small study desk with notebook near the back window, and a separate entry to the front-right. Visible late afternoon city rooftops in the window. Quiet personal space, natural wood, soft lighting. Keep the center and front aisle unobstructed. |
| Civic hall | A compact municipal civic hall and public meeting space. Architectural interior with arched windows, terrazzo tile, a ticketing and hiring counter on the left, a community meeting area with chairs and wooden lectern on the right, a bulletin board in the middle-back, and a clear public entry at front-right. Classic American municipal brick and pale stone, brass handrails, dark green seating. Clean wide foreground so a character could walk there. |
| Executive office | An illustrated Oval Office-inspired executive office. Walnut executive desk centered on the right side behind a dark navy crescent rug, tall three-panel windows and lined drapes, small sitting arrangement to the left, an elegant briefing table at the front left, and an unobstructed curved passage in the central foreground. Refined ivory walls, flag colors as discreet textile details, afternoon light. Avoid seals, any text, and logos. |

The transparent avatar used a separate prompt.

> Isolated transparent game sprite, one full body fictional young adult civic office employee, three-quarter view from slightly above facing lower-left. Simple compact hand-painted 2.5D isometric videogame silhouette, inked edges and warm realistic color. With stylized large head and shoulders, dark wavy hair, warm brown complexion, pale blue shirt, knotted dark tie, dark slate trousers and brown shoes. Neutral standing pose with hands visible and small brown document folio tucked at one side. Size entire body to fill canvas, both feet on same horizontal baseline. Centered on genuine transparency, no shadow beyond feet, no scene, no text, no border, no halo. An original modern American public-service game character.
