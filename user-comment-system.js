// 用户评论系统 - AI模拟真实用户观点
class UserCommentSystem {
    constructor(debateBot) {
        this.debateBot = debateBot;
        this.userProfiles = USER_PROFILES; // 从user-profiles.js加载
        this.selectedUsers = []; // 用户选择参与评论的用户ID列表
        this.userStances = {}; // 记录每个用户每轮的立场变化 {userId: {round1: 0.3, round2: 0.25}}
        this.userComments = {}; // 🆕 存储用户评论文本内容 {userId: [{round, botType, comment, touchedBy, stanceValue}]}
        this.deepseekApiKey = ''; // 使用DeepSeek API生成评论

        this.initializeElements();
        this.attachEventListeners();
        this.loadSavedSettings();
    }

    initializeElements() {
        // 这些元素需要在index.html中添加
        this.userCheckboxes = document.querySelectorAll('.user-select');
        this.deepseekApiKeyInput = document.getElementById('deepseekApiKey');
    }

    attachEventListeners() {
        // 监听用户选择
        if (this.userCheckboxes) {
            this.userCheckboxes.forEach(checkbox => {
                checkbox.addEventListener('change', (e) => {
                    this.updateSelectedUsers();
                });
            });
        }
    }

    loadSavedSettings() {
        // 加载DeepSeek密钥(与辩论系统共用)
        const savedKey = localStorage.getItem('deepseek_api_key');
        if (savedKey) {
            this.deepseekApiKey = savedKey;
        }

        // 加载上次选择的用户
        const savedUsers = localStorage.getItem('selected_users');
        if (savedUsers) {
            this.selectedUsers = JSON.parse(savedUsers);
            this.restoreUserSelection();
        }
    }

    restoreUserSelection() {
        if (this.userCheckboxes) {
            this.userCheckboxes.forEach(checkbox => {
                if (this.selectedUsers.includes(checkbox.value)) {
                    checkbox.checked = true;
                }
            });
        }
    }

    updateSelectedUsers() {
        this.selectedUsers = [];
        if (this.userCheckboxes) {
            this.userCheckboxes.forEach(checkbox => {
                if (checkbox.checked) {
                    this.selectedUsers.push(checkbox.value);
                }
            });
        }

        // 限制最多3个用户
        if (this.selectedUsers.length > 3) {
            alert('最多选择3个用户参与评论');
            // 取消最后选择的
            const lastCheckbox = Array.from(this.userCheckboxes).find(cb =>
                cb.value === this.selectedUsers[this.selectedUsers.length - 1]
            );
            if (lastCheckbox) lastCheckbox.checked = false;
            this.selectedUsers.pop();
        }

        // 保存选择
        localStorage.setItem('selected_users', JSON.stringify(this.selectedUsers));

        console.log('已选择用户:', this.selectedUsers);
    }

    // 重置评论系统
    reset() {
        this.userStances = {};
        this.userComments = {};  // 🆕 清理评论文本存储
        console.log('用户评论系统已重置');
    }

    // 🔥 核心方法:每轮结束后生成所有选中用户的评论
    async generateRoundComments(round, proContent, conContent) {
        if (this.selectedUsers.length === 0) {
            console.log('没有选择用户,跳过评论');
            return;
        }

        if (!this.deepseekApiKey) {
            console.log('DeepSeek API密钥未配置,跳过用户评论');
            return;
        }

        console.log(`📝 第${round}轮评论开始,参与用户:`, this.selectedUsers);

        // 获取截止到当前轮次的完整历史
        const fullHistory = this.getDebateHistory(round);

        // 为每个选中的用户并发生成评论
        const commentPromises = this.selectedUsers.map(userId =>
            this.generateUserComment(userId, round, proContent, conContent, fullHistory)
        );

        try {
            const comments = await Promise.all(commentPromises);

            // 按顺序显示评论
            for (const comment of comments) {
                if (comment) {
                    await this.displayUserComment(comment, round);
                    await this.debateBot.delay(300); // 每个评论间隔300ms
                }
            }

            console.log(`✅ 第${round}轮评论完成`);
        } catch (error) {
            console.error('生成用户评论失败:', error);
        }
    }

