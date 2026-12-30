@echo off
cd /d "%~dp0"
echo Iniciando previa local do site...
echo Deixe esta janela aberta. Para parar, feche esta janela.
echo.
echo Acesse no navegador: http://localhost:8742/
echo.
python -m http.server 8742
pause
