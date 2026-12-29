@echo off
setlocal
set "MC_SELF=%~f0"
powershell -NoProfile -ExecutionPolicy Bypass -Command "$t=[IO.File]::ReadAllText($env:MC_SELF); $m='#==='+'PS==='; Invoke-Expression $t.Substring($t.IndexOf($m)+$m.Length)"
echo.
echo Finished. Take a photo of this window and send it to Claude.
pause
exit /b
#===PS===
$ledgerCode = @'
<#  Raffi - client accounts and invoice history (READ-ONLY).
    .\ClientLedger.ps1 -Check    # reads and compares only. Nothing leaves this PC.
    .\ClientLedger.ps1 -Send     # sends new and changed records to the shop's private Raffi admin.
    Only SELECT queries run here. Supplier balances and movements are read; purchase invoice items and cost prices are not. #>
param([switch]$Check, [switch]$Send, [string]$Config = 'config.json')
$ErrorActionPreference = 'Stop'
$here = Split-Path -Parent $MyInvocation.MyCommand.Path
$logDir = Join-Path $here 'logs'; New-Item -ItemType Directory -Force -Path $logDir | Out-Null
$logFile = Join-Path $logDir 'ledger.log'
$inv = [Globalization.CultureInfo]::InvariantCulture
function Log($m, $c = 'Gray') { $l = (Get-Date).ToString('yyyy-MM-dd HH:mm:ss', $inv) + '  ' + $m; Add-Content -Path $logFile -Value $l -Encoding UTF8; Write-Host $l -ForegroundColor $c }
$base = 'Server=.;Integrated Security=SSPI;Encrypt=False;TrustServerCertificate=True;Connect Timeout=15;Database='
function Read-Rows($db, $sql, [scriptblock]$each) {
  $cn = New-Object System.Data.SqlClient.SqlConnection ($base + $db)
  try {
    $cn.Open(); $cmd = $cn.CreateCommand(); $cmd.CommandTimeout = 180
    $cmd.CommandText = 'SET NOCOUNT ON; SET TRANSACTION ISOLATION LEVEL READ UNCOMMITTED; ' + $sql
    $rd = $cmd.ExecuteReader(); while ($rd.Read()) { & $each $rd }; $rd.Close()
  } finally { $cn.Close() }
}
function T($v) { if ($null -eq $v -or $v -is [DBNull]) { return '' } return ([string]$v).Trim() }
function N($v) { if ($null -eq $v -or $v -is [DBNull]) { return 0.0 } return [math]::Round([double]$v, 4) }
function D($v) { if ($null -eq $v -or $v -is [DBNull]) { return '' } return ([datetime]$v).ToString('yyyy-MM-ddTHH:mm:ss', $inv) }
$md5 = [Security.Cryptography.MD5]::Create()
function Sig($o) { return [Convert]::ToBase64String($md5.ComputeHash([Text.Encoding]::UTF8.GetBytes((ConvertTo-Json $o -Depth 4 -Compress)))) }

