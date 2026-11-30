/*
 * 姓名：赵婉彤 | 学号：24001010524 | 时间：2026-11-19 | 大模型：Kimi-K3.1-Pro
 * 功能：公共登录守卫 —— 供各功能页在 <head> 中引入；
 *       未携带 token 或 /api/zhao/auth/me 校验失败时，跳回入口登录页（/），
 *       确保"登录后才能使用各项功能"的访问闭环。校验结果输出到浏览器控制台。
 */
(function () {
    var zhao_token = localStorage.getItem('zhao_token');
    // 无 token：直接回登录入口
    if (!zhao_token) {
        window.location.replace('/auth.html');
        return;
    }
    // 有 token：先隐藏页面，待校验通过再显示，避免内容闪烁
    document.documentElement.style.visibility = 'hidden';
    fetch('/api/zhao/auth/me', { headers: { 'Authorization': 'Bearer ' + zhao_token } })
        .then(function (zhao_r) { return zhao_r.json(); })
        .then(function (zhao_d) {
            console.log('[zhao_登录守卫] 校验结果：', zhao_d);
            if (zhao_d.code === 0) {
                document.documentElement.style.visibility = '';
            } else {
                localStorage.removeItem('zhao_token');
                localStorage.removeItem('zhao_user');
                window.location.replace('/auth.html');
            }
        })
        .catch(function () {
            // 后端不可达：回到登录入口
            window.location.replace('/auth.html');
        });
})();
