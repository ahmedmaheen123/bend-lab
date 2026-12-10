# Bend Lab

Press-brake multibend sequence planner with a 3D SafanDarley E-Brake 100-3100 and CNC backgauge.

Live: https://ahmedmaheen123.github.io/bend-lab/

Load a flat DXF and the matching formed STEP, review the proposed angles, search bend orders, then watch the sequence in the press-brake view. Everything runs in the browser; files are not uploaded anywhere.

Results are geometric planning studies from approximate machine and tool models, not production approval.

## Tool selection

The punch and die lists hold WILA New Standard Premium tools whose specs were checked on WILA's product pages (height, angle, radius, V-opening, load rating). With **Auto-select** on, the die opening follows the safe V-die rule (V = 6 t below 3 mm, 8 t up to 8 mm, 10 t up to 10 mm, 12 t above) unless you enter a target inside radius; pairs are also checked for V/t, force and line load, shortest flange and tool angle; tools you list as owned are preferred. The bend-order search then tries the top four pairs and keeps the first collision-free one.

Inside radius is an air-bending rule of thumb (about 0.16 × V for mild/galvanized steel, 0.2 × V for stainless, or the punch tip radius if larger). Punch bodies other than BIU-233 are drawn as straight wedges, so gooseneck reliefs are not modelled.

### Inside radius and goosenecks

The bend table shows the predicted inside radius for the selected die: 0.20 × V for stainless, 0.16 × V for mild and galvanized steel, or the punch tip radius when that is larger.

Gooseneck punches: download the punch's outline DXF from its WILA product page and load it under **Punch outline DXF**. Bend Lab trims it at the working height and uses that exact profile for drawing and collision; punches with a loaded outline (and BIU-233) are always tried by the automatic search.
