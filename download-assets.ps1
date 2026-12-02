# Ayam Gepuk Monster: download all approved generated assets into the website project.
# Usage (PowerShell, run from the website project root):
#   powershell -ExecutionPolicy Bypass -File .\download-assets.ps1
# Source: Higgsfield project "Ayam Gepuk Monster" (folders 01 Logo / 02 Characters /
# 03 Kampung scenes / 04 Food / 05 3D models). Paths match SPEC.md §9.9-§9.11.
# Superseded versions (turnaround v1, first keli cutout) are NOT downloaded.

$gen = "https://d8j0ntlcm91z4.cloudfront.net/user_32H833bOxcbzz4SlTckSC5SXsTs"
$upl = "https://d2ol7oe51mr4n9.cloudfront.net/user_32H833bOxcbzz4SlTckSC5SXsTs"

$assets = @(
  # 01 Logo
  @{ Path = "art/logo/logo-upscaled-4k.png";              Url = "$gen/hf_20261130_151137_09fdbe45-b9d2-440f-87b8-1079c55b66c5.png" },
  @{ Path = "art/logo/logo-cutout-4k.png";                Url = "$gen/hf_20261130_154108_31f8e552-8e11-45cb-8e56-cbbec87b207c.png" },

  # 02 Characters (reference sheets)
  @{ Path = "art/characters/monster-turnaround.png";      Url = "$gen/hf_20261130_152632_405e0665-564a-4b43-91ce-6fb188df7e8e.png" },
  @{ Path = "art/characters/monster-front.png";           Url = "$gen/hf_20261130_151327_3fc55b26-e23c-4da8-a6bd-3dafb74d3429.png" },
  @{ Path = "art/characters/monster-expressions.png";     Url = "$gen/hf_20261130_151321_1e78b75a-755e-4119-85e6-b07dafb700c5.png" },
  @{ Path = "art/characters/rooster-turnaround.png";      Url = "$gen/hf_20261130_152635_2dd38ee7-d8a4-46fd-9430-f4cf639ac65c.png" },
  @{ Path = "art/characters/rooster-front.png";           Url = "$gen/hf_20261130_151417_b45a5a36-d106-4022-a648-13bd892dec27.png" },

  # 03 Kampung scene concepts
  @{ Path = "art/scenes/01-reban-night.png";              Url = "$gen/hf_20261130_151151_4d5a2dc2-f06f-4489-856d-873f17820c43.png" },
  @{ Path = "art/scenes/02-transformation.png";           Url = "$gen/hf_20261130_151329_e316de56-4810-478b-a33b-3dc935d95a32.png" },
  @{ Path = "art/scenes/03-kampung-stomp.png";            Url = "$gen/hf_20261130_151320_36a6878a-8fa4-4f94-b1b7-5ff67c9ca6f2.png" },
  @{ Path = "art/scenes/04-dapur-monster.png";            Url = "$gen/hf_20261130_151322_fbc1e828-d00a-47df-a961-20b016ddd524.png" },

  # 04 Food: menu set images (placeholders, SPEC A11)
  @{ Path = "art/food/ayam-A.png";                     Url = "$gen/hf_20261130_151148_20b4c66d-b2c6-432f-aaeb-d0926fa9592f.png" },
  @{ Path = "art/food/ayam-B.png";                     Url = "$gen/hf_20261130_151325_72103fb6-f833-473f-a20c-a21634e71367.png" },
  @{ Path = "art/food/ayam-C.png";                     Url = "$gen/hf_20261130_151323_2c63a2db-880c-41f4-8100-a0ea2d0083d5.png" },
  @{ Path = "art/food/ayam-D.png";                     Url = "$gen/hf_20261130_151325_834fc544-752f-421c-bbdb-d40afcefa80c.png" },
  @{ Path = "art/food/ayam-E.png";                     Url = "$gen/hf_20261130_151331_6c3f8fb2-ac09-40c3-b3f4-3f6f5a0941b8.png" },
  @{ Path = "art/food/ayam-F.png";                     Url = "$gen/hf_20261130_151321_fb9a1302-4953-4a34-9913-8883abdb1f76.png" },
  @{ Path = "art/food/ayam-G.png";                     Url = "$gen/hf_20261130_151323_e33e1e86-fa84-4c22-86c4-b0bc1fd07287.png" },
  @{ Path = "art/food/ayam-H.png";                     Url = "$gen/hf_20261130_151346_0c78bbb2-b2ae-4fe9-b627-6d6bd7f94dda.png" },
  @{ Path = "art/food/talapia-A.png";                  Url = "$gen/hf_20261130_151150_38e9d458-1a89-4729-8c29-d5eefc886c49.png" },
  @{ Path = "art/food/talapia-B.png";                  Url = "$gen/hf_20261130_152031_14167d66-5cc0-4337-904a-2dafc81b842c.png" },
  @{ Path = "art/food/talapia-C.png";                  Url = "$gen/hf_20261130_151419_3c69dc92-bc7e-4ed8-ae41-f415e80c1adc.png" },
  @{ Path = "art/food/talapia-D.png";                  Url = "$gen/hf_20261130_151421_722672d9-c27a-4785-aa0f-412c2f60f5b7.png" },
  @{ Path = "art/food/talapia-E.png";                  Url = "$gen/hf_20261130_151419_5e9fcfd3-4a02-493b-8720-411ced10be15.png" },
  @{ Path = "art/food/talapia-F.png";                  Url = "$gen/hf_20261130_151424_0ec46143-8142-43a3-8c6e-add6ca8c025d.png" },
  @{ Path = "art/food/talapia-G.png";                  Url = "$gen/hf_20261130_151423_d331de2e-aa89-499f-9efc-e296cb8a2f4d.png" },
  @{ Path = "art/food/talapia-H.png";                  Url = "$gen/hf_20261130_151418_c7a7e930-93d7-43cc-a1c9-f2c4cac920a4.png" },
  @{ Path = "art/food/keli-A.png";                     Url = "$gen/hf_20261130_151150_3f2da5fe-32d6-4b22-93e5-53cf1e770939.png" },
  @{ Path = "art/food/keli-B.png";                     Url = "$gen/hf_20261130_151356_5f6efa00-3f38-48fb-adb3-49eeabe139ac.png" },
  @{ Path = "art/food/keli-C.png";                     Url = "$gen/hf_20261130_151349_c0a8a206-d229-461a-a5e4-ea9863ba949b.png" },
  @{ Path = "art/food/keli-D.png";                     Url = "$gen/hf_20261130_151347_918bf0c6-65c9-4167-b5b0-f42a9c708926.png" },
  @{ Path = "art/food/keli-E.png";                     Url = "$gen/hf_20261130_151352_b494b240-a6b7-474d-9d14-7a3554121ed6.png" },
  @{ Path = "art/food/keli-F.png";                     Url = "$gen/hf_20261130_151348_73caec34-bf83-46c9-9c86-58fe83f25478.png" },
  @{ Path = "art/food/keli-G.png";                     Url = "$gen/hf_20261130_151347_b7d08f00-2ed6-4291-a0a3-7c5e17fbe488.png" },
  @{ Path = "art/food/keli-H.png";                     Url = "$gen/hf_20261130_151354_ef3b6406-ab18-4c7c-a6c6-aa5fc1591d90.png" },

  # 04 Food: single-item cutouts (inputs for the food 3D models)
  @{ Path = "art/3d/inputs/food-ayam.png";                Url = "$gen/hf_20261130_153634_0e17d325-b36a-447c-9a0b-97cb55ff84be.png" },
  @{ Path = "art/3d/inputs/food-talapia.png";             Url = "$gen/hf_20261130_153637_c5a74043-5ac4-4560-8ac6-476bc3524b51.png" },
  @{ Path = "art/3d/inputs/food-keli.png";                Url = "$gen/hf_20261130_154031_63c3e37b-481b-4ddc-9dd4-9d0ff542caca.png" },

  # 05 3D: character view crops (inputs for the character 3D models)
  @{ Path = "art/3d/inputs/monster-view-front.png";       Url = "$upl/a86fd9e9-2c04-40d2-8258-4e448b0ef5dd.png" },
  @{ Path = "art/3d/inputs/monster-view-left.png";        Url = "$upl/51a4217b-1406-4d61-8f0d-a4a849ce3ef9.png" },
  @{ Path = "art/3d/inputs/monster-view-back.png";        Url = "$upl/2eea31e4-6e63-4be2-888b-80d7605f1e62.png" },
  @{ Path = "art/3d/inputs/monster-view-right.png";       Url = "$upl/c50ca301-51c7-4ed8-9948-6e0bc860563b.png" },
  @{ Path = "art/3d/inputs/rooster-view-front.png";       Url = "$upl/032aa048-2b1a-4a23-8f45-e5ada5622a37.png" },
  @{ Path = "art/3d/inputs/rooster-view-left.png";        Url = "$upl/dc744656-2efc-4994-8aa0-bfecad50acf6.png" },
  @{ Path = "art/3d/inputs/rooster-view-back.png";        Url = "$upl/97524240-e5ec-4c28-ad06-09244f545fb4.png" },
  @{ Path = "art/3d/inputs/rooster-view-right.png";       Url = "$upl/c85658c4-2adf-4bf3-b718-8f8f717dafdf.png" },

  # 05 3D models (raw, before Blender cleanup). Character files are really FBX,
  # so they are saved with the .fbx extension here (SPEC §9.10 cleanup step 1).
  @{ Path = "art/3d/raw/monster.fbx";                     Url = "$gen/hf_20261130_154051_6cd51727-86f1-43f8-a195-c03683d6fd73.glb" },
  @{ Path = "art/3d/raw/rooster.fbx";                     Url = "$gen/hf_20261130_154057_4f79eec3-53f9-4c26-b650-00fbeabd7d7b.glb" },
  @{ Path = "art/3d/raw/food-ayam.glb";                   Url = "$gen/hf_20261130_154101_d5b1c1e7-2dde-4535-98fb-b2208cd55deb.glb" },
  @{ Path = "art/3d/raw/food-talapia.glb";                Url = "$gen/hf_20261130_154105_9d3a2c3c-272b-4658-9075-a3774842ec40.glb" },
  @{ Path = "art/3d/raw/food-keli.glb";                   Url = "$gen/hf_20261130_154150_bd640b28-07ac-4506-8e20-46f7e2346558.glb" }
)

$ok = 0; $failed = @()
foreach ($a in $assets) {
  $dir = Split-Path $a.Path -Parent
  New-Item -ItemType Directory -Force -Path $dir | Out-Null
  if (Test-Path $a.Path) { Write-Host "Skip (exists) $($a.Path)"; $ok++; continue }
  Write-Host "Downloading $($a.Path)"
  try {
    Invoke-WebRequest -Uri $a.Url -OutFile $a.Path -UseBasicParsing
    $ok++
  } catch {
    Write-Warning "FAILED $($a.Path): $($_.Exception.Message)"
    $failed += $a.Path
  }
}
Write-Host ""
Write-Host "Done: $ok of $($assets.Count) files present."
if ($failed.Count -gt 0) { Write-Host "Failed:"; $failed | ForEach-Object { Write-Host "  $_" } }