    // 🆕 单方发言后生成评论 (每次发言后触发)
    async generateSingleSpeechComments(round, botType, content) {
        if (this.selectedUsers.length === 0) {
            console.log('没有选择用户,跳过评论');
            return;
        }

        if (!this.deepseekApiKey) {
            console.log('DeepSeek API密钥未配置,跳过用户评论');
            return;
        }

        const botName = botType === 'pro' ? '爱保险' : '烦保险';
        console.log(`📝 ${botName}发言后评论开始,参与用户:`, this.selectedUsers);

        // 获取截止到当前的完整历史
        const fullHistory = this.getCurrentHistory();

        // 为每个选中的用户并发生成评论
        const commentPromises = this.selectedUsers.map(userId =>
            this.generateUserCommentForSpeech(userId, round, botType, content, fullHistory)
        );

        try {
            const comments = await Promise.all(commentPromises);

            // 按顺序显示评论
            for (const comment of comments) {
                if (comment) {
                    await this.displayUserComment(comment, round);
                    await this.debateBot.delay(300); // 每个评论间隔300ms
                }
            }

            console.log(`✅ ${botName}发言后评论完成`);
        } catch (error) {
            console.error('生成用户评论失败:', error);
        }
    }

    // 获取当前的完整辩论历史
    getCurrentHistory() {
        return this.formatDebateHistory(this.debateBot.debateHistory);
    }

    // 获取截止到指定轮次的辩论历史
    getDebateHistory(round) {
        // 每轮包含正反方各一次发言,所以round轮 = round*2条消息
        const historySlice = this.debateBot.debateHistory.slice(0, round * 2);
        return this.formatDebateHistory(historySlice);
    }

    // 格式化辩论历史为文本
    formatDebateHistory(history) {
        let formatted = '';
        let currentRound = 0;

        for (let i = 0; i < history.length; i++) {
            const msg = history[i];
            if (i % 2 === 0) {
                currentRound++;
                formatted += `\n【第${currentRound}轮】\n`;
            }
            const side = msg.bot === 'pro' ? '正方(爱保险)' : '反方(烦保险)';
            formatted += `${side}: ${msg.content}\n\n`;
        }

        return formatted;
    }

    // 生成单个用户的评论
    async generateUserComment(userId, round, proContent, conContent, fullHistory) {
        const user = this.userProfiles.find(u => u.id === userId);
        if (!user) {
            console.error(`找不到用户: ${userId}`);
            return null;
        }

        try {
            // 获取用户上一轮的立场
            const lastStance = this.userStances[userId]?.[`round${round - 1}`] || user.initialStance;

            // 生成评论提示词
            const prompt = this.generateCommentPrompt(user, round, proContent, conContent, fullHistory, lastStance);

            // 调用DeepSeek API
            const responseText = await this.callDeepSeekAPI(prompt);

            console.log(`${user.name}评论原始响应:`, responseText);

            // 解析JSON
            let comment = this.parseCommentResponse(responseText);

            if (comment) {
                // 记录立场变化
                if (!this.userStances[userId]) {
                    this.userStances[userId] = {};
                }
                this.userStances[userId][`round${round}`] = comment.stanceValue;

                // 补充用户信息
                comment.userId = userId;
                comment.userName = user.name;
                comment.userAvatar = user.avatar;
                comment.lastStance = lastStance;

                return comment;
            }

            return null;

        } catch (error) {
            console.error(`${user.name}评论生成失败:`, error);
            return null;
        }
    }

