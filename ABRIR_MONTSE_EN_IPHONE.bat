@echo off
setlocal
chcp 65001 >nul
cd /d "%~dp0"
if exist "frontend\package.json" cd frontend
if not exist package.json (
 echo ERROR: coloca este archivo en la carpeta montse-glow-main o frontend.
 pause
 exit /b 1
)
where node >nul 2>nul
if errorlevel 1 (echo Instala Node.js desde https://nodejs.org/& pause & exit /b 1)
if not exist "node_modules\expo\package.json" (
 where yarn >nul 2>nul
 if errorlevel 1 call npm install -g yarn@1.22.22
 call yarn install
 if errorlevel 1 (echo Fallo en la instalacion & pause & exit /b 1)
)
set "EXPO_PUBLIC_UI_PREVIEW=true"
set "EXPO_PUBLIC_BACKEND_URL=https://example.invalid"
set "MONTSE_GITHUB_PAGES=0"
set "BROWSER=none"
echo.
echo Montse Glow: abre Safari en el iPhone con la misma red Wi-Fi.
powershell -NoProfile -Command "$a=Get-NetIPAddress -AddressFamily IPv4 -ErrorAction SilentlyContinue | Where-Object { $_.IPAddress -notmatch '^(127\.|169\.254\.|172\.(1[6-9]|2[0-9]|3[01])\.)' -and $_.InterfaceAlias -notmatch 'vEthernet|Virtual|WSL|Bluetooth|Loopback' } | Select-Object -First 1 -ExpandProperty IPAddress; if($a){Write-Host ('http://' + $a + ':8081') -ForegroundColor Cyan}else{Write-Host 'Busca IPv4 con ipconfig'}"
echo La demo simula las cuentas y reservas. Ctrl+C para terminar.
call npx expo start --web --host lan --port 8081 --clear
endlocal
