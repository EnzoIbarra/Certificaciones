@echo off
echo Eliminando carpetas [formId]...

REM Eliminar carpetas en la ruta cliente
rd /s /q "src\app\client\forms\[formId]"

REM Eliminar carpetas en la ruta API
rd /s /q "src\app\api\client\forms\[formId]"

echo Carpetas eliminadas correctamente.
pause
