# Inspect legacy Access database — reads ACCESS_* from .env only
$ErrorActionPreference = "Stop"
$root = Split-Path -Parent $PSScriptRoot
$envFile = Join-Path $root ".env"

function Read-DotEnv([string]$Path) {
  $vars = @{}
  if (-not (Test-Path $Path)) { return $vars }
  Get-Content $Path | ForEach-Object {
    $line = $_.Trim()
    if (-not $line -or $line.StartsWith("#") -or -not $line.Contains("=")) { return }
    $idx = $line.IndexOf("=")
    $key = $line.Substring(0, $idx).Trim()
    $val = $line.Substring($idx + 1).Trim().Trim('"').Trim("'")
    $vars[$key] = $val
  }
  return $vars
}

$dotenv = Read-DotEnv $envFile
$dbPath = $dotenv["ACCESS_DB_PATH"]
$dbPassword = $dotenv["ACCESS_DB_PASSWORD"]
$dbUser = $dotenv["ACCESS_DB_USER"]

if (-not $dbPath) { throw "ACCESS_DB_PATH is not set in .env" }
if (-not (Test-Path $dbPath)) { throw "Database file not found: $dbPath" }

$providers = @(
  "Microsoft.ACE.OLEDB.16.0",
  "Microsoft.ACE.OLEDB.12.0",
  "Microsoft.Jet.OLEDB.4.0"
)

$conn = $null
$lastError = $null
foreach ($provider in $providers) {
    $builder = "Provider=$provider;Data Source=$dbPath;"
    if ($dbPassword) { $builder += "Jet OLEDB:Database Password=$dbPassword;" }
    if ($dbUser) { $builder += "User ID=$dbUser;" }
    try {
        $conn = New-Object System.Data.OleDb.OleDbConnection($builder)
        $conn.Open()
        Write-Output "Provider: $provider"
        Write-Output "File: $dbPath"
        break
    } catch {
        $lastError = $_.Exception.Message
        if ($conn) { $conn.Dispose(); $conn = $null }
    }
}

if (-not $conn) {
    Write-Error "Could not open database. Last error: $lastError"
    Write-Error "You may need Microsoft Access Database Engine 2016 Redistributable (ACE OLEDB)."
    exit 1
}

try {
    $schema = $conn.GetOleDbSchemaTable(
        [System.Data.OleDb.OleDbSchemaGuid]::Tables,
        @($null, $null, $null, "TABLE")
    )
    $tables = $schema.Rows |
        ForEach-Object { $_.TABLE_NAME } |
        Where-Object { $_ -notlike "MSys*" -and $_ -notlike "~*" } |
        Sort-Object

    Write-Output "Tables ($($tables.Count)):"
    foreach ($table in $tables) {
        try {
            $cmd = $conn.CreateCommand()
            $cmd.CommandText = "SELECT COUNT(*) FROM [$table]"
            $count = $cmd.ExecuteScalar()
            Write-Output "  - $table ($count rows)"
        } catch {
            Write-Output "  - $table (row count unavailable)"
        }
    }
} finally {
    $conn.Close()
    $conn.Dispose()
}