    // 生成单个用户对单方发言的评论
    async generateUserCommentForSpeech(userId, round, botType, content, fullHistory) {
        const user = this.userProfiles.find(u => u.id === userId);
        if (!user) {
            console.error(`找不到用户: ${userId}`);
            return null;
        }

        try {
            // 获取用户当前的立场 (查找最近的立场记录)
            let lastStance = user.initialStance;
            if (this.userStances[userId]) {
                // 找到最近一次记录的立场
                for (let i = round; i >= 0; i--) {
                    if (this.userStances[userId][`round${i}`]) {
                        lastStance = this.userStances[userId][`round${i}`];
                        break;
                    }
                }
            }

            // 生成单方发言评论提示词
            const prompt = this.generateSingleSpeechPrompt(user, round, botType, content, fullHistory, lastStance);

            // 调用DeepSeek API
            const responseText = await this.callDeepSeekAPI(prompt);

            console.log(`${user.name}评论原始响应:`, responseText);

            // 解析JSON
            let comment = this.parseCommentResponse(responseText);

            if (comment) {
                // 记录立场变化 (使用更细粒度的标识)
                if (!this.userStances[userId]) {
                    this.userStances[userId] = {};
                }
                const stanceKey = `round${round}_${botType}`;
                this.userStances[userId][stanceKey] = comment.stanceValue;

                // 🆕 存储评论文本内容
                if (!this.userComments[userId]) {
                    this.userComments[userId] = [];
                }
                this.userComments[userId].push({
                    round: round,
                    botType: botType,
                    comment: comment.comment,          // 评论文本
                    touchedBy: comment.touchedBy,      // 打动的点
                    stanceValue: comment.stanceValue   // 立场值
                });

                // 补充用户信息
                comment.userId = userId;
                comment.userName = user.name;
                comment.userAvatar = user.avatar;
                comment.lastStance = lastStance;
                comment.botType = botType; // 标记是对哪方的评论

                return comment;
            }

            return null;

        } catch (error) {
            console.error(`${user.name}评论生成失败:`, error);
            return null;
        }
    }

    // 生成单方发言的评论提示词
    generateSingleSpeechPrompt(user, round, botType, content, fullHistory, lastStance) {
        const stanceText = this.getStanceText(lastStance);
        const botName = botType === 'pro' ? '爱保险' : '烦保险';
        const side = botType === 'pro' ? '正方' : '反方';

        return `你是${user.name},${user.age}岁,${user.occupation},${user.income}。

【你的个人情况】
家庭状况: ${user.family}
你最关心: ${user.concerns.join('、')}
你的性格: ${user.personality}
背景故事: ${user.background}

【辩论主题】是否应该购买保险

【截止目前的完整辩论记录】
${fullHistory}

【你当前的立场】
立场: ${stanceText} (立场值: ${lastStance.toFixed(2)})

【刚才的发言】
${side}(${botName})刚刚说:
${content}

【评论要求】
1. **针对刚才的发言** - 评论${botName}这次发言的内容
2. **结合你的个人情况** - 用你的年龄、收入、家庭状况来评价
3. **自然生活化语言** - 像真实用户在评论区发言,可以用口语、网络用语
4. **具体说明打动你的点** - 明确说出这次发言中哪句话/哪个观点让你有感触
5. **表达立场** - 听完这次发言后,你的立场是否有变化?
6. **控制字数** - 50-80字,简洁有力

【立场说明】
- stanceValue: 0-1的数值
  - 0.0-0.3 = 支持烦保险(反对买保险)
  - 0.3-0.7 = 中立/摇摆
  - 0.7-1.0 = 支持爱保险(支持买保险)

【输出格式】(必须是纯JSON,不要有任何其他文字):
{
    "comment": "${botName}说的XX让我想到了YY...考虑到我ZZ的情况,我觉得...",
    "stance": "偏向烦保险",
    "stanceValue": 0.35,
    "touchedBy": "${botName}提到的XX"
}

🔥 现在以${user.name}的身份,评论${botName}刚才的发言:`;
    }

