# Empacota sprites Top-Down 3/4 de pacotes locais em assets/tilesets/topdown-atlas.png
# e gera assets/tilesets/topdown-atlas-map.json para o Pixel Office.
$ErrorActionPreference = 'Stop'

Add-Type -AssemblyName System.Drawing
Add-Type -AssemblyName System.IO.Compression.FileSystem

$rootDir = Split-Path -Parent $PSScriptRoot
$outDir = Join-Path $rootDir 'assets\tilesets'
$outPng = Join-Path $outDir 'topdown-atlas.png'
$outMap = Join-Path $outDir 'topdown-atlas-map.json'
$dlDir = Join-Path $env:USERPROFILE 'Downloads'

$officeZipPath = Join-Path $dlDir 'modern-office-tileset-16x16-free-sample.zip'
$limezuZipPath = Join-Path $dlDir 'Modern_Interiors_Free_v2.2.zip'
$foodZipPath   = Join-Path $dlDir 'Ghostpixxells_pixelfood.zip'
$carsZipPath   = Join-Path $dlDir 'Carset Collection.zip'
$cozyZipPath   = Join-Path $dlDir 'cozy-town-free.zip'
$kenneyZipPath = Join-Path $dlDir 'kenney_roguelike-modern-city.zip'

foreach ($zp in @($officeZipPath, $limezuZipPath, $foodZipPath, $carsZipPath, $cozyZipPath, $kenneyZipPath)) {
  if (-not [System.IO.File]::Exists($zp)) {
    throw "Pacote obrigatorio nao encontrado: $zp"
  }
}

New-Item -ItemType Directory -Force -Path $outDir | Out-Null

$atlasW = 384
$atlasH = 384
$atlas = New-Object System.Drawing.Bitmap($atlasW, $atlasH, [System.Drawing.Imaging.PixelFormat]::Format32bppArgb)
$g = [System.Drawing.Graphics]::FromImage($atlas)
$g.Clear([System.Drawing.Color]::Transparent)
$g.InterpolationMode = [System.Drawing.Drawing2D.InterpolationMode]::NearestNeighbor
$g.PixelOffsetMode = [System.Drawing.Drawing2D.PixelOffsetMode]::Half
$g.SmoothingMode = [System.Drawing.Drawing2D.SmoothingMode]::None
$g.CompositingMode = [System.Drawing.Drawing2D.CompositingMode]::SourceOver

$map = [ordered]@{}

function Open-ZipEntryBitmap([System.IO.Compression.ZipArchive]$zip, [string]$entryPattern) {
  $entry = $zip.Entries | Where-Object {
    $_.FullName -eq $entryPattern -or $_.FullName -like "*/$entryPattern"
  } | Select-Object -First 1
  if (-not $entry) {
    throw "Entrada nao encontrada no ZIP: $entryPattern"
  }
  $stream = $entry.Open()
  try {
    $ms = New-Object System.IO.MemoryStream
    $stream.CopyTo($ms)
    $ms.Position = 0
    return (New-Object System.Drawing.Bitmap($ms))
  } finally {
    $stream.Dispose()
  }
}

function Add-RegionToAtlas([string]$key, [System.Drawing.Bitmap]$src, [int]$sx, [int]$sy, [int]$sw, [int]$sh, [int]$dx, [int]$dy) {
  $dstRect = New-Object System.Drawing.Rectangle($dx, $dy, $sw, $sh)
  $srcRect = New-Object System.Drawing.Rectangle($sx, $sy, $sw, $sh)
  $g.DrawImage($src, $dstRect, $srcRect, [System.Drawing.GraphicsUnit]::Pixel)
  $map[$key] = [ordered]@{ x = $dx; y = $dy; w = $sw; h = $sh }
}

function Copy-Slice([System.Drawing.Bitmap]$src, [int]$sx, [int]$sy, [int]$sw, [int]$sh, [int]$dx, [int]$dy) {
  $dstRect = New-Object System.Drawing.Rectangle($dx, $dy, $sw, $sh)
  $srcRect = New-Object System.Drawing.Rectangle($sx, $sy, $sw, $sh)
  $g.DrawImage($src, $dstRect, $srcRect, [System.Drawing.GraphicsUnit]::Pixel)
}

