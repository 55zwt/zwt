@echo off
rem 姓名：赵婉彤 学号：24001010524 时间：2026-11-09 大模型：GLM-5.3-Flash
rem 功能：启动后端服务（端口 524）
chcp 65001 >nul
title 故宫文创在线商城 - 后端服务（端口524）
cd /d %~dp0backend
echo 正在启动后端，请稍候...
node app.js
pause