    // 生成评论提示词(关键:包含完整历史和个人信息)
    generateCommentPrompt(user, round, proContent, conContent, fullHistory, lastStance) {
        const stanceText = this.getStanceText(lastStance);

        return `你是${user.name},${user.age}岁,${user.occupation},${user.income}。

【你的个人情况】
家庭状况: ${user.family}
你最关心: ${user.concerns.join('、')}
你的性格: ${user.personality}
背景故事: ${user.background}

【辩论主题】是否应该购买保险

【截止第${round}轮的完整辩论记录】
${fullHistory}

【你上一轮的立场】
${round > 1 ? `第${round-1}轮后,你的立场是: ${stanceText} (立场值: ${lastStance.toFixed(2)})` : `初始立场: ${stanceText} (立场值: ${user.initialStance.toFixed(2)})`}

【本轮(第${round}轮)最新发言】
正方(爱保险): ${proContent}

反方(烦保险): ${conContent}

【评论要求】
1. **结合你的个人情况** - 用你的年龄、收入、家庭状况来评论,不要讲大道理
2. **自然生活化语言** - 像真实用户在评论区发言,可以用口语、网络用语
3. **具体说明打动你的点** - 明确说出哪句话/哪个观点让你有感触
4. **综合评价后表达立场** - 结合前${round}轮的所有发言,你现在更倾向哪一方?
5. **立场可以变化** - 如果本轮某方说服了你,可以改变立场
6. **控制字数** - 60-100字,简洁有力

【立场说明】
- stanceValue: 0-1的数值
  - 0.0-0.3 = 支持烦保险(反对买保险)
  - 0.3-0.7 = 中立/摇摆
  - 0.7-1.0 = 支持爱保险(支持买保险)

【输出格式】(必须是纯JSON,不要有任何其他文字):
{
    "comment": "这轮爱保险说的30万医疗费真的吓到我了...我爸去年住院花了8万,确实是大问题。但我月薪才8000还要还房贷,每月500保费真心吃不消啊 😅 目前还是觉得先存钱比较实际",
    "stance": "偏向烦保险",
    "stanceValue": 0.35,
    "touchedBy": "爱保险提到的30万医疗费"
}

🔥 现在以${user.name}的身份,结合你的真实情况和前${round}轮的所有内容,发表评论:`;
    }

    // 将立场数值转为文字描述
    getStanceText(value) {
        if (value < 0.3) return '支持烦保险(反对买保险)';
        if (value < 0.4) return '偏向烦保险';
        if (value < 0.6) return '中立摇摆';
        if (value < 0.7) return '偏向爱保险';
        return '支持爱保险(支持买保险)';
    }

    // 调用DeepSeek API
    async callDeepSeekAPI(prompt) {
        const response = await fetch('https://api.deepseek.com/v1/chat/completions', {
            method: 'POST',
            headers: {
                'Authorization': `Bearer ${this.deepseekApiKey}`,
                'Content-Type': 'application/json'
            },
            body: JSON.stringify({
                model: 'deepseek-chat',
                messages: [
                    {
                        role: 'system',
                        content: '你是一个AI,需要模拟真实用户的评论。你的回复必须是严格的JSON格式,不要包含任何其他文字。'
                    },
                    {
                        role: 'user',
                        content: prompt
                    }
                ],
                temperature: 0.9, // 提高创造性,让每个用户评论更自然
                max_tokens: 500
            })
        });

        if (!response.ok) {
            throw new Error(`DeepSeek API调用失败: ${response.status}`);
        }

        const data = await response.json();
        return data.choices[0].message.content;
    }

    // 解析评论响应
    parseCommentResponse(responseText) {
        try {
            // 尝试直接解析
            return JSON.parse(responseText);
        } catch (e) {
            console.log('JSON直接解析失败,尝试提取:', e);
            // 提取JSON部分
            const jsonMatch = responseText.match(/\{[\s\S]*\}/);
            if (jsonMatch) {
                try {
                    return JSON.parse(jsonMatch[0]);
                } catch (e2) {
                    console.error('JSON提取后解析仍失败:', e2);
                    return null;
                }
            }
            return null;
        }
    }

