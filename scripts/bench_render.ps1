# Uji beban render lookdev unified3d di GPU lokal. Jalankan dari folder repo:
#   powershell -ExecutionPolicy Bypass -File scripts\bench_render.ps1
param([int]$Concurrency = 2)

$total = 3843
$segments = @(
  @{ Name = "kereta-pov";  From = 3532; To = 3625 },
  @{ Name = "papan-retak"; From = 2208; To = 2345 },
  @{ Name = "radio-malam"; From = 3183; To = 3302 }
)

foreach ($s in $segments) {
  $frames = $s.To - $s.From + 1
  $t = Measure-Command {
    npx remotion render src/index.ts Eps03HujanDuaTahun "out/bench-$($s.Name).mp4" --gl=angle --concurrency=$Concurrency --frames="$($s.From)-$($s.To)" | Out-Host
  }
  if ($LASTEXITCODE -ne 0) { Write-Error "Render $($s.Name) gagal"; exit 1 }
  $per = $t.TotalSeconds / $frames
  "{0}: {1:N2} detik/frame (termasuk bundling), perkiraan video penuh maks. {2:N0} menit" -f $s.Name, $per, ($per * $total / 60)
}
