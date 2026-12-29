@echo off
setlocal enabledelayedexpansion

rem Build every configuration unless the caller names one.
if "%1"=="" (
    set CONFIGS=debug release
) else (
    set CONFIGS=%1
)

for %%c in (%CONFIGS%) do (
    echo Building %%c
    if exist build\%%c (
        rmdir /s /q build\%%c
    )
    mkdir build\%%c
)
echo Done
endlocal