    // 显示用户评论卡片
    async displayUserComment(comment, round) {
        if (!comment) return;

        // 计算立场变化
        const stanceChange = comment.stanceValue - comment.lastStance;
        let stanceChangeIcon = '';
        if (Math.abs(stanceChange) > 0.05) {
            if (stanceChange > 0) {
                stanceChangeIcon = '➡️'; // 更支持爱保险
            } else {
                stanceChangeIcon = '⬅️'; // 更支持烦保险
            }
        } else {
            stanceChangeIcon = '↔️'; // 立场未变
        }

        // 立场标签样式
        let stanceClass = 'neutral';
        if (comment.stanceValue < 0.4) {
            stanceClass = 'con'; // 支持烦保险
        } else if (comment.stanceValue > 0.6) {
            stanceClass = 'pro'; // 支持爱保险
        }

        const html = `
        <div class="message user-comment-message">
            <div class="user-comment-header">
                <span class="user-avatar">${comment.userAvatar}</span>
                <span class="user-name">${comment.userName}</span>
                <span class="user-meta">${comment.touchedBy ? `💡 ${comment.touchedBy}` : ''}</span>
                <span class="stance-tag ${stanceClass}">
                    ${comment.stance} ${stanceChangeIcon}
                </span>
            </div>
            <div class="user-comment-body">
                ${comment.comment}
            </div>
        </div>
        `;

        this.debateBot.debateMessages.insertAdjacentHTML('beforeend', html);
        this.debateBot.debateMessages.scrollTop = this.debateBot.debateMessages.scrollHeight;

        console.log(`✅ ${comment.userName}的评论已显示`);
    }

    // 🆕 ========== 最终总结功能 ========== //

    // 生成所有选中用户的最终立场总结
    async generateFinalSummary() {
        if (this.selectedUsers.length === 0) {
            console.log('没有选择用户,跳过最终总结');
            return;
        }

        if (!this.deepseekApiKey) {
            console.log('DeepSeek API密钥未配置,跳过最终总结');
            return;
        }

        console.log('📊 开始生成用户最终立场总结,参与用户:', this.selectedUsers);

        // 为每个选中的用户并发生成总结
        const summaryPromises = this.selectedUsers.map(userId =>
            this.generateUserFinalSummary(userId)
        );

        try {
            const summaries = await Promise.all(summaryPromises);

            // 按顺序显示总结卡片
            for (const summary of summaries) {
                if (summary) {
                    await this.displayUserFinalSummary(summary);
                    await this.debateBot.delay(500); // 每个总结间隔500ms
                }
            }

            console.log('✅ 所有用户最终总结已生成');
        } catch (error) {
            console.error('生成最终总结失败:', error);
        }
    }

    // 生成单个用户的最终总结
    async generateUserFinalSummary(userId) {
        const user = this.userProfiles.find(u => u.id === userId);
        if (!user) {
            console.error(`找不到用户: ${userId}`);
            return null;
        }

        try {
            // 1. 获取初始立场
            const initialStance = user.initialStance;

            // 2. 获取最终立场(最后一次记录的立场)
            let finalStance = initialStance;
            const userStanceRecords = this.userStances[userId];

            if (userStanceRecords && Object.keys(userStanceRecords).length > 0) {
                // 获取所有立场记录的键,找到最后一个
                const allKeys = Object.keys(userStanceRecords).sort();
                const lastKey = allKeys[allKeys.length - 1];
                finalStance = userStanceRecords[lastKey];
            }

            // 3. 找到转折点(立场变化最大的轮次)
            const turningPoint = this.findTurningPoint(userId);

            // 4. 提取关键影响点(立场变化最大的几个轮次) - 🆕 改为异步等待
            const keyInfluences = await this.extractKeyInfluences(userId);

            // 5. 获取完整辩论历史
            const fullHistory = this.getCurrentHistory();

            // 6. 生成最终意见提示词
            const prompt = this.generateFinalSummaryPrompt(
                user, initialStance, finalStance, fullHistory, keyInfluences, turningPoint
            );

            // 7. 调用DeepSeek API
            const responseText = await this.callDeepSeekAPI(prompt);
            console.log(`${user.name}最终总结原始响应:`, responseText);

            // 8. 解析JSON
            let finalSummaryData;
            try {
                finalSummaryData = JSON.parse(responseText);
            } catch (e) {
                console.log('JSON解析失败，尝试提取:', e);
                const jsonMatch = responseText.match(/\{[\s\S]*\}/);
                if (jsonMatch) {
                    finalSummaryData = JSON.parse(jsonMatch[0]);
                } else {
                    throw new Error('无法解析最终总结结果');
                }
            }

            // 9. 构建完整总结数据
            return {
                userId,
                userName: user.name,
                avatar: user.avatar,
                initialStance,
                finalStance,
                stanceChange: finalStance - initialStance,
                turningPoint,
                keyInfluences,
                finalOpinion: finalSummaryData.finalOpinion || '暂无意见',
                finalStanceText: finalSummaryData.finalStance || this.getStanceText(finalStance)
            };

        } catch (error) {
            console.error(`${user.name}最终总结生成失败:`, error);
            return null;
        }
    }

