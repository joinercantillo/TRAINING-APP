@echo off
setlocal
cd /d "%~dp0"

echo ============================================
echo   FITBODY AI - Inicio del entorno de desarrollo
echo ============================================

echo.
echo [1/4] Instalando dependencias...
call npm install
if errorlevel 1 goto :error

echo.
echo [2/4] Preparando base de datos (schema + seed)...
call npm run db:setup
if errorlevel 1 goto :error

echo.
echo [3/4] Arrancando backend (http://localhost:4000)...
start "FITBODY Backend" cmd /k "npm run dev:backend"

echo.
echo [4/4] Arrancando frontend (http://localhost:5173)...
start "FITBODY Frontend" cmd /k "npm run dev:frontend"

echo.
echo Esperando a que el backend responda...
set attempts=0
:waitloop
set /a attempts+=1
curl -sf -o nul http://localhost:4000/api/health >nul 2>&1
if %errorlevel%==0 goto :up
if %attempts% geq 30 goto :timeout
timeout /t 1 /nobreak >nul
goto :waitloop

:up
echo.
echo Backend listo. Abriendo la aplicacion en el navegador...
start "" http://localhost:5173
echo.
echo ============================================
echo   FITBODY AI en marcha
echo   - Frontend: http://localhost:5173
echo   - Backend:  http://localhost:4000/api
echo   - Cierra las dos ventanas para detener los servicios.
echo ============================================
exit /b 0

:timeout
echo.
echo El backend no respondio a tiempo. Revisa la ventana "FITBODY Backend".
goto :end

:error
echo.
echo Error durante la preparacion. Revisa el mensaje anterior.

:end
pause
exit /b 1
