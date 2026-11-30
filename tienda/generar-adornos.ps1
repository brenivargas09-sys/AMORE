# Genera fotos de catálogo estilizadas para los adornos de la tienda.
# Son tarjetas de producto dibujadas localmente: fondo crema, viñeta,
# marco dorado, monograma rayado y el nombre de la pieza.

Add-Type -AssemblyName System.Drawing

$destino = Split-Path $MyInvocation.MyCommand.Path
$ancho = 960
$alto  = 540

$piezas = @(
  @{ archivo = 'adorno-ramo.jpg';      letra = 'R'; titulo = 'RAMO DE NOVIA';     nombre = 'Aurelia';     sub = 'peonias y ranunculos en seda' },
  @{ archivo = 'adorno-arco.jpg';      letra = 'A'; titulo = 'ARCO DE CEREMONIA'; nombre = 'Nube Floral'; sub = 'flores preservadas sobre oro' },
  @{ archivo = 'adorno-velas.jpg';     letra = 'V'; titulo = 'SET DE VELAS x12';  nombre = 'Serata';      sub = 'cera de higo y vetiver' },
  @{ archivo = 'adorno-centro.jpg';    letra = 'C'; titulo = 'CENTROS DE MESA';   nombre = 'Vineta';      sub = 'cristal con base dorada' },
  @{ archivo = 'adorno-luminaria.jpg'; letra = 'L'; titulo = 'LUMINARIA CORAZON'; nombre = 'Coleccion';   sub = 'luz calida regulable' },
  @{ archivo = 'adorno-topper.jpg';    letra = 'E'; titulo = 'TOPPER DE PASTEL';  nombre = 'Ever';        sub = 'acrilico dorado grabado' }
)

function Recta([int]$x, [int]$y, [int]$w, [int]$h) {
  return New-Object System.Drawing.Rectangle -ArgumentList $x, $y, $w, $h
}