$officeZip = [System.IO.Compression.ZipFile]::OpenRead($officeZipPath)
$limezuZip = [System.IO.Compression.ZipFile]::OpenRead($limezuZipPath)
$foodZip   = [System.IO.Compression.ZipFile]::OpenRead($foodZipPath)
$carsZip   = [System.IO.Compression.ZipFile]::OpenRead($carsZipPath)
$cozyZip   = [System.IO.Compression.ZipFile]::OpenRead($cozyZipPath)
$kenneyZip = [System.IO.Compression.ZipFile]::OpenRead($kenneyZipPath)

try {
  # Linha 0 (y = 0..16): tiles e itens pequenos 16x16 + mesa de centro 32x16
  $officeRow0 = @(
    @{ key = 'floor_wood';   entry = 'tiles/floor_wood.png';      x = 0;   y = 0; w = 16; h = 16 },
    @{ key = 'floor_carpet'; entry = 'tiles/floor_carpet.png';    x = 16;  y = 0; w = 16; h = 16 },
    @{ key = 'floor_tile';   entry = 'tiles/floor_tile.png';      x = 32;  y = 0; w = 16; h = 16 },
    @{ key = 'wall_lower';   entry = 'tiles/wall_lower.png';      x = 48;  y = 0; w = 16; h = 16 },
    @{ key = 'wall_cap_top'; entry = 'tiles/wall_cap_top.png';    x = 64;  y = 0; w = 16; h = 16 },
    @{ key = 'plant_small';  entry = 'objects/plant_small.png';   x = 80;  y = 0; w = 16; h = 16 },
    @{ key = 'printer';      entry = 'objects/printer.png';       x = 96;  y = 0; w = 16; h = 16 },
    @{ key = 'clock';        entry = 'objects/clock.png';         x = 112; y = 0; w = 16; h = 16 },
    @{ key = 'trash_bin';    entry = 'objects/trash_bin.png';     x = 128; y = 0; w = 16; h = 16 },
    @{ key = 'mug';          entry = 'objects/mug.png';           x = 144; y = 0; w = 16; h = 16 },
    @{ key = 'laptop_open';  entry = 'objects/laptop_open.png';   x = 160; y = 0; w = 16; h = 16 },
    @{ key = 'coffee_table'; entry = 'objects/coffee_table.png';  x = 176; y = 0; w = 32; h = 16 }
  )

  # Linha 1 (y = 16..48): mobiliario 32px de altura
  $officeRow1 = @(
    @{ key = 'desk_monitor';    entry = 'objects/desk_monitor.png';      x = 0;   y = 16; w = 32; h = 32 },
    @{ key = 'desk';            entry = 'objects/desk.png';              x = 32;  y = 16; w = 32; h = 32 },
    @{ key = 'chair_up';        entry = 'objects/chair_office_up.png';   x = 64;  y = 16; w = 16; h = 32 },
    @{ key = 'chair_down';      entry = 'objects/chair_office_down.png'; x = 80;  y = 16; w = 16; h = 32 },
    @{ key = 'filing_cabinet';  entry = 'objects/filing_cabinet.png';    x = 96;  y = 16; w = 16; h = 32 },
    @{ key = 'plant_big';       entry = 'objects/plant_big.png';         x = 112; y = 16; w = 32; h = 32 },
    @{ key = 'water_dispenser'; entry = 'objects/water_dispenser.png';   x = 144; y = 16; w = 16; h = 32 },
    @{ key = 'whiteboard';      entry = 'objects/whiteboard.png';        x = 160; y = 16; w = 32; h = 32 },
    @{ key = 'window';          entry = 'objects/window.png';            x = 192; y = 16; w = 32; h = 32 },
    @{ key = 'sofa';            entry = 'objects/sofa.png';              x = 224; y = 16; w = 48; h = 32 },
    @{ key = 'box_stack';       entry = 'objects/box_stack.png';         x = 272; y = 16; w = 16; h = 32 }
  )

  # Linha 2 (y = 48..96): pecas altas 48px
  $officeRow2 = @(
    @{ key = 'bookshelf'; entry = 'objects/bookshelf.png'; x = 0;  y = 48; w = 32; h = 48 },
    @{ key = 'door_wood'; entry = 'objects/door_wood.png'; x = 32; y = 48; w = 16; h = 48 }
  )

  foreach ($item in ($officeRow0 + $officeRow1 + $officeRow2)) {
    $bmp = Open-ZipEntryBitmap $officeZip $item.entry
    try {
      Add-RegionToAtlas $item.key $bmp 0 0 $item.w $item.h $item.x $item.y
    } finally {
      $bmp.Dispose()
    }
  }

  # Comida top-down 32x32 na Linha 2 (y = 48..80, x = 48..208)
  $foods = @(
    @{ key = 'food_donut';   entry = '35_donut_dish.png';         x = 48 },
    @{ key = 'food_burger';  entry = '16_burger_dish.png';        x = 80 },
    @{ key = 'food_cake';    entry = '31_chocolatecake_dish.png'; x = 112 },
    @{ key = 'food_cookies'; entry = '29_cookies_dish.png';       x = 144 },
    @{ key = 'food_pie';     entry = '06_apple_pie_dish.png';     x = 176 }
  )
  foreach ($f in $foods) {
    $bmp = Open-ZipEntryBitmap $foodZip $f.entry
    try {
      Add-RegionToAtlas $f.key $bmp 0 0 32 32 $f.x 48
    } finally {
      $bmp.Dispose()
    }
  }

  # Personagens LimeZu animados (idle 64x32 [R,U,L,D] + walk 128x32 [4 Right, 4 Left])
  $chars = @(
    @{ name = 'Adam';   key = 'adam';   dx = 0;   dy = 96 },
    @{ name = 'Amelia'; key = 'amelia'; dx = 192; dy = 96 },
    @{ name = 'Alex';   key = 'alex';   dx = 0;   dy = 128 },
    @{ name = 'Bob';    key = 'bob';    dx = 192; dy = 128 }
  )
  foreach ($ch in $chars) {
    $idleBmp = Open-ZipEntryBitmap $limezuZip ("Modern tiles_Free/Characters_free/" + $ch.name + "_idle_16x16.png")
    $runBmp  = Open-ZipEntryBitmap $limezuZip ("Modern tiles_Free/Characters_free/" + $ch.name + "_run_16x16.png")
    try {
      Add-RegionToAtlas ("char_" + $ch.key + "_idle") $idleBmp 0 0 64 32 $ch.dx $ch.dy
      # Tira walk combina 4 frames Right (x=0..64) + 4 frames Left (x=192..256)
      $walkKey = "char_" + $ch.key + "_walk"
      $walkX = $ch.dx + 64
      $g.DrawImage($runBmp, (New-Object System.Drawing.Rectangle($walkX, $ch.dy, 64, 32)), (New-Object System.Drawing.Rectangle(0, 0, 64, 32)), [System.Drawing.GraphicsUnit]::Pixel)
      $g.DrawImage($runBmp, (New-Object System.Drawing.Rectangle(($walkX + 64), $ch.dy, 64, 32)), (New-Object System.Drawing.Rectangle(192, 0, 64, 32)), [System.Drawing.GraphicsUnit]::Pixel)
      $map[$walkKey] = [ordered]@{ x = $walkX; y = $ch.dy; w = 128; h = 32 }
    } finally {
      $idleBmp.Dispose()
      $runBmp.Dispose()
    }
  }

  # Carros top-down (Carset Collection: 115x71 por frame; col 1 = frame central; row 1 y=71 Left, row 2 y=142 Right)
  # IMPORTANTE: aspas simples preservam '$ModernPlus' literal no PowerShell.
  $cars = @(
    @{ key = 'car_red';    entry = 'Carset Collection/Compact Vehicle 1/$ModernPlus Car - Compact Vehicle I Red.png';    dx = 0 },
    @{ key = 'car_blue';   entry = 'Carset Collection/Compact Vehicle 1/$ModernPlus Car - Compact Vehicle I Blue.png';   dx = 115 },
    @{ key = 'car_orange'; entry = 'Carset Collection/Compact Vehicle 1/$ModernPlus Car - Compact Vehicle I Orange.png'; dx = 230 }
  )
  foreach ($car in $cars) {
    $carBmp = Open-ZipEntryBitmap $carsZip $car.entry
    try {
      Add-RegionToAtlas ($car.key + '_l') $carBmp 115 71  115 71 $car.dx 176
      Add-RegionToAtlas ($car.key + '_r') $carBmp 115 142 115 71 $car.dx 256
    } finally {
      $carBmp.Dispose()
    }
  }

  # ---------------------------------------------------------------------------
  # Novos sprites Top-Down 3/4 de LimeZu Interiors, Cozy Town e Kenney Modern City
  # ---------------------------------------------------------------------------
  $limezuInteriors = Open-ZipEntryBitmap $limezuZip 'Modern tiles_Free/Interiors_free/16x16/Interiors_free_16x16.png'
  $kenneyPacked    = Open-ZipEntryBitmap $kenneyZip 'Tilemap/tilemap_packed.png'
  try {
    # Linha 0 extra (y = 0..16, x = 208..368): banco de corredor, floreira, tapete oval, mesa de patio, gato dormindo e almofadas
    $cozyRow0 = @(
      @{ key = 'bench';          entry = 'cozy-town-free/sprites/props/1x/bench-wood-down.png';        x = 208; y = 0; w = 32; h = 16 },
      @{ key = 'planter_pink';   entry = 'cozy-town-free/sprites/props/1x/planter-box-pink.png';       x = 240; y = 0; w = 32; h = 16 },
      @{ key = 'rug_round_teal'; entry = 'cozy-town-free/sprites/interiors/1x/rug-round-teal.png';     x = 272; y = 0; w = 32; h = 16 },
      @{ key = 'patio_table';    entry = 'cozy-town-free/sprites/props/1x/terrace-table.png';          x = 304; y = 0; w = 16; h = 16 },
      @{ key = 'cat_sleeping';   entry = 'cozy-town-free/sprites/interiors/1x/cat-sleeping-orange.png'; x = 320; y = 0; w = 16; h = 16 }
    )
    foreach ($ci in $cozyRow0) {
      $bmp = Open-ZipEntryBitmap $cozyZip $ci.entry
      try {
        Add-RegionToAtlas $ci.key $bmp 0 0 $ci.w $ci.h $ci.x $ci.y
      } finally {
        $bmp.Dispose()
      }
    }
    Add-RegionToAtlas 'cushions_triple' $limezuInteriors 176 1238 32 16 336 0

    # Linha 1 extra (y = 16..48, x = 288..384): maquina de venda/bebidas, banco estofado e guarda-sol vermelho
    Add-RegionToAtlas 'vending'         $limezuInteriors 64  288 32 32 288 16
    Add-RegionToAtlas 'bench_cushioned' $limezuInteriors 128 288 32 32 320 16
    $umbRed = Open-ZipEntryBitmap $cozyZip 'cozy-town-free/sprites/props/1x/patio-umbrella-red.png'
    try {
      Add-RegionToAtlas 'patio_umbrella_red' $umbRed 0 0 32 32 352 16
    } finally {
      $umbRed.Dispose()
    }

    # Linha 2 extra (y = 48..96, x = 208..384): 3 camas/daybeds Top-Down 3/4 (32x48), palmeira interna (32x48) e fonte (48x48)
    # bed_1 (32x48 em x=208, y=48): Daybed Azul-Ardosia com travesseiro perola e pes de madeira
    Copy-Slice $limezuInteriors 16  1157 16 12 208 48
    Copy-Slice $limezuInteriors 48  1157 16 12 224 48
    Copy-Slice $limezuInteriors 112 1191 32 10 208 60
    Copy-Slice $limezuInteriors 16  1169 16 11 208 70
    Copy-Slice $limezuInteriors 48  1169 16 11 224 70
    Copy-Slice $limezuInteriors 16  1169 16 15 208 81
    Copy-Slice $limezuInteriors 48  1169 16 15 224 81
    $map['bed_1'] = [ordered]@{ x = 208; y = 48; w = 32; h = 48 }

    # bed_2 (32x48 em x=240, y=48): Cama Indigo Real com friso dourado e travesseiro perola
    Copy-Slice $limezuInteriors 80  721  32 12 240 48
    Copy-Slice $limezuInteriors 112 1192 32 9  240 60
    Copy-Slice $limezuInteriors 80  741  32 27 240 69
    $map['bed_2'] = [ordered]@{ x = 240; y = 48; w = 32; h = 48 }

    # bed_3 (32x48 em x=272, y=48): Daybed Caramelo Acolchoada com travesseiro lavanda
    Copy-Slice $limezuInteriors 112 1158 32 11 272 48
    Copy-Slice $limezuInteriors 112 1191 32 10 272 59
    Copy-Slice $limezuInteriors 112 1169 32 12 272 69
    Copy-Slice $limezuInteriors 112 1169 32 15 272 81
    $map['bed_3'] = [ordered]@{ x = 272; y = 48; w = 32; h = 48 }

    Add-RegionToAtlas 'plant_palm' $limezuInteriors 208 704 32 48 304 48
    Add-RegionToAtlas 'fountain'   $kenneyPacked    416 64  48 48 336 48

    # Linha 5 (y = 336..384): guarda-sol menta, tapetes, vitrines de snacks, plantas e sofa de couro
    $cozyBottom = @(
      @{ key = 'patio_umbrella_mint'; entry = 'cozy-town-free/sprites/props/1x/patio-umbrella-mint.png';       x = 0;   y = 336; w = 32; h = 32 },
      @{ key = 'rug_terracotta';      entry = 'cozy-town-free/sprites/interiors/1x/rug-terracotta.png';        x = 32;  y = 336; w = 48; h = 32 },
      @{ key = 'pastry_case';         entry = 'cozy-town-free/sprites/interiors/1x/counter-case-pastries.png'; x = 208; y = 336; w = 16; h = 32 },
      @{ key = 'monstera';            entry = 'cozy-town-free/sprites/interiors/1x/monstera.png';              x = 224; y = 336; w = 16; h = 32 },
      @{ key = 'sofa_leather';        entry = 'cozy-town-free/sprites/interiors/1x/leather-sofa.png';          x = 256; y = 336; w = 32; h = 16 }
    )
    foreach ($cb in $cozyBottom) {
      $bmp = Open-ZipEntryBitmap $cozyZip $cb.entry
      try {
        Add-RegionToAtlas $cb.key $bmp 0 0 $cb.w $cb.h $cb.x $cb.y
      } finally {
        $bmp.Dispose()
      }
    }
    Add-RegionToAtlas 'rug_crimson'  $limezuInteriors 112 240 64 48 80  336
    Add-RegionToAtlas 'rug_green'    $limezuInteriors 0   672 48 32 144 336
    Add-RegionToAtlas 'vending_slim' $limezuInteriors 32  288 16 32 192 336
    Add-RegionToAtlas 'globe'        $limezuInteriors 208 576 16 32 240 336
    Add-RegionToAtlas 'snack_shelf'  $limezuInteriors 160 1088 32 48 288 336
  } finally {
    $limezuInteriors.Dispose()
    $kenneyPacked.Dispose()
  }

  $atlas.Save($outPng, [System.Drawing.Imaging.ImageFormat]::Png)
  $json = $map | ConvertTo-Json -Depth 4
  [System.IO.File]::WriteAllText($outMap, $json, [System.Text.UTF8Encoding]::new($false))
  Write-Host "Gerado $outPng ($($atlasW)x$($atlasH)) com $($map.Count) sprites e mapa $outMap"
} finally {
  $officeZip.Dispose()
  $limezuZip.Dispose()
  $foodZip.Dispose()
  $carsZip.Dispose()
  $cozyZip.Dispose()
  $kenneyZip.Dispose()
  $g.Dispose()
  $atlas.Dispose()
}
