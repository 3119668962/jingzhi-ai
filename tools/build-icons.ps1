# 竞智AI 3.0 图标生成脚本（纯 PowerShell + System.Drawing）
# 输入：build/icon-source.png（1536x1536 原图，四周白色外角）
# 输出：build/icon.png / icon.ico / icon-16..256.png、electron/assets/*、public/icon.png、src/assets/icon.png
$ErrorActionPreference = 'Stop'
Add-Type -AssemblyName System.Drawing

$root = Split-Path -Parent $PSScriptRoot
$sourcePath = Join-Path $root 'build\icon-source.png'
$smooth = [System.Drawing.Drawing2D.SmoothingMode]::AntiAlias
$interp = [System.Drawing.Drawing2D.InterpolationMode]::HighQualityBicubic
$pixel = [System.Drawing.Drawing2D.PixelOffsetMode]::HighQuality
$pngFormat = [System.Drawing.Imaging.ImageFormat]::Png

function New-RoundedPath {
    param([double]$x, [double]$y, [double]$w, [double]$h, [double]$r)
    $p = [System.Drawing.Drawing2D.GraphicsPath]::new()
    $d = [float]($r * 2)
    $x = [float]$x; $y = [float]$y; $w = [float]$w; $h = [float]$h
    $p.AddArc($x, $y, $d, $d, 180, 90)
    $p.AddArc($x + $w - $d, $y, $d, $d, 270, 90)
    $p.AddArc($x + $w - $d, $y + $h - $d, $d, $d, 0, 90)
    $p.AddArc($x, $y + $h - $d, $d, $d, 90, 90)
    $p.CloseFigure()
    return $p
}

function New-IconBitmap {
    param([System.Drawing.Bitmap]$Source, [int]$Size, [double]$Zoom = 1.0)
    $bmp = [System.Drawing.Bitmap]::new($Size, $Size, [System.Drawing.Imaging.PixelFormat]::Format32bppArgb)
    $g = [System.Drawing.Graphics]::FromImage($bmp)
    $g.SmoothingMode = $smooth
    $g.InterpolationMode = $interp
    $g.PixelOffsetMode = $pixel
    $g.Clear([System.Drawing.Color]::Transparent)
    $drawSize = $Size * $Zoom
    $offset = ($Size - $drawSize) / 2.0
    $radius = $drawSize * 0.225
    $clip = New-RoundedPath $offset $offset ($drawSize - 1) ($drawSize - 1) $radius
    $g.SetClip($clip)
    $rect = [System.Drawing.RectangleF]::new([float]$offset, [float]$offset, [float]$drawSize, [float]$drawSize)
    $g.DrawImage($Source, $rect)
    $g.Dispose()
    $clip.Dispose()
    return $bmp
}

$src = [System.Drawing.Bitmap]::new($sourcePath)
$master = New-IconBitmap -Source $src -Size $src.Width -Zoom 1.0
$master.Save((Join-Path $root 'build\icon.png'), $pngFormat)

$sizes = @(16, 20, 24, 32, 40, 48, 64, 128, 256)
$pngPayload = @()
foreach ($s in $sizes) {
    $zoom = if ($s -le 24) { 1.16 } elseif ($s -le 48) { 1.08 } else { 1.0 }
    $bmp = New-IconBitmap -Source $master -Size $s -Zoom $zoom
    $ms = [System.IO.MemoryStream]::new()
    $bmp.Save($ms, $pngFormat)
    $pngPayload += ,$ms.ToArray()
    $ms.Dispose()
    if ($s -in @(32, 64, 256)) { $bmp.Save((Join-Path $root "build\icon-$s.png"), $pngFormat) }
    if ($s -eq 64) { $bmp.Save((Join-Path $root 'public\icon.png'), $pngFormat) }
    if ($s -eq 256) {
        $bmp.Save((Join-Path $root 'src\assets\icon.png'), $pngFormat)
        $bmp.Save((Join-Path $root 'electron\assets\icon.png'), $pngFormat)
    }
    $bmp.Dispose()
}

# 打包 ICO（内部使用 PNG 压缩数据，兼容 Windows Vista 及以上）
$icoPath = Join-Path $root 'build\icon.ico'
$fs = [System.IO.File]::Create($icoPath)
$bw = [System.IO.BinaryWriter]::new($fs)
$bw.Write([int16]0)
$bw.Write([int16]1)
$bw.Write([int16]$sizes.Count)
$offset = 6 + 16 * $sizes.Count
for ($i = 0; $i -lt $sizes.Count; $i++) {
    $s = $sizes[$i]
    $dim = if ($s -ge 256) { 0 } else { $s }
    $bw.Write([byte]$dim)
    $bw.Write([byte]$dim)
    $bw.Write([byte]0)
    $bw.Write([byte]0)
    $bw.Write([int16]1)
    $bw.Write([int16]32)
    $bw.Write([int]$pngPayload[$i].Length)
    $bw.Write([int]$offset)
    $offset += $pngPayload[$i].Length
}
foreach ($payload in $pngPayload) { $bw.Write($payload) }
$bw.Flush(); $bw.Dispose(); $fs.Dispose()

Copy-Item -LiteralPath $icoPath -Destination (Join-Path $root 'electron\assets\icon.ico') -Force
$hero = New-IconBitmap -Source $master -Size 512
$hero.Save((Join-Path $root 'build\icon-512.png'), $pngFormat)
$hero.Dispose()
$master.Dispose()
$src.Dispose()

Get-ChildItem -LiteralPath (Join-Path $root 'build') | Select-Object Name, Length | Format-Table -AutoSize | Out-String -Width 120
Get-ChildItem -LiteralPath (Join-Path $root 'electron\assets') | Select-Object Name, Length | Format-Table -AutoSize | Out-String -Width 120
