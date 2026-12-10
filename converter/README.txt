BEND LAB WINDOWS CAD CONVERTER — PROTOTYPE 1.0

Requires Windows PowerShell 5.1 and an installed, activated desktop Inventor
(for .ipt) or SOLIDWORKS (for .sldprt). Native CAD execution has not been tested
in the development environment. Keep your original CAD files.

1. Extract this ZIP to a local folder.
2. Save and close the source part in CAD. Use one solid sheet-metal body,
   inch or millimeter document units, and a folded configuration.
3. Open Windows PowerShell in the extracted folder and run:
   powershell.exe -NoProfile -STA -File .\Convert-BendLab.ps1
4. Choose the part. The converter opens its CAD application and exports a
   formed STEP and flat DXF into one .bend file beside the source part.
5. Upload the .bend file at https://bend-lab.ahmed12.chatgpt.site/sequence.html
   Review recognized dimensions, bend directions, and DFM before playback.

Optional explicit configuration (SOLIDWORKS):
   powershell.exe -NoProfile -STA -File .\Convert-BendLab.ps1 -InputFile "C:\Parts\bracket.sldprt" -Configuration "Default"

Inventor: uses an existing flat pattern, or attempts Unfold when absent.
Use a generated iPart member, not a factory. The source is closed without saving.
SOLIDWORKS: opens read-only and uses the sheet-metal DXF export to generate flat
geometry and bend lines. Ordinary solids must be converted to sheet metal first.
No network connection is used by this script. Source parts are not uploaded.
If your organization blocks unsigned scripts, ask IT to review/approve it;
the website also offers the Inventor iLogic exporter and STEP + DXF import.

Limits: native conversion does not make every part analyzable. Bend Lab currently
recognizes 1–8 parallel bends sharing a common section, with supported closed
cut contours. Assemblies, nonparallel bend networks, splines/blocks, and invalid
flat patterns are rejected. Curved cut contours are tessellated. Review scale
and exported geometry, especially with custom CAD DXF export settings.
Collision checks use the planner's approximate machine/tooling geometry.
A successful conversion is not a validated production bending sequence.

Troubleshooting: report the exact error and CAD version. Check whether the part
can flatten in CAD and STEP/DXF translators are installed. Direct .ipt/.sldprt
conversion inside the browser is unavailable; this is a local Windows bridge.
