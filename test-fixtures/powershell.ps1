param (
    [string]$Path = ".",
    [int]$Days = 30
)

# Return the files older than the limit.
function Get-OldFile {
    param (
        [string]$Root
    )
    $limit = (Get-Date).AddDays(-$Days)
    $usage = @"
        literal {
  literal it's
literal "
"@ # literal
    $query = @'
        literal {
  literal it's
'@ # literal
    Get-ChildItem -Path $Root -Recurse | Where-Object {
        $_.LastWriteTime -lt $limit
    }
}

$settings = @{
    Verbose = $true
    Names = @(
        "a",
        "b"
    )
}

foreach ($file in Get-OldFile -Root $Path) {
    if ($settings.Verbose) {
        Write-Output $file.FullName
    } else {
        Write-Output $file.Name
    }
}

try {
    Get-Item "missing.txt"
} catch {
    Write-Error "not found"
}
