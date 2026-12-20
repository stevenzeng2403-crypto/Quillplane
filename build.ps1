$ErrorActionPreference = 'Stop'
Set-Location -LiteralPath $PSScriptRoot
$compiler = Join-Path $env:WINDIR 'Microsoft.NET\Framework\v4.0.30319\csc.exe'
& $compiler /nologo /target:winexe /platform:anycpu /optimize+ /win32icon:Quillplane.ico /reference:System.Windows.Forms.dll /resource:Quillplane.html,Quillplane.html /out:Quillplane.exe Launcher.cs
if ($LASTEXITCODE -ne 0) {throw "Compilation failed"}