# the two newest years: around New Year, invoices can still be added or corrected in the old one
function Get-Books {
  $script:allDb = @()
  Read-Rows 'master' "SELECT name FROM sys.databases WHERE database_id > 4 AND state = 0 ORDER BY name" { param($r) $script:allDb += [string]$r['name'] }
  return @($script:allDb | Where-Object { $_ -match '^Data20\d\d$' } | Sort-Object -Descending | Select-Object -First 2 | Sort-Object)
}
function Get-Ledger {
  $client = "CAST({0}.MasterAccountID AS varchar(20)) LIKE '411%'"
  # 411 = clients, 40 = suppliers (accounts and movements only)
  $party = "(CAST({0}.MasterAccountID AS varchar(20)) LIKE '411%' OR CAST({0}.MasterAccountID AS varchar(20)) LIKE '40%')"
  $acc = [ordered]@{}; $invs = [ordered]@{}; $ents = [ordered]@{}
  Read-Rows $script:book ("SELECT a.MasterAccountID, a.MasterAccountName, a.Cel1, a.Cel2, a.Tel1, a.Tel2, a.Adresse, a.BalanceAccountUSD FROM dbo.VMasterAccount a WHERE " + ($party -f 'a')) { param($r)
    $ph = @((T $r['Cel1']), (T $r['Cel2']), (T $r['Tel1']), (T $r['Tel2'])) | Where-Object { $_ } | Select-Object -Unique
    $id = T $r['MasterAccountID']
    $acc["a:$id"] = [ordered]@{ id = $id; name = T $r['MasterAccountName']; phone = (@($ph) -join ' / '); address = T $r['Adresse']; balance = N $r['BalanceAccountUSD']; last_invoice = ''; last_payment = '' } }
  # money is stored in the account's own currency: 1 = LBP, 2 = USD
  Read-Rows $script:book ("SELECT i.InvoiceID, i.InvoiceType, k.JournalTypeName, i.InvoiceNumber, i.InvoiceDate, i.MasterAccountID, m.MasterAccountName, m.CurrencyID, i.CurrencyRate, i.ValueBrut, i.DiscompteValue, i.DiscomptePerc, i.ValueTVA, i.ValueTotal, i.InvoiceRemarks FROM dbo.Invoice i LEFT JOIN dbo.JournalKind k ON k.JournalType = i.InvoiceType LEFT JOIN dbo.MasterAccount m ON m.MasterAccountID = i.MasterAccountID WHERE i.InvoiceDate IS NOT NULL AND (" + ($client -f 'i') + " OR i.InvoiceType = 'B')") { param($r)
    $f = 1.0; if ((T $r['CurrencyID']) -eq '1' -and (N $r['CurrencyRate']) -gt 0) { $f = 1.0 / (N $r['CurrencyRate']) }
    $key = 'i:' + (T $r['InvoiceType']) + ':' + (T $r['InvoiceID'])
    $invs[$key] = [ordered]@{ type = T $r['InvoiceType']; id = [int]$r['InvoiceID']; type_name = T $r['JournalTypeName']; number = T $r['InvoiceNumber']; date = D $r['InvoiceDate']; account = T $r['MasterAccountID']; client = T $r['MasterAccountName']
      subtotal = [math]::Round((N $r['ValueBrut']) * $f, 4); discount = [math]::Round(((N $r['DiscompteValue'])) * $f, 4); vat = [math]::Round((N $r['ValueTVA']) * $f, 4); total = [math]::Round((N $r['ValueTotal']) * $f, 4); rate = N $r['CurrencyRate']; remarks = T $r['InvoiceRemarks']; lines = New-Object System.Collections.ArrayList; f = $f } }
  Read-Rows $script:book "SELECT d.InvoiceID, d.InvoiceType, d.QtyIn, d.QtyOut, d.Price, d.Discompte, d.TotalRow, d.DetailItemName, n.ItemName, n.UnitFileName, u.BarcodeUnitFileName FROM dbo.InvoiceDetail d OUTER APPLY (SELECT TOP 1 v.ItemName, v.UnitFileName FROM dbo.VItemFile v WHERE v.ItemID = d.ItemID) n OUTER APPLY (SELECT TOP 1 x.BarcodeUnitFileName FROM dbo.ItemUnitFile x WHERE x.ItemUnitFileID = d.ItemUnitFileID) u ORDER BY d.InvoiceType, d.InvoiceID, d.RowNB" { param($r)
    $o = $invs['i:' + (T $r['InvoiceType']) + ':' + (T $r['InvoiceID'])]; if ($null -eq $o) { return }
    $nm = T $r['DetailItemName']; if (-not $nm) { $nm = T $r['ItemName'] }; $un = T $r['BarcodeUnitFileName']; if (-not $un) { $un = T $r['UnitFileName'] }
    [void]$o.lines.Add([ordered]@{ n = $nm; u = $un; q = [math]::Abs((N $r['QtyOut']) - (N $r['QtyIn'])); p = [math]::Round((N $r['Price']) * $o.f, 4); d = N $r['Discompte']; t = [math]::Round((N $r['TotalRow']) * $o.f, 4) }) }
  foreach ($o in $invs.Values) { $o.Remove('f'); $a = $acc['a:' + $o.account]; if ($a -and $o.type -eq 'B' -and $o.date -gt $a.last_invoice) { $a.last_invoice = $o.date } }
  Read-Rows $script:book ("SELECT j.RowNB, j.JournalID, j.JournalType, k.JournalTypeName, j.JournalDate, j.JournalDesc, j.DebitAmountUSD, j.CreditAmountUSD, j.MasterAccountID FROM dbo.JournalDetail j LEFT JOIN dbo.JournalKind k ON k.JournalType = j.JournalType WHERE j.JournalDate IS NOT NULL AND " + ($party -f 'j')) { param($r)
    $key = 'e:' + (T $r['JournalType']) + ':' + (T $r['JournalID']) + ':' + (T $r['RowNB'])
    $e = [ordered]@{ type = T $r['JournalType']; id = [int]$r['JournalID']; row = [int]$r['RowNB']; type_name = T $r['JournalTypeName']; date = D $r['JournalDate']; desc = T $r['JournalDesc']; debit = N $r['DebitAmountUSD']; credit = N $r['CreditAmountUSD']; account = T $r['MasterAccountID'] }
    $ents[$key] = $e; $a = $acc['a:' + $e.account]
    if ($a -and $e.account.StartsWith('40')) {
      if ($e.type -eq 'A') { if ($e.date -gt $a.last_invoice) { $a.last_invoice = $e.date } }
      elseif ($e.debit -gt 0 -and ($e.type -eq 'PV' -or $e.type -eq 'JV') -and $e.date -gt $a.last_payment) { $a.last_payment = $e.date }
    } elseif ($a -and $e.credit -gt 0 -and -not $invs.Contains('i:' + $e.type + ':' + $e.id) -and $e.date -gt $a.last_payment) { $a.last_payment = $e.date } }
  return @{ acc = $acc; inv = $invs; ent = $ents }
}
function Post($body) {
  $bytes = [Text.Encoding]::UTF8.GetBytes(($body | ConvertTo-Json -Depth 7 -Compress))
  $url = ([string]$cfg.endpoint) -replace 'mc-pos-connector$', 'mc-ledger-sync'
  try { return Invoke-RestMethod -Uri $url -Method Post -Headers @{ 'x-connector-key' = $cfg.connectorKey; 'apikey' = $cfg.apikey } -ContentType 'application/json; charset=utf-8' -Body $bytes -TimeoutSec 120 }
  catch { $d = ''; if ($_.ErrorDetails) { $d = $_.ErrorDetails.Message }; throw ('Send failed: ' + $_.Exception.Message + ' ' + $d) }
}
try {
  $books = @(Get-Books)
  Log ('Databases: ' + ($script:allDb -join ', '))
  if ($books.Count -eq 0) { throw 'The AntiSoft database was not found on this PC.' }
  if ($Send) {
    $cp = $Config; if (-not [IO.Path]::IsPathRooted($cp)) { $cp = Join-Path $here $cp }
    $cfg = Get-Content $cp -Raw -Encoding UTF8 | ConvertFrom-Json
  }
  $current = $null; $failed = 0
  foreach ($bk in $books) { try {
  $script:book = $bk
  $ledger = Get-Ledger
  $sales = @($ledger.inv.Values | Where-Object { $_.type -eq 'B' }).Count
  Log ("$($script:book): $($ledger.acc.Count) accounts, $($ledger.inv.Count) invoices, $($ledger.ent.Count) account movements")
  $stateFile = Join-Path $logDir ('ledger-' + $script:book + '.state')
  if ($ledger.acc.Count -eq 0) { if (Test-Path $stateFile) { throw 'No clients were read. Stopped, so nothing is removed online.' }; Log '  empty, skipped'; continue }
  if (-not $Send) {
    $sum = @{}; foreach ($e in $ledger.ent.Values) { $sum[$e.account] = [double]$sum[$e.account] + $e.debit - $e.credit }
    $diff = @($ledger.acc.Values | Where-Object { [math]::Abs($_.balance - [double]$sum[$_.id]) -gt 0.05 })
    $lineDiff = @($ledger.inv.Values | Where-Object { $s = 0.0; foreach ($x in $_.lines) { $s += $x.t }; [math]::Abs($s - $_.subtotal) -gt 0.05 })
    $jd = @{}; foreach ($e in $ledger.ent.Values) { $kk = 'i:' + $e.type + ':' + $e.id; $jd[$kk] = [double]$jd[$kk] + $e.debit - $e.credit }
    $totDiff = @($ledger.inv.Keys | Where-Object { $jd.ContainsKey($_) -and [math]::Abs([math]::Abs($jd[$_]) - [math]::Abs($ledger.inv[$_].total)) -gt 0.05 })
    Log ("Balance differs from its movements: $($diff.Count) client(s)")
    Log ("Invoice total differs from the client account: $($totDiff.Count) invoice(s)")
    Log ("Invoice lines differ from the invoice subtotal: $($lineDiff.Count) invoice(s)")
    $ledger.inv.Values | Group-Object { $_.type + ' ' + $_.type_name } | ForEach-Object { Log ("  invoice type $($_.Name): $($_.Count)") }
    $ledger.ent.Values | Group-Object { $_.type + ' ' + $_.type_name } | ForEach-Object { Log ("  movement type $($_.Name): $($_.Count)") }
    Log 'CHECK ONLY: nothing was sent.' 'Green'; continue
  }
  $old = @{}
  if (Test-Path $stateFile) { foreach ($line in [IO.File]::ReadAllLines($stateFile)) { $p = $line.Split("`t"); if ($p.Count -eq 2) { $old[$p[0]] = $p[1] } } }
  $full = $old.Count -eq 0; $run = [guid]::NewGuid().ToString('N'); $new = @{}; $sent = 0
  foreach ($part in @(@('accounts', $ledger.acc, 500), @('invoices', $ledger.inv, 250), @('entries', $ledger.ent, 1000))) {
    $buf = New-Object System.Collections.ArrayList
    foreach ($key in $part[1].Keys) { $o = $part[1][$key]; $s = Sig $o; $new[$key] = $s; if ($old[$key] -cne $s) { [void]$buf.Add($o) } }
    for ($i = 0; $i -lt $buf.Count; $i += $part[2]) { $n = [math]::Min($part[2], $buf.Count - $i); [void](Post @{ action = 'push'; book = $script:book; run_id = $run; $part[0] = @($buf.GetRange($i, $n)) }); $sent += $n }
  }
  $gone = @($old.Keys | Where-Object { -not $new.ContainsKey($_) } | ForEach-Object { @{ key = $_ } })
  if ($gone.Count -gt 200 -and $gone.Count -gt $old.Count * 0.2) { throw "$($gone.Count) records disappeared at once. Stopped, so nothing is removed online." }
  for ($i = 0; $i -lt $gone.Count; $i += 100) { [void](Post @{ action = 'push'; book = $script:book; run_id = $run; removed = @($gone[$i..([math]::Min($i + 100, $gone.Count) - 1)]) }) }
  $fin = @{ action = 'finish'; book = $script:book; run_id = $run; full = $full; counts = @{ clients = $ledger.acc.Count; invoices = $ledger.inv.Count; movements = $ledger.ent.Count } }
  [void](Post $fin)
  # the page opens on the newest year that already has sales
  if ($null -eq $current -or $sales -gt 0) { $fin.full = $false; $current = $fin }
  [IO.File]::WriteAllLines($stateFile, [string[]]@($new.Keys | ForEach-Object { $_ + "`t" + $new[$_] }))
  Log ("SENT $sent changed record(s), removed $($gone.Count)") 'Green'
  } catch { $failed++; Log ("ERROR in ${bk}: " + $_.Exception.Message) 'Red' } }
  if ($current) { [void](Post $current); if ($Send) { Log ('Current year: ' + $current.book) } }
  if ($failed) { exit 1 }; exit 0
} catch { Log ('ERROR: ' + $_.Exception.Message) 'Red'; exit 1 }
'@
$ErrorActionPreference = 'Stop'
try {
  $name = 'MyCatalogue POS Sync'; $dir = ''
  $task = Get-ScheduledTask -TaskName $name -ErrorAction SilentlyContinue
  if ($task) {
    $line = (@($task.Actions | ForEach-Object { [string]$_.Execute + ' ' + [string]$_.Arguments }) -join ' ')
    if ($line -match '([A-Za-z]:\\[^"]*?)\\Run-Hidden\.vbs') { $dir = $Matches[1] }
    $info = Get-ScheduledTaskInfo -TaskName $name
    Write-Host "Products sync task: $($task.State), last run $($info.LastRunTime), result $($info.LastTaskResult)"
  } else { Write-Host 'Products sync task: not found on this PC' -ForegroundColor Yellow }
  if (-not $dir -or -not (Test-Path (Join-Path $dir 'config.json'))) {
    Write-Host 'Looking for the connector folder...'
    $roots = @('C:\MyCatalogueAgent', "$env:USERPROFILE\Desktop", "$env:USERPROFILE\Documents", "$env:USERPROFILE\Downloads", "$env:USERPROFILE\OneDrive", 'D:\', 'C:\') | Where-Object { Test-Path $_ }
    foreach ($r in $roots) {
      $depth = 5; if ($r -match '^[A-Z]:\\$') { $depth = 2 }
      $hit = Get-ChildItem -Path $r -Filter 'MyCatalogueAgent.ps1' -Recurse -Depth $depth -ErrorAction SilentlyContinue | Where-Object { $c = Join-Path $_.DirectoryName 'config.json'; (Test-Path $c) -and ((Get-Content $c -Raw) -match 'mcpos_[a-f0-9]{48}') } | Sort-Object LastWriteTime -Descending | Select-Object -First 1
      if ($hit) { $dir = $hit.DirectoryName; break }
    }
  }
  if (-not $dir) { throw 'The Raffi connector folder (with config.json) was not found on this PC. Nothing was sent.' }
  Write-Host "Connector folder: $dir"
  $target = Join-Path $dir 'ClientLedger.ps1'
  [IO.File]::WriteAllText($target, $ledgerCode)
  & powershell -NoProfile -ExecutionPolicy Bypass -File $target -Send
  if ($LASTEXITCODE -ne 0) { throw 'The first send did not finish. No automatic update was created.' }
  $vbs = Join-Path $dir 'Run-Clients-Hidden.vbs'
  $q = [string][char]34
  [IO.File]::WriteAllText($vbs, "Set sh = CreateObject(${q}WScript.Shell${q})`r`nd = CreateObject(${q}Scripting.FileSystemObject${q}).GetParentFolderName(WScript.ScriptFullName)`r`nsh.Run ${q}powershell -NoProfile -ExecutionPolicy Bypass -WindowStyle Hidden -File ${q}${q}${q} & d & ${q}\ClientLedger.ps1${q}${q} -Send${q}, 0, False`r`n")
  $act = New-ScheduledTaskAction -Execute 'wscript.exe' -Argument ($q + $vbs + $q)
  $trg = New-ScheduledTaskTrigger -Once -At (Get-Date).AddMinutes(15) -RepetitionInterval (New-TimeSpan -Minutes 15) -RepetitionDuration (New-TimeSpan -Days 3650)
  $set = New-ScheduledTaskSettingsSet -StartWhenAvailable -AllowStartIfOnBatteries -DontStopIfGoingOnBatteries -ExecutionTimeLimit (New-TimeSpan -Minutes 30)
  [void](Register-ScheduledTask -TaskName 'Raffi Clients Sync' -Action $act -Trigger $trg -Settings $set -Force)
  Write-Host ''; Write-Host 'DONE. Clients and invoices are online and will update every 15 minutes.' -ForegroundColor Green
} catch { Write-Host ''; Write-Host ('PROBLEM: ' + $_.Exception.Message) -ForegroundColor Red }
