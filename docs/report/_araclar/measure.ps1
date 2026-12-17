# Word ile ölçüm (build_final.py çağırır): başlık ve şekil/tablo başlıklarının sayfa numaraları,
# sayfa sınırını aşan kod tabloları, toplam sayfa. -Pdf verilirse PDF de alır. Çıktı: JSON (stdout).
param([Parameter(Mandatory = $true)][string]$Path, [string]$Pdf)
$ErrorActionPreference = 'Stop'
[Console]::OutputEncoding = [System.Text.Encoding]::UTF8

$pattern = '^(\d+(\.\d+)*\. |Table [0-9A-Z]+\.\d+\. |Figure [0-9A-Z]+\.\d+\. |Appendix [A-C]: |PROJECT ABSTRACT$|CONTENTS$|ABBREVIATIONS AND SYMBOLS$|LIST OF TABLES$|LIST OF FIGURES$|ACKNOWLEDGEMENTS$|REFERENCES$|ABOUT THE AUTHORS AND AUTHOR CONTRIBUTIONS$|APPENDICES$)'
$word = New-Object -ComObject Word.Application
$word.Visible = $false
$word.DisplayAlerts = 0
try {
    $doc = $word.Documents.Open((Resolve-Path $Path).Path, $false, $true, $false)
    $doc.Repaginate()
    $paras = New-Object System.Collections.ArrayList
    foreach ($p in $doc.Paragraphs) {
        $t = $p.Range.Text.Trim()
        if ($t.Length -gt 0 -and $t.Length -lt 220 -and $t -match $pattern) {
            if (-not $p.Range.Information(12)) {
                [void]$paras.Add(@{ t = $t; p = $p.Range.Information(1); s = $p.Range.Sections.Item(1).Index })
            }
        }
    }
    $code = New-Object System.Collections.ArrayList
    foreach ($tb in $doc.Tables) {
        $title = $tb.Title
        # yan yana iki şekil (figpair): hücrelerdeki şekil başlıklarının sayfası da ölçülür
        if ($title -eq 'figpair') {
            foreach ($p in $tb.Range.Paragraphs) {
                $t = ($p.Range.Text -replace '\x07', '').Trim()
                if ($t.Length -gt 0 -and $t.Length -lt 220 -and $t -match $pattern) {
                    [void]$paras.Add(@{ t = $t; p = $p.Range.Information(1); s = $p.Range.Sections.Item(1).Index })
                }
            }
            continue
        }
        if ($title -notlike 'code:*') { continue }
        $ps = $tb.Range.Paragraphs
        $n = $ps.Count
        $sp = $ps.Item(1).Range.Information(3)
        $ep = $ps.Item($n).Range.Information(3)
        $first = $null
        if ($ep -gt $sp) {
            $lo = 1; $hi = $n
            while ($lo -lt $hi) {
                $mid = [int][Math]::Floor(($lo + $hi) / 2)
                if ($ps.Item($mid).Range.Information(3) -gt $sp) { $hi = $mid } else { $lo = $mid + 1 }
            }
            $first = $lo
        }
        [void]$code.Add(@{ title = $title; n = $n; firstNext = $first })
    }
    $total = $doc.ComputeStatistics(2)
    $bodyPages = $doc.Paragraphs.Last.Range.Information(1)
    if ($Pdf) { $doc.ExportAsFixedFormat($Pdf, 17) }
    $doc.Close(0)
    @{ paras = $paras; code = $code; total = $total; bodyPages = $bodyPages } | ConvertTo-Json -Depth 5 -Compress
}
finally {
    $word.Quit()
    [void][System.Runtime.InteropServices.Marshal]::ReleaseComObject($word)
}
