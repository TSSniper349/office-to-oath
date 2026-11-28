param(
    [Parameter(Mandatory = $true)]
    [string] $OutputPath
)

$ErrorActionPreference = 'Stop'
$items = Invoke-RestMethod -TimeoutSec 60 -Uri 'https://www.federalregister.gov/api/v1/agencies.json'
if (@($items).Count -lt 100) {
    throw 'The Federal Register response is missing most organization listings.'
}
$directory = @($items | Sort-Object id | Select-Object id, name, parent_id, slug)
$destination = $ExecutionContext.SessionState.Path.GetUnresolvedProviderPathFromPSPath($OutputPath)
$json = ConvertTo-Json -InputObject $directory -Depth 4
[System.IO.File]::WriteAllText($destination, $json + [Environment]::NewLine, [System.Text.UTF8Encoding]::new($false))
Write-Output ('Stored ' + $directory.Count + ' listings in ' + $destination)
