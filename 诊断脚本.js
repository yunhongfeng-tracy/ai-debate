// 🔍 裁判系统一键诊断脚本
// 使用方法：在浏览器控制台中复制粘贴整个文件内容，然后按回车

(function() {
    console.clear();
    console.log('%c=== 🔍 裁判系统诊断工具 ===', 'color: #d4af37; font-size: 16px; font-weight: bold;');
    console.log('');

    // 1. 检查debateBot是否存在
    if (typeof debateBot === 'undefined') {
        console.error('❌ 错误：找不到 debateBot 对象');
        console.log('💡 解决方法：请确保页面已经完全加载');
        return;
    }

    console.log('%c✅ debateBot对象存在', 'color: green;');
    console.log('');

    // 2. 检查judgeSystem
    if (!debateBot.judgeSystem) {
        console.error('❌ 错误：judgeSystem 未初始化');
        console.log('💡 解决方法：请刷新页面重新加载');
        return;
    }

    console.log('%c✅ judgeSystem对象存在', 'color: green;');
    console.log('');

    // 3. 详细配置检查
    console.log('%c【配置状态】', 'color: #2196F3; font-weight: bold;');

    const judgeMode = debateBot.judgeSystem.judgeMode;
    const zhipuKey = debateBot.judgeSystem.zhipuApiKey;
    const showCriteria = debateBot.judgeSystem.showCriteria;

    console.log('1️⃣ 裁判模式:',
        judgeMode === 'realtime' ? '%c实时评判 ✅' :
        judgeMode === 'final' ? '%c最终评判 ⚠️' :
        '%c不启用裁判 ❌',
        judgeMode === 'realtime' ? 'color: green;' :
        judgeMode === 'final' ? 'color: orange;' :
        'color: red;'
    );

    console.log('2️⃣ 智谱AI密钥:', zhipuKey ?
        `%c已配置 ✅ (长度: ${zhipuKey.length})` :
        '%c未配置 ❌',
        zhipuKey ? 'color: green;' : 'color: red;'
    );

    console.log('3️⃣ 显示评分细节:', showCriteria ? '✅ 是' : '❌ 否');
    console.log('');

    // 4. LocalStorage检查
    console.log('%c【本地存储】', 'color: #2196F3; font-weight: bold;');

    const savedKey = localStorage.getItem('zhipu_api_key');
    const savedMode = localStorage.getItem('judge_mode');
    const savedCriteria = localStorage.getItem('show_criteria');

    console.log('1️⃣ 保存的密钥:', savedKey ?
        `✅ 已保存 (长度: ${savedKey.length})` :
        '❌ 未保存'
    );

    console.log('2️⃣ 保存的模式:', savedMode || '❌ 未保存');
    console.log('3️⃣ 保存的显示选项:', savedCriteria || '❌ 未保存');
    console.log('');

    // 5. 配置一致性检查
    console.log('%c【配置一致性】', 'color: #2196F3; font-weight: bold;');

    let hasInconsistency = false;

    if (savedKey && savedKey !== zhipuKey) {
        console.warn('⚠️ 密钥不一致！');
        console.log('  - LocalStorage:', savedKey.substring(0, 10) + '...');
        console.log('  - judgeSystem:', zhipuKey ? zhipuKey.substring(0, 10) + '...' : '空');
        hasInconsistency = true;
    } else {
        console.log('✅ 密钥一致');
    }

    if (savedMode && savedMode !== judgeMode) {
        console.warn('⚠️ 模式不一致！');
        console.log('  - LocalStorage:', savedMode);
        console.log('  - judgeSystem:', judgeMode);
        hasInconsistency = true;
    } else {
        console.log('✅ 模式一致');
    }
    console.log('');

    // 6. 问题诊断
    console.log('%c【问题诊断】', 'color: #FF5722; font-weight: bold;');

    const issues = [];
    const suggestions = [];

    if (judgeMode === 'disabled') {
        issues.push('❌ 裁判模式未启用');
        suggestions.push('💡 将"裁判模式"改为"实时评判 (每轮)"');
    }

    if (!zhipuKey) {
        issues.push('❌ 智谱AI密钥未配置');
        suggestions.push('💡 输入智谱AI API密钥并点击"保存"按钮');
    }

    if (hasInconsistency) {
        issues.push('⚠️ 配置不同步');
        suggestions.push('💡 建议刷新页面重新配置');
    }

    if (issues.length === 0) {
        console.log('%c✅ 未发现配置问题！', 'color: green; font-weight: bold;');
        console.log('');
        console.log('%c如果裁判仍然不工作，请查看下方的调试建议', 'color: #FF9800;');
    } else {
        console.log('%c发现以下问题:', 'color: red; font-weight: bold;');
        issues.forEach(issue => console.log(issue));
        console.log('');
        console.log('%c建议的解决方案:', 'color: #4CAF50; font-weight: bold;');
        suggestions.forEach(suggestion => console.log(suggestion));
    }
    console.log('');

    // 7. 调试建议
    console.log('%c【调试建议】', 'color: #2196F3; font-weight: bold;');

    if (judgeMode !== 'realtime' || !zhipuKey) {
        console.log('1️⃣ 在页面上正确配置后，点击"开始辩论"');
        console.log('2️⃣ 观察控制台是否出现 "🔍 检查裁判条件" 的日志');
        console.log('3️⃣ 如果出现该日志但仍不触发裁判，请复制完整日志反馈');
    } else {
        console.log('✅ 配置正确！现在请：');
        console.log('1️⃣ 点击"开始辩论"');
        console.log('2️⃣ 等待第1轮辩论结束');
        console.log('3️⃣ 观察是否出现以下日志：');
        console.log('   - 🔍 检查裁判条件');
        console.log('   - ✅ 裁判条件满足，准备评判');
        console.log('   - 开始评判第1轮');
        console.log('   - 裁判原始响应');
        console.log('4️⃣ 如果没有这些日志，请将控制台截图发送反馈');
    }
    console.log('');

    // 8. 一键修复（如果可能）
    if (hasInconsistency) {
        console.log('%c【一键修复】', 'color: #4CAF50; font-weight: bold;');
        console.log('检测到配置不同步，是否尝试自动修复？');
        console.log('在控制台运行以下命令：');
        console.log('%cfix()', 'background: #f0f0f0; padding: 2px 8px; border-radius: 3px; font-family: monospace;');

        window.fix = function() {
            console.log('🔧 开始修复配置...');

            if (savedKey && !debateBot.judgeSystem.zhipuApiKey) {
                debateBot.judgeSystem.zhipuApiKey = savedKey;
                console.log('✅ 已重新加载密钥');
            }

            if (savedMode && savedMode !== debateBot.judgeSystem.judgeMode) {
                debateBot.judgeSystem.judgeMode = savedMode;
                debateBot.judgeSystem.judgeModeSelect.value = savedMode;
                console.log('✅ 已同步裁判模式为:', savedMode);
            }

            console.log('✅ 修复完成！请重新开始辩论');
        };
    }

    // 9. 测试API连接（可选）
    console.log('%c【高级功能】', 'color: #9C27B0; font-weight: bold;');
    console.log('如果需要测试智谱AI API连接，运行以下命令：');
    console.log('%ctestAPI()', 'background: #f0f0f0; padding: 2px 8px; border-radius: 3px; font-family: monospace;');

    window.testAPI = async function() {
        if (!debateBot.judgeSystem.zhipuApiKey) {
            console.error('❌ 无法测试：智谱AI密钥未配置');
            return;
        }

        console.log('🧪 开始测试智谱AI API...');

        try {
            const response = await fetch('https://open.bigmodel.cn/api/paas/v4/chat/completions', {
                method: 'POST',
                headers: {
                    'Authorization': `Bearer ${debateBot.judgeSystem.zhipuApiKey}`,
                    'Content-Type': 'application/json'
                },
                body: JSON.stringify({
                    model: 'glm-4',
                    messages: [{
                        role: 'user',
                        content: '你好，请回复"测试成功"'
                    }],
                    max_tokens: 10
                })
            });

            console.log('📡 响应状态:', response.status);

            if (response.ok) {
                const data = await response.json();
                console.log('✅ API调用成功！');
                console.log('📦 响应内容:', data.choices[0].message.content);
            } else {
                const errorText = await response.text();
                console.error('❌ API调用失败:', response.status);
                console.error('📦 错误详情:', errorText);
            }
        } catch (error) {
            console.error('❌ 测试失败:', error.message);
        }
    };

    console.log('');
    console.log('%c=== 诊断完成 ===', 'color: #d4af37; font-size: 16px; font-weight: bold;');
    console.log('');
    console.log('💬 如需帮助，请将上述诊断结果截图发送反馈');
})();
