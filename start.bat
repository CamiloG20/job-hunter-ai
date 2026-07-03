@echo off
echo ==========================================
echo       INICIANDO JOB HUNTER AI
echo ==========================================

echo [1/2] Iniciando Backend en puerto 3001...
start cmd /k "cd backend && npm install && npm run dev"

echo [2/2] Iniciando Frontend en puerto 5173...
start cmd /k "cd frontend && npm install && npm run dev"

echo Listo! Abre tu navegador en http://localhost:5173
