@echo off
rem Name: ZhaoWantong ID: 24001010524 Date: 2026-11-09 Model: GLM-5.3-Flash
rem Start backend server (port 524)
title GuGongTravel Backend - port 524
cd /d %~dp0backend
echo Starting backend server...
node app.js
pause
