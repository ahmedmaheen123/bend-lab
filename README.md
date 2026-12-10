# Bend Lab

Press-brake multibend sequence planner with a 3D SafanDarley E-Brake 100-3100 and CNC backgauge.

Live: https://ahmedmaheen123.github.io/bend-lab/

Load a flat DXF and the matching formed STEP, review the proposed angles, search bend orders, then watch the sequence in the press-brake view. Everything runs in the browser; files are not uploaded anywhere.

Results are geometric planning studies from approximate machine and tool models, not production approval.

## Tool selection

The punch and die lists hold WILA New Standard Premium tools whose specs were checked on WILA's product pages (height, angle, radius, V-opening, load rating). With **Auto-select** on, each part is ranked by predicted inside radius against your target (blank = sheet thickness), V/t, force and line load, shortest flange and tool angle; tools you list as owned are preferred. The bend-order search then tries the top four pairs and keeps the first collision-free one.

Inside radius is an air-bending rule of thumb (about 0.16 × V for mild/galvanized steel, 0.2 × V for stainless, or the punch tip radius if larger). Punch bodies other than BIU-233 are drawn as straight wedges, so gooseneck reliefs are not modelled.