foreach ($pieza in $piezas) {
  $bmp = New-Object System.Drawing.Bitmap -ArgumentList $ancho, $alto
  $g = [System.Drawing.Graphics]::FromImage($bmp)
  $g.SmoothingMode = [System.Drawing.Drawing2D.SmoothingMode]::AntiAlias
  $g.TextRenderingHint = [System.Drawing.Text.TextRenderingHint]::AntiAliasGridFit

  # Fondo degradado
  $rectFondo = Recta 0 0 $ancho $alto
  $pincel = New-Object System.Drawing.Drawing2D.LinearGradientBrush -ArgumentList $rectFondo, ([System.Drawing.Color]::FromArgb(255, 251, 240, 235)), ([System.Drawing.Color]::FromArgb(255, 243, 222, 214)), 55.0
  $g.FillRectangle($pincel, $rectFondo)
  $pincel.Dispose()

  # Viñeta radial con elipses apiladas
  for ($i = 16; $i -ge 1; $i--) {
    $alpha = [int](3 * (17 - $i))
    $lapiz = New-Object System.Drawing.Pen -ArgumentList ([System.Drawing.Color]::FromArgb($alpha, 185, 148, 62)), 2
    $elipse = Recta ([int]($ancho * 0.12 - $i * 5)) ([int]($alto * 0.06 - $i * 3)) ([int]($ancho * 0.45 + $i * 10)) ([int]($alto * 0.82 + $i * 6))
    $g.DrawEllipse($lapiz, $elipse)
    $lapiz.Dispose()
  }

  # Base de seda (arco suave abajo)
  $lapiz = New-Object System.Drawing.Pen -ArgumentList ([System.Drawing.Color]::FromArgb(120, 220, 190, 200)), 12
  $g.DrawArc($lapiz, (Recta ([int](-$ancho * 0.05)) ([int]($alto * 0.78)) ([int]($ancho * 0.6)) ([int]($alto * 0.5))), 180, 150)
  $lapiz.Dispose()

  # Marco doble dorado
  $lapizOro = New-Object System.Drawing.Pen -ArgumentList ([System.Drawing.Color]::FromArgb(255, 185, 148, 62)), 5
  $g.DrawRectangle($lapizOro, 18, 18, ($ancho - 36), ($alto - 36))
  $lapizOro.Dispose()
  $lapizFino = New-Object System.Drawing.Pen -ArgumentList ([System.Drawing.Color]::FromArgb(255, 231, 188, 196)), 2
  $g.DrawRectangle($lapizFino, 34, 34, ($ancho - 68), ($alto - 68))
  $lapizFino.Dispose()

  # Colores y fuentes
  $rosa  = New-Object System.Drawing.SolidBrush -ArgumentList ([System.Drawing.Color]::FromArgb(255, 179, 86, 106))
  $oro   = New-Object System.Drawing.SolidBrush -ArgumentList ([System.Drawing.Color]::FromArgb(255, 139, 108, 48))
  $tinta = New-Object System.Drawing.SolidBrush -ArgumentList ([System.Drawing.Color]::FromArgb(255, 70, 60, 60))
  $suave = New-Object System.Drawing.SolidBrush -ArgumentList ([System.Drawing.Color]::FromArgb(255, 125, 111, 111))

  $dafuente  = New-Object System.Drawing.Font -ArgumentList 'Georgia', 26, ([System.Drawing.FontStyle]::Bold)
  $nambe     = New-Object System.Drawing.Font -ArgumentList 'Segoe Script', 40
  $sub       = New-Object System.Drawing.Font -ArgumentList 'Georgia', 19, ([System.Drawing.FontStyle]::Italic)
  $marca     = New-Object System.Drawing.Font -ArgumentList 'Segoe UI', 13, ([System.Drawing.FontStyle]::Bold)
  $mono      = New-Object System.Drawing.Font -ArgumentList 'Georgia', 64, ([System.Drawing.FontStyle]::Italic)
  $corazon   = New-Object System.Drawing.Font -ArgumentList 'Segoe UI Symbol', 30

  $formato = New-Object System.Drawing.StringFormat
  $formato.Alignment = [System.Drawing.StringAlignment]::Center
  $formato.LineAlignment = [System.Drawing.StringAlignment]::Center

  # Monograma central
  $cx = [int]($ancho * 0.26)
  $cy = [int]($alto * 0.50)
  $r  = 118
  $lapizAnillo = New-Object System.Drawing.Pen -ArgumentList ([System.Drawing.Color]::FromArgb(255, 185, 148, 62)), 4
  $g.DrawEllipse($lapizAnillo, ($cx - $r), ($cy - $r), ($r * 2), ($r * 2))
  $lapizAnillo.Dispose()
  $fondoMono = New-Object System.Drawing.SolidBrush -ArgumentList ([System.Drawing.Color]::FromArgb(255, 255, 253, 249))
  $g.FillEllipse($fondoMono, ($cx - $r + 3), ($cy - $r + 3), (($r - 3) * 2), (($r - 3) * 2))
  $fondoMono.Dispose()
  $rectMonoX = [float]($cx - $r); $rectMonoY = [float]($cy - $r); $rectMonoW = [float]($r * 2); $rectMonoH = [float]($r * 2)
  $rectMono = New-Object System.Drawing.RectangleF -ArgumentList $rectMonoX, $rectMonoY, $rectMonoW, $rectMonoH
  $g.DrawString($pieza.letra, $mono, $rosa, $rectMono, $formato)

  # Corazon a la derecha del monograma
  $cxCor = [float]($cx + $r + 6); $cyCor = [float]($cy - $r - 8)
  $wCor = [float]90; $hCor = [float]90
  $rectCor = New-Object System.Drawing.RectangleF -ArgumentList $cxCor, $cyCor, $wCor, $hCor
  $g.DrawString([string][char]0x2665, $corazon, $rosa, $rectCor, $formato)

  # Texto lateral
  $tx = [float]($cx + $r + 110)
  $g.DrawString($pieza.titulo, $dafuente, $oro,   $tx, [float]($alto * 0.16))
  $g.DrawString($pieza.nombre, $nambe,   $tinta, $tx, [float]($alto * 0.28))
  $g.DrawString($pieza.sub,    $sub,     $suave, $tx, [float]($alto * 0.44))
  $g.DrawString(([string][char]0x2766) + ' COLLAGE CASA DE BODAS', $marca, $oro, $tx, [float]($alto * 0.52))

  # Liberar
  $rosa.Dispose(); $oro.Dispose(); $tinta.Dispose(); $suave.Dispose()
  $dafuente.Dispose(); $nambe.Dispose(); $sub.Dispose(); $marca.Dispose(); $mono.Dispose(); $corazon.Dispose()

  # Guardar en JPG
  $ruta = Join-Path $destino $pieza.archivo
  $codec = [System.Drawing.Imaging.ImageCodecInfo]::GetImageEncoders() | Where-Object { $_.MimeType -eq 'image/jpeg' }
  $params = New-Object System.Drawing.Imaging.EncoderParameters -ArgumentList 1
  $params.Param[0] = New-Object System.Drawing.Imaging.EncoderParameter -ArgumentList ([System.Drawing.Imaging.Encoder]::Quality), ([long]88)
  $bmp.Save($ruta, $codec, $params)

  $g.Dispose()
  $bmp.Dispose()
  $params.Dispose()
  Write-Host "OK $($pieza.archivo)"
}

Write-Host 'Listo.'
