@echo off
rem Double-click to see the website on this computer. Close the window to stop.
title Marrakech Odyssey Travel - website on this computer
pushd "%~dp0"
if not exist "start.mjs" goto unzip

where node >nul 2>nul
if errorlevel 1 goto ready
node start.mjs %*
if errorlevel 2 goto problem
rem 1 = this version of Node is too old: use the ready copy below
if errorlevel 1 goto ready
goto end

:ready
if not exist "site\index.html" goto missing
powershell -NoProfile -ExecutionPolicy Bypass -File "%~dp0start-windows.ps1"
if not errorlevel 1 goto end
echo Opening the website directly from the folder.
start "" "%~dp0site\index.html"
goto end

:unzip
echo Please unzip the whole folder first (right-click the zip, "Extract All"), then double-click this file again.
goto problem

:missing
echo The folder "site" is missing. Install Node.js from https://nodejs.org, then double-click this file again.

:problem
pause

:end
popd