    // 找到立场变化最大的轮次(转折点)
    findTurningPoint(userId) {
        const userStanceRecords = this.userStances[userId];
        if (!userStanceRecords || Object.keys(userStanceRecords).length < 2) {
            return null;
        }

        const sortedKeys = Object.keys(userStanceRecords).sort();
        let maxChange = 0;
        let turningPointKey = null;
        let turningPointStance = null;

        // 遍历相邻两次记录,找到变化最大的
        for (let i = 1; i < sortedKeys.length; i++) {
            const prevKey = sortedKeys[i - 1];
            const currKey = sortedKeys[i];
            const change = Math.abs(userStanceRecords[currKey] - userStanceRecords[prevKey]);

            if (change > maxChange) {
                maxChange = change;
                turningPointKey = currKey;
                turningPointStance = userStanceRecords[currKey];
            }
        }

        if (turningPointKey) {
            // 解析轮次和发言方 (格式: round3_pro)
            const match = turningPointKey.match(/round(\d+)_(\w+)/);
            if (match) {
                return {
                    round: parseInt(match[1]),
                    botType: match[2],
                    stance: turningPointStance
                };
            }
        }

        return null;
    }

    // 🆕 使用DeepSeek API从用户评论中提取关键论点
    async extractKeyPointFromComment(userComment, botName) {
        const prompt = `从以下用户评论中提取核心观点（60字以内）：

【用户评论】
${userComment}

【要求】
- 提取用户最关注/被打动的核心点
- 保持用户的语气和表达
- 控制在60字以内
- 只输出关键观点本身，不要前缀、引号或额外说明`;

        try {
            const response = await fetch('https://api.deepseek.com/v1/chat/completions', {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                    'Authorization': `Bearer ${this.deepseekApiKey}`
                },
                body: JSON.stringify({
                    model: 'deepseek-chat',
                    messages: [{
                        role: 'user',
                        content: prompt
                    }],
                    temperature: 0.7,
                    max_tokens: 150
                })
            });

            if (!response.ok) {
                console.error('DeepSeek API调用失败:', response.status);
                return null;
            }

            const data = await response.json();
            const extracted = data.choices[0].message.content.trim();
            console.log(`✅ 关键论点提取成功 (${botName}):`, extracted);
            return extracted;

        } catch (error) {
            console.error('关键论点提取失败:', error);
            return null;  // 失败返回null，用于回退
        }
    }

    // 提取关键影响点(从用户评论中提取关键论点)
    async extractKeyInfluences(userId) {
        const userStanceRecords = this.userStances[userId];
        if (!userStanceRecords || Object.keys(userStanceRecords).length === 0) {
            return [];
        }

        // 计算每个轮次的立场变化
        const sortedKeys = Object.keys(userStanceRecords).sort();
        const changes = [];

        for (let i = 1; i < sortedKeys.length; i++) {
            const prevKey = sortedKeys[i - 1];
            const currKey = sortedKeys[i];
            // 保留方向信息，不使用绝对值
            const changeValue = userStanceRecords[currKey] - userStanceRecords[prevKey];

            // 解析轮次和发言方
            const match = currKey.match(/round(\d+)_(\w+)/);
            if (match && Math.abs(changeValue) > 0.05) { // 只记录显著变化（使用绝对值判断）
                changes.push({
                    round: parseInt(match[1]),
                    botType: match[2],
                    key: currKey,
                    changeValue  // 保留正负号
                });
            }
        }

        // 按变化幅度排序（使用绝对值），取前2-3个
        changes.sort((a, b) => Math.abs(b.changeValue) - Math.abs(a.changeValue));
        const topChanges = changes.slice(0, 3);

        // 🆕 使用异步方式提取用户评论中的关键论点
        const extractPromises = topChanges.map(async (change) => {
            // 1. 从 userComments 中找到对应评论
            const userComment = this.userComments[userId]?.find(
                c => c.round === change.round && c.botType === change.botType
            );

            let keyPoint = '';

            if (userComment && userComment.comment) {
                // 2. 调用DeepSeek API提取关键论点
                keyPoint = await this.extractKeyPointFromComment(
                    userComment.comment,
                    change.botType === 'pro' ? '爱保险' : '烦保险'
                );

                // 3. 如果API失败，使用原评论前60字作为回退
                if (!keyPoint) {
                    const cleanText = userComment.comment.replace(/\s+/g, ' ').trim();
                    keyPoint = cleanText.length > 60
                        ? cleanText.substring(0, 60) + '...'
                        : cleanText;
                    console.log(`⚠️ API失败，使用评论原文 (第${change.round}轮)`);
                }
            } else {
                // 4. 如果用户没有评论，显示提示
                keyPoint = '（用户未评论此轮）';
                console.log(`ℹ️ 用户在第${change.round}轮未评论`);
            }

            return {
                round: change.round,
                botType: change.botType,
                botName: change.botType === 'pro' ? '爱保险' : '烦保险',
                stanceChange: change.changeValue,
                keyPoint: keyPoint
            };
        });

        // 并发执行所有API调用
        return await Promise.all(extractPromises);
    }

    // 生成最终总结的提示词
    generateFinalSummaryPrompt(user, initialStance, finalStance, fullHistory, keyInfluences, turningPoint) {
        const totalRounds = this.debateBot.debateHistory.length / 2;
        const stanceChangeValue = finalStance - initialStance;
        const initialStanceText = this.getStanceText(initialStance);
        const finalStanceText = this.getStanceText(finalStance);

        // 构建关键影响点文本
        let influencesText = '';
        if (keyInfluences.length > 0) {
            influencesText = keyInfluences.map((inf, idx) =>
                `${idx + 1}. 第${inf.round}轮${inf.botName}的发言(立场变化${(inf.stanceChange * 100).toFixed(0)}%)`
            ).join('\n');
        } else {
            influencesText = '(立场较为稳定,无明显转折)';
        }

        return `你是${user.name},${user.age}岁,${user.occupation},${user.income}。

【你的个人情况】
家庭状况: ${user.family}
你最关心: ${user.concerns.join('、')}
你的性格: ${user.personality}
背景故事: ${user.background}

【辩论主题】是否应该购买保险

【完整辩论历史】(共${totalRounds}轮)
${fullHistory}

【你的立场变化轨迹】
初始立场: ${initialStanceText} (数值: ${initialStance.toFixed(2)})
最终立场: ${finalStanceText} (数值: ${finalStance.toFixed(2)})
立场变化: ${stanceChangeValue > 0 ? '+' : ''}${(stanceChangeValue * 100).toFixed(0)}%

【对你影响最大的发言】
${influencesText}

【任务】
请以**第一人称**总结你听完整场辩论后的最终观点:

1. **字数要求**: 100-150字
2. **内容要求**:
   - 说明你最终的立场(支持爱保险/烦保险/中立)
   - 说明立场变化的原因(如果有变化)
   - 结合你的个人情况(年龄、收入、家庭)
   - 提到1-2个最打动你的观点
3. **语言风格**: 生活化、真实、像真人在评论区总结观点
4. **避免**: 不要只是复述辩论内容,要表达个人真实感受

【输出格式】(必须是纯JSON,不要有任何其他文字):
{
    "finalOpinion": "听完${totalRounds}轮辩论,我最终的想法是...考虑到我${user.income},${user.family},我觉得...",
    "finalStance": "支持爱保险/支持烦保险/中立摇摆"
}

🔥 现在以${user.name}的身份,总结你的最终观点:`;
    }

    // 显示用户最终总结卡片
    async displayUserFinalSummary(summary) {
        if (!summary) return;

        const {
            userName, avatar, initialStance, finalStance, stanceChange,
            turningPoint, keyInfluences, finalOpinion, finalStanceText
        } = summary;

        // 生成立场文本和颜色
        const getStanceEmoji = (stance) => {
            if (stance < 0.4) return '🔴';
            if (stance > 0.6) return '🟢';
            return '⚪';
        };

        const getStanceLabel = (stance) => {
            if (stance < 0.4) return '偏向烦保险';
            if (stance > 0.6) return '支持爱保险';
            return '摇摆中';
        };

        // 生成中期转折点
        let midStanceHTML = '';
        if (turningPoint) {
            const midEmoji = getStanceEmoji(turningPoint.stance);
            const midLabel = getStanceLabel(turningPoint.stance);
            midStanceHTML = `
                <div class="stance-node">
                    <span class="stance-value">${turningPoint.stance.toFixed(2)} ${midEmoji}</span>
                    <span class="stance-label">(第${turningPoint.round}轮)</span>
                    <span class="stance-sublabel">${midLabel}</span>
                </div>
                <span class="stance-arrow">━━➡━━</span>
            `;
        }

        // 🆕 确定最终立场类别
        let finalStanceClass = 'neutral';
        let finalStanceIcon = '○';
        let finalStanceDisplayText = finalStanceText;

        if (finalStance < 0.4) {
            finalStanceClass = 'con';
            finalStanceIcon = '✗';
            finalStanceDisplayText = '支持烦保险';
        } else if (finalStance > 0.6) {
            finalStanceClass = 'pro';
            finalStanceIcon = '✓';
            finalStanceDisplayText = '支持爱保险';
        } else {
            finalStanceClass = 'neutral';
            finalStanceIcon = '○';
            finalStanceDisplayText = '中立摇摆';
        }

        // 计算百分比变化
        const changePercent = (stanceChange * 100).toFixed(0);
        const changeSign = stanceChange > 0 ? '+' : '';

        // 生成关键影响点列表(增加百分比显示、方向和关键论点)
        let influencesHTML = '';
        if (keyInfluences.length > 0) {
            influencesHTML = keyInfluences.slice(0, 2).map(inf => {
                const changePercent = Math.abs(inf.stanceChange * 100).toFixed(0);
                const sign = inf.stanceChange > 0 ? '+' : '-';
                const arrow = inf.stanceChange > 0 ? '⬆️' : '⬇️';
                return `<li>
                    第${inf.round}轮${inf.botName}的发言
                    <span class="influence-change">(${sign}${changePercent}% ${arrow})</span>
                    <br>
                    <span class="influence-keypoint">关键论点：${inf.keyPoint}</span>
                </li>`;
            }).join('');
        }

        const html = `
        <div class="message user-final-summary">
            <!-- 左栏:头像信息 + 最终立场 -->
            <div class="summary-left-column">
                <div class="user-info-card">
                    <div class="user-avatar-large">${avatar}</div>
                    <div class="user-name-large">${userName}</div>
                    <div class="summary-badge-large">📊 最终总结</div>
                </div>

                <div class="final-stance-block ${finalStanceClass}">
                    <div class="final-stance-main">
                        🎯 最终立场: ${finalStanceDisplayText} ${finalStanceIcon}
                    </div>
                    <div class="final-stance-detail">
                        (立场值: ${finalStance.toFixed(2)} | 变化: ${changeSign}${changePercent}%)
                    </div>
                </div>
            </div>

            <!-- 右栏:最终意见 + 关键影响 -->
            <div class="summary-right-column">
                <div class="final-summary-opinion">
                    <div class="opinion-label">💬 最终意见:</div>
                    <div class="opinion-text">${finalOpinion}</div>
                </div>

                ${influencesHTML ? `
                <div class="final-summary-influences">
                    <div class="influences-label">🔑 关键影响:</div>
                    <ul class="influences-list">
                        ${influencesHTML}
                    </ul>
                </div>
                ` : ''}
            </div>
        </div>
        `;

        this.debateBot.debateMessages.insertAdjacentHTML('beforeend', html);
        this.debateBot.debateMessages.scrollTop = this.debateBot.debateMessages.scrollHeight;

        console.log(`✅ ${userName}的最终总结已显示`);
    }
}
