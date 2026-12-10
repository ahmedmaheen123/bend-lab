# Bend Lab local native-part converter, prototype 1.0.
# Requires Windows PowerShell 5.1, STA, and licensed desktop Inventor / SOLIDWORKS.
# No network calls. The source part must be saved and closed before running.
# Native CAD execution has NOT been validated in this development environment.
[CmdletBinding()]
param([string]$InputFile, [string]$OutputDirectory, [string]$Configuration = '')
$ErrorActionPreference = 'Stop'
if ([Threading.Thread]::CurrentThread.ApartmentState -ne 'STA') { throw 'Run with powershell.exe -STA -File Convert-BendLab.ps1' }
Add-Type -AssemblyName System.Windows.Forms
if (-not $InputFile) {
    $picker = New-Object System.Windows.Forms.OpenFileDialog
    $picker.Filter = 'Sheet-metal parts (*.ipt;*.sldprt)|*.ipt;*.sldprt'
    $picker.Title = 'Choose a saved, closed sheet-metal part'
    if ($picker.ShowDialog() -ne [System.Windows.Forms.DialogResult]::OK) { return }
    $InputFile = $picker.FileName
}
$InputFile = (Resolve-Path -LiteralPath $InputFile).Path
$ext = [IO.Path]::GetExtension($InputFile).ToLowerInvariant()
if ($ext -notin @('.ipt','.sldprt')) { throw 'Choose one .ipt or .sldprt sheet-metal part.' }
if (-not $OutputDirectory) { $OutputDirectory = [IO.Path]::GetDirectoryName($InputFile) }
if (-not (Test-Path -LiteralPath $OutputDirectory -PathType Container)) { throw 'Output directory does not exist.' }
$OutputDirectory = (Resolve-Path -LiteralPath $OutputDirectory).Path
$tempDir = Join-Path ([IO.Path]::GetTempPath()) ('BendLab-' + [Guid]::NewGuid().ToString('N'))
[void][IO.Directory]::CreateDirectory($tempDir)
$stepPath = Join-Path $tempDir 'formed.step'
$dxfPath = Join-Path $tempDir 'flat.dxf'
$bendPath = Join-Path $tempDir 'bends.dxf'
$doc = $null; $cad = $null; $title = $null; $unit = 'auto'; $sourceApp = ''; $sourceConfig = ''; $generatedFlat = $false
function Get-CadApplication([string]$progid) {
    try { return [Runtime.InteropServices.Marshal]::GetActiveObject($progid) }
    catch { try { return New-Object -ComObject $progid } catch { throw "Cannot start $progid. Install and activate the matching desktop CAD application first. $($_.Exception.Message)" } }
}
function Encode-Geometry([string]$path, [long]$limit) {
    if (-not (Test-Path -LiteralPath $path)) { throw "CAD did not create $([IO.Path]::GetFileName($path))." }
    $bytes = [IO.File]::ReadAllBytes($path)
    if ($bytes.Length -eq 0 -or $bytes.Length -gt $limit) { throw "Export is empty or too large: $([IO.Path]::GetFileName($path))." }
    return [Convert]::ToBase64String($bytes)
}
try {
    if ($ext -eq '.ipt') {
        $sourceApp = 'Inventor'; $cad = Get-CadApplication 'Inventor.Application'; $cad.Visible = $true
        foreach ($open in $cad.Documents) { if ($open.FullFileName -eq $InputFile) { throw 'Save and close this part in Inventor first. The converter will reopen it and discard conversion-only changes.' } }
        $doc = $cad.Documents.Open($InputFile, $false)
        $sm = $doc.ComponentDefinition
        try { $hasFlat = $sm.HasFlatPattern } catch { throw 'This IPT is not a sheet-metal component. Convert it to sheet metal in Inventor first.' }
        if ($null -eq $hasFlat) { throw 'This IPT is not a sheet-metal component.' }
        if ($sm.IsiPartFactory) { throw 'Choose the generated iPart member, not its factory.' }
        if ($sm.SurfaceBodies.Count -ne 1) { throw 'Use a single-body sheet-metal part.' }
        $unitString = $doc.UnitsOfMeasure.GetStringFromType($doc.UnitsOfMeasure.LengthUnits)
        if ($unitString -eq 'mm') { $unit = 'mm' } elseif ($unitString -eq 'in') { $unit = 'inch' } else { throw 'Use millimeter or inch document units before conversion.' }
        if (-not $sm.HasFlatPattern) { $sm.Unfold(); $generatedFlat = $true }
        # Unfold enters the flat environment; exit before exporting the formed solid.
        try { $sm.FlatPattern.ExitEdit() } catch { }
        $sm.DataIO.WriteDataToFile('FLAT PATTERN DXF?AcadVersion=2000&OuterProfileLayer=IV_OUTER_PROFILE&InteriorProfilesLayer=IV_INTERIOR_PROFILES&BendUpLayer=IV_BEND&BendDownLayer=IV_BEND_DOWN', $dxfPath)
        $translator = $cad.ApplicationAddIns.ItemById('{90AF7F40-0C01-11D5-8E83-0010B541CD80}')
        if (-not $translator.Activated) { $translator.Activate() }
        $context = $cad.TransientObjects.CreateTranslationContext(); $context.Type = 13059
        $options = $cad.TransientObjects.CreateNameValueMap()
        if (-not $translator.HasSaveCopyAsOptions($doc,$context,$options)) { throw 'STEP translator is unavailable.' }
        $options.Value('ApplicationProtocolType') = 3
        $data = $cad.TransientObjects.CreateDataMedium(); $data.FileName = $stepPath
        $translator.SaveCopyAs($doc,$context,$options,$data)
    } else {
        $sourceApp = 'SOLIDWORKS'; $cad = Get-CadApplication 'SldWorks.Application'; $cad.Visible = $true
        if ($null -ne $cad.GetOpenDocumentByName($InputFile)) { throw 'Save and close this part in SOLIDWORKS first.' }
        [int]$errors = 0; [int]$warnings = 0
        # swDocPART=1, swOpenDocOptions_Silent|ReadOnly=3.
        $doc = $cad.OpenDoc6($InputFile,1,3,$Configuration,[ref]$errors,[ref]$warnings)
        if ($null -eq $doc) { throw "SOLIDWORKS could not open the part. Error code: $errors" }
        $title = $doc.GetTitle(); $sourceConfig = $doc.ConfigurationManager.ActiveConfiguration.Name
        [int]$activateError = 0
        [void]$cad.ActivateDoc3($title,$false,1,[ref]$activateError)
        if ($activateError -ne 0) { throw "Could not activate part: $activateError" }
        $bodies = @($doc.GetBodies2(0,$false))
        if ($bodies.Count -ne 1 -or $null -eq $bodies[0]) { throw 'Use one solid sheet-metal body.' }
        if (-not $bodies[0].IsSheetMetal()) { throw 'This is not recognized as sheet metal. Use Convert to Sheet Metal in SOLIDWORKS first.' }
        $feature = $doc.FirstFeature()
        while ($null -ne $feature) {
            if ($feature.GetTypeName2() -eq 'FlatPattern' -and -not $feature.IsSuppressed()) { throw 'Save a folded configuration, close the part, and convert that configuration.' }
            $feature = $feature.GetNextFeature()
        }
        $units = $doc.GetUnits()
        if ($units[0] -eq 0) { $unit = 'mm' } elseif ($units[0] -eq 3) { $unit = 'inch' } else { throw 'Use millimeter or inch document units before conversion.' }
        $doc.ClearSelection2($true)
        [int]$saveErrors = 0; [int]$saveWarnings = 0
        if (-not $doc.Extension.SaveAs($stepPath,0,1,$null,[ref]$saveErrors,[ref]$saveWarnings)) { throw "STEP export failed: $saveErrors" }
        # Export geometry and bend lines separately so no custom DXF layer map is needed.
        # swExportToDWG_ExportSheetMetal=1; geometry bit=1; bend-lines bit=4.
        if (-not $doc.ExportToDWG2($dxfPath,$InputFile,1,$true,$null,$false,$false,1,$null)) { throw 'Flat geometry export failed. Verify the part can flatten in SOLIDWORKS.' }
        if (-not $doc.ExportToDWG2($bendPath,$InputFile,1,$true,$null,$false,$false,4,$null)) { throw 'Bend-line export failed. No package was created.' }
    }
    $payload = [ordered]@{format='bend-lab-package';version=1;dxfUnits=$unit;stepBase64=(Encode-Geometry $stepPath (20MB));dxfBase64=(Encode-Geometry $dxfPath (5MB));source=@{application=$sourceApp;partName=[IO.Path]::GetFileName($InputFile);configuration=$sourceConfig;generatedFlatPattern=$generatedFlat;converter='Windows prototype 1.0'}}
    if ($ext -eq '.sldprt') { $payload['bendDxfBase64'] = Encode-Geometry $bendPath (5MB) }
    if (-not ([IO.File]::ReadAllText($stepPath).TrimStart().StartsWith('ISO-10303-21'))) { throw 'Export does not contain text STEP geometry.' }
    $name = [IO.Path]::GetFileNameWithoutExtension($InputFile) + '-' + (Get-Date -Format 'yyyyMMdd-HHmmss') + '-' + [Guid]::NewGuid().ToString('N').Substring(0,6) + '.bend'
    $output = Join-Path $OutputDirectory $name
    [IO.File]::WriteAllText($output,($payload | ConvertTo-Json -Depth 6 -Compress),(New-Object Text.UTF8Encoding($false)))
    Write-Host "Created: $output"
    [void][Windows.Forms.MessageBox]::Show("Upload this one file to Bend Lab:`r`n$output`r`n`r`nCheck dimensions and DFM results. The native converter is a prototype.",'Bend Lab converter')
} catch {
    [void][Windows.Forms.MessageBox]::Show($_.Exception.Message,'Conversion failed')
    throw
} finally {
    try { if ($null -ne $doc) {
        if ($ext -eq '.ipt') { $doc.Close($true) } elseif ($title) { $cad.CloseDoc($title) }
    } } finally {
    if (Test-Path -LiteralPath $tempDir) { Remove-Item -LiteralPath $tempDir -Recurse -Force }
}
}
