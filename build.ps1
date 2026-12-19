# PowerShell 7. No downloads or Gradle cache required.
param(
 [string]$Jdk = $env:JAVA_HOME,
 [string]$Sdk = $env:ANDROID_HOME,
 [string]$Tools = "$Sdk\build-tools\36.0.0",
 [string]$AndroidJar = "$Sdk\platforms\android-36\android.jar",
 [string]$SigningFolder = "$PSScriptRoot\private",
 [string]$Output = "$PSScriptRoot\build\Xinghui.apk"
)
$ErrorActionPreference = "Stop"
$source = "$PSScriptRoot\app\src\main"
$build = "$PSScriptRoot\build\$([guid]::NewGuid().ToString('N').Substring(0,8))"
function Invoke-CheckedTool([string]$Exe, [string[]]$Arguments) {
    & $Exe @Arguments
    if ($LASTEXITCODE -ne 0) { throw "$Exe failed ($LASTEXITCODE)" }
}
foreach($path in @("$Jdk\bin\javac.exe", "$Tools\lib\d8.jar", $AndroidJar)) {
    if (!(Test-Path -LiteralPath $path)) { throw "Missing $path" }
}
foreach ($dir in @("$build\gen","$build\classes","$build\dex",$SigningFolder,(Split-Path -Parent $Output))) {
    New-Item -ItemType Directory -Path $dir -Force | Out-Null
}
Invoke-CheckedTool "$Tools\aapt2.exe" @('compile','--dir',"$source\res",'-o',"$build\res.zip")
# Inline local assets for WebView without granting file or network access.
New-Item -ItemType Directory -Path "$build\assets" -Force | Out-Null
$html = Get-Content -LiteralPath "$source\assets\index.html" -Raw -Encoding UTF8
$css = Get-Content -LiteralPath "$source\assets\app.css" -Raw -Encoding UTF8
$html = $html.Replace('<link rel="stylesheet" href="app.css">',"<style>$css</style>")
foreach ($file in @("locales.js","model.js","lang.js","smart.js","app.js","motion.js","actions.js","home.js","date-picker.js","agenda.js","clocks.js","studio.js","widgets.js","backup.js","safety.js","tools.js","refresh.js","sounds.js","alerts.js","instant.js","finish-style.js","choices.js","init.js")) {
    $js = Get-Content -LiteralPath "$source\assets\$file" -Raw -Encoding UTF8
    $html = $html.Replace(('<script src="' + $file + '"></script>'),"<script>$js</script>")
}
Set-Content -LiteralPath "$build\assets\index.html" -Value $html -Encoding utf8NoBOM
Invoke-CheckedTool "$Tools\aapt2.exe" @('link','-o',"$build\base.apk",'-I',$AndroidJar,'--manifest',"$source\AndroidManifest.xml",'-A',"$build\assets",'--java',"$build\gen",'--min-sdk-version','26','--target-sdk-version','36',"$build\res.zip")
$files = @(Get-ChildItem "$source\java","$build\gen" -Filter "*.java" -Recurse | Select-Object -ExpandProperty FullName)
Invoke-CheckedTool "$Jdk\bin\javac.exe" (@('-encoding','UTF-8','-source','8','-target','8','-bootclasspath',"$AndroidJar;$Tools\core-lambda-stubs.jar",'-d',"$build\classes")+$files)
Invoke-CheckedTool "$Jdk\bin\jar.exe" @('cf',"$build\classes.jar",'-C',"$build\classes",'.')
Invoke-CheckedTool "$Jdk\bin\java.exe" @('-cp',"$Tools\lib\d8.jar",'com.android.tools.r8.D8','--release','--min-api','26','--lib',$AndroidJar,'--output',"$build\dex","$build\classes.jar")
$apk = [System.IO.Compression.ZipFile]::Open("$build\base.apk",[System.IO.Compression.ZipArchiveMode]::Update)
try {
    [void][System.IO.Compression.ZipFileExtensions]::CreateEntryFromFile($apk,"$build\dex\classes.dex",'classes.dex')
} finally { $apk.Dispose() }
Invoke-CheckedTool "$Tools\zipalign.exe" @('-f','4',"$build\base.apk","$build\aligned.apk")
$key = Join-Path $SigningFolder "rixu.p12"
$secret = Join-Path $SigningFolder "password.dpapi"
if (!(Test-Path -LiteralPath $key)) {
    $pass = [Convert]::ToBase64String([System.Security.Cryptography.RandomNumberGenerator]::GetBytes(32))
    ConvertTo-SecureString $pass -AsPlainText -Force | ConvertFrom-SecureString | Set-Content -LiteralPath $secret
    $env:RIXU_BUILD_PASS = $pass
    try {
        Invoke-CheckedTool "$Jdk\bin\keytool.exe" @('-genkeypair','-storetype','PKCS12','-keystore',$key,'-storepass:env','RIXU_BUILD_PASS','-keypass:env','RIXU_BUILD_PASS','-alias','rixu','-keyalg','RSA','-keysize','3072','-validity','10950','-dname','CN=Rixu Local')
    } finally { $env:RIXU_BUILD_PASS=$null }
}
$secure = Get-Content -LiteralPath $secret | ConvertTo-SecureString
$env:RIXU_BUILD_PASS = [System.Net.NetworkCredential]::new("",$secure).Password
try {
    Invoke-CheckedTool "$Jdk\bin\java.exe" @('-jar',"$Tools\lib\apksigner.jar",'sign','--ks',$key,'--ks-pass','env:RIXU_BUILD_PASS','--v4-signing-enabled','false','--out',$Output,"$build\aligned.apk")
} finally { $env:RIXU_BUILD_PASS=$null }
Invoke-CheckedTool "$Jdk\bin\java.exe" @('-jar',"$Tools\lib\apksigner.jar",'verify','--verbose',$Output)
Invoke-CheckedTool "$Tools\zipalign.exe" @('-c','4',$Output)
Write-Host "Built $Output"
