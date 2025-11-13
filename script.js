// 历史记录存储常量
const HISTORY_STORAGE_KEY = 'debate_history';
const MAX_HISTORY_RECORDS = 10;

class AdvancedDebateBot {
    constructor() {
        this.openaiApiKey = '';
        this.deepseekApiKey = '';
        this.currentTopic = '';
        this.currentRound = 0;
        this.maxRounds = 10;
        this.isDebating = false;
        this.debateHistory = [];
        
        // 🔥 关键修复：消息去重和并发控制
        this.processedMessages = new Set(); // 已处理消息的唯一ID集合
        this.currentSpeaker = null; // 当前发言者：'pro' 或 'con'
        this.speakingInProgress = false; // 防止并发发言
        this.messageCount = 0; // 消息计数
        this.debugMode = true; // 调试模式
        
        this.initializeElements();
        this.attachEventListeners();
        this.loadSavedKeys();

        // [停用] 初始化裁判系统已停用
        // this.judgeSystem = new JudgeSystem(this);

        // 初始化用户评论系统
        this.commentSystem = new UserCommentSystem(this);
    }
    
    initializeElements() {
        // 模态弹窗元素
        this.settingsModal = document.getElementById('settingsModal');
        this.settingsBtn = document.getElementById('settingsBtn');
        this.closeModalBtn = document.getElementById('closeModalBtn');
        this.apiStatusIndicator = document.getElementById('apiStatusIndicator');

        // 历史记录元素
        this.historyBtn = document.getElementById('historyBtn');
        this.historyModal = document.getElementById('historyModal');
        this.closeHistoryModalBtn = document.getElementById('closeHistoryModalBtn');
        this.historyList = document.getElementById('historyList');
        this.emptyHistoryHint = document.getElementById('emptyHistoryHint');
        this.saveDebateBtn = document.getElementById('saveDebate');

        // API密钥元素
        this.openaiApiKeyInput = document.getElementById('openaiApiKey');
        this.deepseekApiKeyInput = document.getElementById('deepseekApiKey');
        this.saveOpenaiKeyBtn = document.getElementById('saveOpenaiKey');
        this.saveDeepseekKeyBtn = document.getElementById('saveDeepseekKey');
        this.openaiKeyStatus = document.getElementById('openaiKeyStatus');
        this.deepseekKeyStatus = document.getElementById('deepseekKeyStatus');

        // 其他元素
        this.topicInput = document.getElementById('debateTopic');
        this.roundsInput = document.getElementById('debateRounds');
        this.startBtn = document.getElementById('startDebate');
        this.stopBtn = document.getElementById('stopDebate');
        this.debateMessages = document.getElementById('debateMessages');
        this.roundCounter = document.getElementById('roundCounter');
        this.statusText = document.getElementById('statusText');
    }
    
    attachEventListeners() {
        // 模态弹窗事件
        this.settingsBtn.addEventListener('click', () => this.openSettingsModal());
        this.closeModalBtn.addEventListener('click', () => this.closeSettingsModal());

        // 历史记录按钮事件
        this.historyBtn.addEventListener('click', () => this.openHistoryModal());
        this.closeHistoryModalBtn.addEventListener('click', () => this.closeHistoryModal());

        // 保存辩论按钮事件
        this.saveDebateBtn.addEventListener('click', () => this.saveCurrentDebate());

        // 点击背景关闭模态弹窗
        this.settingsModal.addEventListener('click', (e) => {
            if (e.target === this.settingsModal) {
                this.closeSettingsModal();
            }
        });

        this.historyModal.addEventListener('click', (e) => {
            if (e.target === this.historyModal) {
                this.closeHistoryModal();
            }
        });

        // ESC键关闭模态弹窗
        document.addEventListener('keydown', (e) => {
            if (e.key === 'Escape') {
                if (this.settingsModal.classList.contains('show')) {
                    this.closeSettingsModal();
                }
                if (this.historyModal.classList.contains('show')) {
                    this.closeHistoryModal();
                }
            }
        });

        // 辩论控制事件
        this.startBtn.addEventListener('click', () => this.startDebate());
        this.stopBtn.addEventListener('click', () => this.stopDebate());
        this.topicInput.addEventListener('keypress', (e) => {
            if (e.key === 'Enter') this.startDebate();
        });

        // 轮次输入框事件
        this.roundsInput.addEventListener('input', (e) => this.validateRounds(e));
        this.roundsInput.addEventListener('keypress', (e) => {
            if (e.key === 'Enter') this.startDebate();
        });

        // API密钥保存事件
        this.saveOpenaiKeyBtn.addEventListener('click', () => this.saveOpenaiKey());
        this.saveDeepseekKeyBtn.addEventListener('click', () => this.saveDeepseekKey());

        // 回车键保存
        this.openaiApiKeyInput.addEventListener('keypress', (e) => {
            if (e.key === 'Enter') this.saveOpenaiKey();
        });
        this.deepseekApiKeyInput.addEventListener('keypress', (e) => {
            if (e.key === 'Enter') this.saveDeepseekKey();
        });
    }
    
    // 加载已保存的密钥
    loadSavedKeys() {
        const savedOpenaiKey = localStorage.getItem('openai_api_key');
        const savedDeepseekKey = localStorage.getItem('deepseek_api_key');
        
        if (savedOpenaiKey) {
            this.openaiApiKey = savedOpenaiKey;
            this.openaiApiKeyInput.value = savedOpenaiKey;
            this.updateKeyStatus('openai', true);
        }
        
        if (savedDeepseekKey) {
            this.deepseekApiKey = savedDeepseekKey;
            this.deepseekApiKeyInput.value = savedDeepseekKey;
            this.updateKeyStatus('deepseek', true);
        }
    }
    
    // 验证轮次输入
    validateRounds(e) {
        const value = parseInt(e.target.value);
        
        if (isNaN(value) || value < 1) {
            e.target.value = 1;
        } else if (value > 20) {
            e.target.value = 20;
        }
        
        // 根据轮次数提供建议
        if (value >= 1 && value <= 20) {
            const hint = e.target.parentElement.querySelector('.rounds-hint');
            if (value <= 3) {
                hint.textContent = '轮 (快速体验)';
                hint.style.color = '#4caf50';
            } else if (value <= 10) {
                hint.textContent = '轮 (推荐设置)';
                hint.style.color = '#2196F3';
            } else {
                hint.textContent = '轮 (深度辩论)';
                hint.style.color = '#ff9800';
            }
        }
    }
    
    // 保存OpenAI密钥
    async saveOpenaiKey() {
        const key = this.openaiApiKeyInput.value.trim();
        if (!key) {
            alert('请输入OpenAI API密钥');
            return;
        }
        
        if (!key.startsWith('sk-')) {
            alert('OpenAI API密钥格式错误，应该以"sk-"开头');
            return;
        }
        
        this.updateKeyStatus('openai', 'testing');
        
        try {
            // 测试密钥有效性
            const isValid = await this.testApiKey('openai', key);
            if (isValid) {
                this.openaiApiKey = key;
                localStorage.setItem('openai_api_key', key);
                this.updateKeyStatus('openai', true);
                this.showSystemMessage('✅ OpenAI API密钥保存成功', 'success');
            } else {
                this.updateKeyStatus('openai', false);
                alert('OpenAI API密钥无效，请检查');
            }
        } catch (error) {
            this.updateKeyStatus('openai', false);
            alert(`OpenAI API密钥验证失败: ${error.message}`);
        }
    }
    
    // 保存DeepSeek密钥
    async saveDeepseekKey() {
        const key = this.deepseekApiKeyInput.value.trim();
        if (!key) {
            alert('请输入DeepSeek API密钥');
            return;
        }
        
        this.updateKeyStatus('deepseek', 'testing');
        
        try {
            // 测试密钥有效性
            const isValid = await this.testApiKey('deepseek', key);
            if (isValid) {
                this.deepseekApiKey = key;
                localStorage.setItem('deepseek_api_key', key);
                this.updateKeyStatus('deepseek', true);
                this.showSystemMessage('✅ DeepSeek API密钥保存成功', 'success');
            } else {
                this.updateKeyStatus('deepseek', false);
                alert('DeepSeek API密钥无效，请检查');
            }
        } catch (error) {
            this.updateKeyStatus('deepseek', false);
            alert(`DeepSeek API密钥验证失败: ${error.message}`);
        }
    }
    
    // 更新密钥状态显示
    updateKeyStatus(provider, status) {
        const statusElement = provider === 'openai' ? this.openaiKeyStatus : this.deepseekKeyStatus;

        if (status === true) {
            statusElement.textContent = '🟢 已配置';
            statusElement.className = 'key-status valid';
        } else if (status === false) {
            statusElement.textContent = '🔴 无效';
            statusElement.className = 'key-status invalid';
        } else if (status === 'testing') {
            statusElement.textContent = '🟡 验证中...';
            statusElement.className = 'key-status testing';
        } else {
            statusElement.textContent = '🔴 未配置';
            statusElement.className = 'key-status';
        }

        // 同时更新顶部状态指示器
        this.updateApiStatusIndicator();
    }

    // 更新API状态指示器
    updateApiStatusIndicator() {
        const openaiConfigured = this.openaiApiKey && this.openaiApiKey.trim() !== '';
        const deepseekConfigured = this.deepseekApiKey && this.deepseekApiKey.trim() !== '';

        if (openaiConfigured && deepseekConfigured) {
            this.apiStatusIndicator.textContent = '🟢';
        } else {
            this.apiStatusIndicator.textContent = '🔴';
        }
    }

    // 打开设置模态弹窗
    openSettingsModal() {
        this.settingsModal.classList.add('show');
        document.body.style.overflow = 'hidden'; // 防止背景滚动
    }

    // 关闭设置模态弹窗
    closeSettingsModal() {
        this.settingsModal.classList.remove('show');
        document.body.style.overflow = ''; // 恢复滚动
    }

    // ============ 历史记录功能 ============

    // 打开历史记录弹窗
    openHistoryModal() {
        this.renderHistoryList();
        this.historyModal.classList.add('show');
        document.body.style.overflow = 'hidden';
    }

    // 关闭历史记录弹窗
    closeHistoryModal() {
        this.historyModal.classList.remove('show');
        document.body.style.overflow = '';
    }

    // 保存当前辩论到历史记录
    saveCurrentDebate() {
        if (this.debateHistory.length === 0) {
            alert('暂无辩论内容可保存');
            return;
        }

        const now = new Date();
        const timestamp = now.getTime();
        const dateTimeStr = this.formatDateTime(now);

        const debateRecord = {
            id: timestamp,
            topic: this.currentTopic || '未命名辩论',
            savedTime: dateTimeStr,
            rounds: this.currentRound,
            maxRounds: this.maxRounds,
            debateHistory: [...this.debateHistory],
            // 保存完整的HTML内容（包括用户评论和最终总结）
            messagesHTML: this.debateMessages.innerHTML
        };

        // 获取现有历史记录
        let history = this.loadHistoryFromStorage();

        // 添加新记录到数组开头
        history.unshift(debateRecord);

        // 限制数量
        if (history.length > MAX_HISTORY_RECORDS) {
            history = history.slice(0, MAX_HISTORY_RECORDS);
            alert(`历史记录已达上限(${MAX_HISTORY_RECORDS}条)，已删除最旧的记录`);
        }

        // 保存到 LocalStorage
        localStorage.setItem(HISTORY_STORAGE_KEY, JSON.stringify(history));

        alert('✅ 辩论已保存到历史记录');
        this.saveDebateBtn.textContent = '✅ 已保存';
        this.saveDebateBtn.disabled = true;
    }

    // 格式化日期时间
    formatDateTime(date) {
        const year = date.getFullYear();
        const month = String(date.getMonth() + 1).padStart(2, '0');
        const day = String(date.getDate()).padStart(2, '0');
        const hours = String(date.getHours()).padStart(2, '0');
        const minutes = String(date.getMinutes()).padStart(2, '0');
        const seconds = String(date.getSeconds()).padStart(2, '0');

        return `${year}-${month}-${day} ${hours}:${minutes}:${seconds}`;
    }

    // 从 LocalStorage 加载历史记录
    loadHistoryFromStorage() {
        try {
            const data = localStorage.getItem(HISTORY_STORAGE_KEY);
            return data ? JSON.parse(data) : [];
        } catch (error) {
            console.error('加载历史记录失败:', error);
            return [];
        }
    }

    // 渲染历史记录列表
    renderHistoryList() {
        const history = this.loadHistoryFromStorage();

        if (history.length === 0) {
            this.historyList.style.display = 'none';
            this.emptyHistoryHint.style.display = 'block';
            return;
        }

        this.historyList.style.display = 'block';
        this.emptyHistoryHint.style.display = 'none';

        this.historyList.innerHTML = history.map(record => `
            <div class="history-item" data-id="${record.id}">
                <div class="history-info">
                    <h4>${record.topic}</h4>
                    <small>保存时间: ${record.savedTime} | 轮次: ${record.rounds}/${record.maxRounds}</small>
                </div>
                <div class="history-actions">
                    <button class="load-btn" onclick="debateBot.loadHistoryDebate(${record.id})">📂 加载</button>
                    <button class="delete-btn" onclick="debateBot.deleteHistoryRecord(${record.id})">🗑️ 删除</button>
                </div>
            </div>
        `).join('');
    }

    // 加载历史辩论
    loadHistoryDebate(id) {
        const history = this.loadHistoryFromStorage();
        const record = history.find(r => r.id === id);

        if (!record) {
            alert('记录不存在');
            return;
        }

        // 确认加载
        if (!confirm(`确定要加载辩论 "${record.topic}" 吗？\n当前页面内容将被清空。`)) {
            return;
        }

        // 重置状态
        this.resetDebate();

        // 恢复数据
        this.currentTopic = record.topic;
        this.currentRound = record.rounds;
        this.maxRounds = record.maxRounds;
        this.debateHistory = [...record.debateHistory];

        // 恢复界面
        this.topicInput.value = record.topic;
        this.roundsInput.value = record.maxRounds;
        this.debateMessages.innerHTML = record.messagesHTML;
        this.roundCounter.textContent = `${record.rounds}`;

        // 显示保存按钮（已加载的辩论可以重新保存）
        this.saveDebateBtn.style.display = 'inline-block';
        this.saveDebateBtn.textContent = '💾 保存本次辩论';
        this.saveDebateBtn.disabled = false;

        // 关闭弹窗
        this.closeHistoryModal();

        alert('✅ 历史辩论已加载');
    }

    // 删除历史记录
    deleteHistoryRecord(id) {
        let history = this.loadHistoryFromStorage();
        history = history.filter(r => r.id !== id);

        localStorage.setItem(HISTORY_STORAGE_KEY, JSON.stringify(history));

        // 刷新列表
        this.renderHistoryList();
    }

    // 重置辩论状态
    resetDebate() {
        this.debateHistory = [];
        this.currentRound = 0;
        this.processedMessages = new Set();
        this.isDebating = false;
        this.speakingInProgress = false;
        this.currentSpeaker = null;
        this.messageCount = 0;

        this.debateMessages.innerHTML = '';
        this.roundCounter.textContent = '0';
        this.statusText.textContent = '等待开始辩论...';

        // 隐藏保存按钮
        this.saveDebateBtn.style.display = 'none';
    }

    // ============ 历史记录功能结束 ============

    // 测试API密钥有效性
    async testApiKey(provider, key) {
        try {
            const url = provider === 'openai' 
                ? 'https://api.openai.com/v1/models'
                : 'https://api.deepseek.com/v1/models';
                
            const response = await fetch(url, {
                method: 'GET',
                headers: {
                    'Authorization': `Bearer ${key}`,
                    'Content-Type': 'application/json'
                }
            });
            
            return response.ok;
        } catch (error) {
            console.error(`${provider} API测试失败:`, error);
            return false;
        }
    }
    
    async startDebate() {
        this.currentTopic = this.topicInput.value.trim();
        
        // 获取用户设置的轮次数
        const userRounds = parseInt(this.roundsInput.value);
        if (isNaN(userRounds) || userRounds < 1 || userRounds > 20) {
            alert('请输入有效的辩论轮次 (1-20轮)');
            this.roundsInput.focus();
            return;
        }
        this.maxRounds = userRounds;
        
        // 检查两个API密钥是否都已配置
        if (!this.openaiApiKey) {
            alert('请先配置OpenAI API密钥（用于爱保险机器人）');
            this.openaiApiKeyInput.focus();
            return;
        }
        
        if (!this.deepseekApiKey) {
            alert('请先配置DeepSeek API密钥（用于烦保险机器人）');
            this.deepseekApiKeyInput.focus();
            return;
        }
        
        if (!this.currentTopic) {
            alert('请输入辩论话题');
            this.topicInput.focus();
            return;
        }
        
        if (this.isDebating) {
            return;
        }
        
        // 🆕 API连接测试
        this.updateStatus('正在测试API连接...');
        const apiTestResult = await this.testApiConnection();
        if (!apiTestResult) {
            this.updateStatus('❌ API连接失败，请检查密钥或网络');
            return;
        }
        
        this.resetDebate();
        this.isDebating = true;
        this.startBtn.disabled = true;
        this.startBtn.textContent = '辩论进行中...';
        this.stopBtn.style.display = 'inline-block';

        // 隐藏保存按钮（辩论开始时）
        this.saveDebateBtn.style.display = 'none';

        this.updateStatus(`✅ 连接成功，辩论开始！(${this.maxRounds}轮)`);
        this.debugLog(`🎯 辩论设置: 话题="${this.currentTopic}", 轮次=${this.maxRounds}`);
        
        // 开始辩论循环
        await this.runDebateLoop();
    }
    
    resetDebate() {
        this.currentRound = 0;
        this.debateHistory = [];
        this.debateMessages.innerHTML = '';
        this.updateRoundCounter();

        // 🔥 关键修复：重置去重状态
        this.processedMessages.clear();
        this.currentSpeaker = null;
        this.speakingInProgress = false;
        this.messageCount = 0;

        // [停用] 重置裁判系统已停用
        // this.judgeSystem.reset();

        // 重置用户评论系统
        this.commentSystem.reset();

        this.debugLog('🔄 辩论状态已重置');
    }
    
    // 🚨 严格修复：绝对顺序控制的辩论循环
    async runDebateLoop() {
        this.debugLog('🚀 辩论循环开始');
        
        for (let round = 1; round <= this.maxRounds && this.isDebating; round++) {
            this.currentRound = round;
            this.updateRoundCounter();
            
            this.debugLog(`📢 第${round}轮开始`);
            
            // 🚨 严格顺序：爱保险先发言，必须完全完成
            this.debugLog(`👤 轮到爱保险发言 (第${round}轮)`);
            const proSuccess = await this.executeSpeechTurn('pro', '爱保险', round);
            
            if (!proSuccess) {
                this.debugLog(`❌ 爱保险发言失败，终止辩论`);
                break;
            }
            
            if (!this.isDebating) {
                this.debugLog(`⏹️ 辩论被中断`);
                break;
            }
            
            // 🚨 强制等待确保爱保险完全完成
            this.debugLog(`⏳ 等待爱保险发言完全结束...`);
            await this.ensureSpeechComplete();

            // 🆕 爱保险发言后生成用户评论
            const proMessage = this.debateHistory.find(m => m.round === round && m.bot === 'pro');
            if (proMessage) {
                this.debugLog(`💬 爱保险发言后用户评论开始`);
                await this.commentSystem.generateSingleSpeechComments(round, 'pro', proMessage.content);
                await this.delay(500); // 评论后短暂延迟
            }

            await this.delay(2000); // 轮次间隔

            // 🚨 严格顺序：烦保险后发言，必须等待前者完成
            this.debugLog(`👤 轮到烦保险发言 (第${round}轮)`);
            const conSuccess = await this.executeSpeechTurn('con', '烦保险', round);
            
            if (!conSuccess) {
                this.debugLog(`❌ 烦保险发言失败，终止辩论`);
                break;
            }
            
            if (!this.isDebating) {
                this.debugLog(`⏹️ 辩论被中断`);
                break;
            }
            
            // 🚨 强制等待确保烦保险完全完成
            this.debugLog(`⏳ 等待烦保险发言完全结束...`);
            await this.ensureSpeechComplete();

            // 🆕 烦保险发言后生成用户评论
            const conMessage = this.debateHistory.find(m => m.round === round && m.bot === 'con');
            if (conMessage) {
                this.debugLog(`💬 烦保险发言后用户评论开始`);
                await this.commentSystem.generateSingleSpeechComments(round, 'con', conMessage.content);
                await this.delay(500); // 评论后短暂延迟
            }

            await this.delay(2000); // 轮次间隔

            // [停用] 实时评判功能已停用
            /*
            if (this.judgeSystem.judgeMode === 'realtime' && this.judgeSystem.zhipuApiKey) {
                const proMsg = this.debateHistory.find(m => m.round === round && m.bot === 'pro');
                const conMsg = this.debateHistory.find(m => m.round === round && m.bot === 'con');

                if (proMsg && conMsg) {
                    this.debugLog(`⚖️ 第${round}轮评判开始`);
                    await this.judgeSystem.judge(round, proMsg.content, conMsg.content);
                    await this.delay(1000); // 评判后短暂延迟
                }
            }
            */

            this.debugLog(`✅ 第${round}轮完成`);
        }
        
        this.debugLog('🏁 辩论循环结束');
        this.endDebate();
    }
    
    // 🔥 新增：确保发言完全完成的方法
    async ensureSpeechComplete() {
        let waitCount = 0;
        const maxWait = 10; // 最多等待10秒
        
        while (this.speakingInProgress && waitCount < maxWait) {
            this.debugLog(`⏳ 确保发言完成... (${waitCount + 1}/${maxWait})`);
            await this.delay(1000);
            waitCount++;
        }
        
        if (this.speakingInProgress) {
            this.debugLog(`⚠️ 发言完成等待超时，强制继续`);
            this.speakingInProgress = false;
            this.currentSpeaker = null;
        } else {
            this.debugLog(`✅ 发言已确认完成`);
        }
    }
    
    // 🔥 严格修复：完全同步的发言执行方法
    async executeSpeechTurn(botType, botName, round) {
        const messageId = `${botType}-${round}-${Date.now()}`;
        
        // 🚨 关键修复：严格的原子性检查和锁定
        if (this.speakingInProgress) {
            this.debugLog(`❌ 发言被阻止 - 另一方正在发言: ${botName}，当前发言者: ${this.currentSpeaker || '未知'}`);
            this.debugLog(`⏳ 强制等待当前发言完成...`);
            await this.waitForSpeechComplete(60000); // 最多等待60秒
            
            // 二次检查确保真正释放
            if (this.speakingInProgress) {
                this.debugLog(`🚨 强制释放发言锁 - 等待超时`);
                this.speakingInProgress = false;
                this.currentSpeaker = null;
            }
        }
        
        // 双重检查防止重复
        if (this.processedMessages.has(messageId)) {
            this.debugLog(`⚠️ 消息已处理，跳过: ${messageId}`);
            return false;
        }
        
        // 🚨 严格锁定 - 设置发言状态（原子操作）
        this.speakingInProgress = true;
        this.currentSpeaker = botType;
        this.processedMessages.add(messageId);
        
        this.debugLog(`🔒 ${botName} 获得发言权 (${messageId})`);
        this.updateStatusMonitor(); // 立即更新状态监控
        
        try {
            // 🚨 关键：确保API调用完全完成后才释放锁
            this.debugLog(`🎯 ${botName} 开始发言...`);
            const response = await this.getBotResponseWithRetry(botType, botName, round, messageId);
            
            // 🚨 强制等待确保消息完全处理完成
            if (response !== null) {
                // 🔥 新增：严格的发言完成确认
                this.debugLog(`📝 ${botName} 生成回答完成，长度: ${response.length}字`);
                
                // 确保UI完全更新
                await this.delay(1000); // 增加等待时间确保完全处理
                
                // 最终确认发言状态
                this.debugLog(`✅ ${botName} 发言流程完全完成，准备释放发言权`);
                
                return true;
            } else {
                this.debugLog(`❌ ${botName} 发言失败 - API返回null`);
                return false;
            }
        } catch (error) {
            this.debugLog(`❌ ${botName} 发言异常: ${error.message}`);
            return false;
        } finally {
            // 🚨 确保状态重置（无论成功或失败）
            const wasInProgress = this.speakingInProgress;
            const previousSpeaker = this.currentSpeaker;
            
            this.speakingInProgress = false;
            this.currentSpeaker = null;
            
            if (wasInProgress) {
                this.debugLog(`🔓 ${botName} 释放发言权 (之前状态: ${previousSpeaker || '无'})`);
            } else {
                this.debugLog(`⚠️ ${botName} 发言权已经释放`);
            }
            
            this.updateStatusMonitor(); // 立即更新状态监控

            // [停用] 即时点评模式已停用
            /*
            if (this.judgeSystem.judgeMode === 'instant' && this.judgeSystem.zhipuApiKey && wasInProgress) {
                // 获取刚才发言的内容
                const lastMessage = this.debateHistory[this.debateHistory.length - 1];
                if (lastMessage && lastMessage.bot === botType) {
                    this.debugLog(`🎯 触发即时点评: ${botName}`);
                    // 异步调用，不等待完成，不阻塞下一方发言
                    this.judgeSystem.instantFeedback(botType, botName, lastMessage.content, round)
                        .catch(err => {
                            console.error('⚠️ 即时点评失败:', err);
                            this.debugLog(`⚠️ 即时点评失败: ${err.message}`);
                        });
                }
            }
            */

            // 🔥 新增：额外的状态确认
            await this.delay(200); // 短暂延迟确保状态完全更新
            this.debugLog(`🔍 发言权释放确认 - 当前状态: ${this.speakingInProgress ? '占用' : '空闲'}`);
        }
    }
    
    // 🔥 新增：等待发言完成的方法
    async waitForSpeechComplete(maxWaitTime = 30000) {
        const startTime = Date.now();
        while (this.speakingInProgress && (Date.now() - startTime) < maxWaitTime) {
            this.debugLog(`⏳ 等待当前发言完成... (${this.currentSpeaker || '未知'})`);
            await this.delay(1000);
        }
        
        if (this.speakingInProgress) {
            this.debugLog(`⚠️ 等待超时，强制释放发言锁`);
            this.speakingInProgress = false;
            this.currentSpeaker = null;
        }
    }
    
    // 🚨 严格修复：确保完全完成的机器人响应方法
    async getBotResponseWithRetry(botType, botName, round, messageId, maxRetries = 3) {
        this.updateStatus(`${botName}正在思考...`, 'thinking');
        this.debugLog(`🤔 ${botName} 开始API调用 (轮次${round})`);

        for (let attempt = 1; attempt <= maxRetries; attempt++) {
            try {
                this.debugLog(`🔄 ${botName} 尝试 ${attempt}/${maxRetries}`);
                const prompt = this.generateEnhancedPrompt(botType, round);
                const apiResult = await this.callOpenAIWithRetry(prompt, botType);

                if (apiResult && apiResult.success) {
                    this.debugLog(`📡 ${botName} API响应已收到并验证完整`);
                    const messageData = {
                        bot: botType,
                        content: apiResult.content,
                        round: round,
                        timestamp: new Date().toLocaleTimeString(),
                        messageId: messageId
                    };

                    const added = this.addMessageAtomic(messageData, botName);
                    if (added) {
                        await this.delay(300);
                        this.updateStatus(`${botName}发言完毕`, 'success');
                        this.debugLog(`✅ ${botName} 完全完成 - 消息已添加并显示 (${messageId})`);
                        return apiResult.content;
                    } else {
                        this.debugLog(`⚠️ ${botName} 消息重复，已跳过 (${messageId})`);
                        return apiResult.content; // API调用成功，但消息重复
                    }
                } else {
                    // 这种情况理论上不应该发生，因为不成功会抛出错误
                    this.debugLog(`⚠️ ${botName} API返回空响应或未成功`);
                }
            } catch (error) {
                console.warn(`${botName} 尝试 ${attempt}/${maxRetries} 失败:`, error.message);
                this.debugLog(`❌ ${botName} API调用异常: ${error.message}`);

                if (attempt === maxRetries) {
                    const errorMsg = `❌ ${botName}发言失败，已重试${maxRetries}次。内容可能不完整或生成失败。`;
                    this.addMessageAtomic({
                        bot: botType,
                        content: errorMsg,
                        round: round,
                        timestamp: new Date().toLocaleTimeString(),
                        messageId: `${messageId}-error`
                    }, botName);
                    this.updateStatus(`${botName}连接失败`, 'error');
                    this.debugLog(`❌ ${botName} 最终失败`);
                    return null;
                }

                this.updateStatus(`${botName}重试中... (${attempt}/${maxRetries})`, 'retry');
                this.debugLog(`🔄 ${botName} 准备重试，等待 ${Math.pow(2, attempt)} 秒`);
                await this.delay(Math.pow(2, attempt) * 1000);
            }
        }

        this.debugLog(`❌ ${botName} 所有尝试均失败`);
        return null;
    }
    
    // 🔥 新增：原子性消息添加方法
    addMessageAtomic(messageData, botName) {
        // 检查是否已存在相同轮次和机器人的消息
        const exists = this.debateHistory.find(
            msg => msg.bot === messageData.bot && msg.round === messageData.round
        );
        
        if (exists) {
            this.debugLog(`⚠️ 发现重复消息: ${messageData.bot}-${messageData.round}`);
            return false; // 已存在，不添加
        }
        
        // 原子性添加到历史记录和UI
        this.debateHistory.push(messageData);
        this.messageCount++;
        this.addMessageToUI(messageData, botName);
        
        this.debugLog(`✅ 消息已添加: ${messageData.bot}-${messageData.round} (总计${this.messageCount}条)`);
        this.updateStatusMonitor(); // 更新消息计数显示
        return true;
    }
    
    // 🆕 增强提示词，要求具体数据和案例
    generateEnhancedPrompt(botType, round) {
        const baseContext = `你正在参与一场关于"${this.currentTopic}"的辩论。这是第${round}轮发言。`;
        
        let rolePrompt = '';
        if (botType === 'pro') {
            rolePrompt = `你是"爱保险"机器人，支持购买保险的观点。
🚫 禁止使用"尊敬的评委"、"在座的各位"、"我代表"等演讲式开场白，直接进入论点。

你必须：
1. 提供具体的数据、统计信息或真实案例作为论据支撑
2. 基于事实和逻辑进行论证，避免空洞的理论
3. 可以引用保险行业报告、理赔案例、风险统计等具体信息
4. 针对对方观点进行有理有据的反驳
5. 语言简洁有力，采用辩论风格（直接、犀利、有说服力）
6. 字数控制在300-500字之间，确保观点表达完整`;
        } else {
            rolePrompt = `你是"烦保险"机器人，质疑购买保险的观点。
🚫 禁止使用"尊敬的评委"、"在座的各位"、"我代表"等演讲式开场白，直接进入论点。

你必须：
1. 提供具体的数据、统计信息或真实案例作为论据支撑
2. 基于事实和逻辑进行论证，避免空洞的理论
3. 可以引用保险拒赔案例、投资收益对比、费用分析等具体信息
4. 针对对方观点进行有理有据的反驳
5. 语言简洁有力，采用辩论风格（直接、犀利、有说服力）
6. 字数控制在300-500字之间，确保观点表达完整`;
        }
        
        // 🔥 激进修复：为GPT-4添加更严格的指令
        if (botType === 'pro') {
            rolePrompt += `\n🔥 **重要指令**：你的回答必须是一个完整的段落，以句号、问号或感叹号结尾。绝不能在句子中间截断。`
        }

        // 构建辩论历史上下文
        let historyContext = '';
        if (this.debateHistory.length > 0) {
            historyContext = '\n\n=== 辩论历史 ===\n';
            this.debateHistory.slice(-4).forEach((entry) => { // 只取最近4条
                const name = entry.bot === 'pro' ? '爱保险' : '烦保险';
                historyContext += `${name}（第${entry.round}轮）：${entry.content}\n\n`;
            });
            historyContext += '=== 请基于以上内容进行回应 ===';
        }
        
        const requirements = `\n\n📋 发言要求：
• 必须包含至少一个具体的数据、百分比、金额或统计信息
• 必须举出一个真实的案例、场景或例子
• 提供清晰的逻辑推理过程
• 字数：150-250字（重要！）
• 🎯 辩论风格：直接、有力、专业，但不要使用演讲式开场白
• 🚫 严禁："尊敬的评委"、"各位"、"我代表XX机器人"等表述
• ✅ 直接开始：直接陈述观点、数据或反驳对方`;

        return baseContext + '\n\n' + rolePrompt + historyContext + requirements;
    }
    
    // 🆕 API连接测试（支持多个API）
    async testApiConnection() {
        try {
            let openaiOk = false;
            let deepseekOk = false;
            
            // 测试OpenAI API（用于爱保险 - GPT-4）
            try {
                const openaiTest = await fetch('https://api.openai.com/v1/models', {
                    method: 'GET',
                    headers: {
                        'Authorization': `Bearer ${this.openaiApiKey}`,
                        'Content-Type': 'application/json'
                    }
                });
                openaiOk = openaiTest.ok;
            } catch (error) {
                console.warn('OpenAI API测试失败:', error);
            }
            
            // 测试DeepSeek API（用于烦保险）
            try {
                const deepseekTest = await fetch('https://api.deepseek.com/v1/models', {
                    method: 'GET',
                    headers: {
                        'Authorization': `Bearer ${this.deepseekApiKey}`,
                        'Content-Type': 'application/json'
                    }
                });
                deepseekOk = deepseekTest.ok;
            } catch (error) {
                console.warn('DeepSeek API测试失败:', error);
            }
            
            if (openaiOk && deepseekOk) {
                this.showSystemMessage('✅ API连接测试成功 (OpenAI + DeepSeek)', 'success');
                return true;
            } else if (openaiOk) {
                this.showSystemMessage('⚠️ 仅OpenAI API可用，DeepSeek将使用备用方案', 'warning');
                return true;
            } else if (deepseekOk) {
                this.showSystemMessage('⚠️ 仅DeepSeek API可用，OpenAI将使用备用方案', 'warning');
                return true;
            } else {
                throw new Error('两个API都无法连接，请检查密钥配置');
            }
            
        } catch (error) {
            console.error('API连接测试失败:', error);
            this.showSystemMessage(`❌ API连接失败: ${error.message}`, 'error');
            return false;
        }
    }
    
    // 🆕 增强的API调用（带重试）
    async callOpenAIWithRetry(prompt, botType) {
        const model = botType === 'pro' ? 'gpt-4' : 'deepseek-chat';
        const apiKey = botType === 'pro' ? this.openaiApiKey : this.deepseekApiKey;
        
        const requestBody = {
            model: model,
            messages: [
                {
                    role: 'system',
                    content: '你是一个专业的辩论参与者，擅长用具体数据和真实案例进行理性分析和逻辑论证。'
                },
                {
                    role: 'user',
                    content: prompt
                }
            ],
            max_tokens: 1500, // 🔥 修复：大幅增加token限制确保发言完整（约1000字）
            temperature: 0.7,
            presence_penalty: 0.1,
            frequency_penalty: 0.1
        };
        
        // 根据模型选择不同的API端点和密钥
        const apiUrl = model === 'deepseek-chat' 
            ? 'https://api.deepseek.com/v1/chat/completions'
            : 'https://api.openai.com/v1/chat/completions';
            
        const response = await fetch(apiUrl, {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
                'Authorization': `Bearer ${apiKey}`
            },
            body: JSON.stringify(requestBody)
        });
        
        if (!response.ok) {
            const errorText = await response.text();
            const apiProvider = model === 'deepseek-chat' ? 'DeepSeek' : 'OpenAI';
            
            if (response.status === 401) {
                throw new Error(`${apiProvider} API密钥无效或已过期`);
            } else if (response.status === 429) {
                throw new Error(`${apiProvider} 请求频率过高，请稍后重试`);
            } else if (response.status === 500) {
                throw new Error(`${apiProvider} 服务器内部错误`);
            } else if (response.status === 404 && model === 'deepseek-chat') {
                throw new Error('DeepSeek模型不存在，请检查模型名称');
            } else {
                throw new Error(`${apiProvider} API调用失败: ${response.status} - ${errorText}`);
            }
        }
        
        const data = await response.json();
        
        if (!data.choices || !data.choices[0] || !data.choices[0].message) {
            throw new Error('API返回数据格式异常');
        }
        
        const content = data.choices[0].message.content.trim();
        const finishReason = data.choices[0].finish_reason;
        
        // 🔥 关键修复：检查finish_reason
        if (finishReason === 'length') {
            this.debugLog(`🚨 发言因长度限制被截断！finish_reason: ${finishReason}, 内容长度: ${content.length}`);
            throw new Error('发言被截断(token限制)，触发重试');
        }

        // 🔥 激进修复：强制检查完整性，不完整则重试
        if (!this.isResponseComplete(content)) {
            this.debugLog(`🚨 检测到发言不完整，强制触发重试。finish_reason: ${finishReason}, 内容长度: ${content.length}`);
            throw new Error('发言内容不完整，强制重试');
        }
        
        this.debugLog(`✅ API返回成功，finish_reason: ${finishReason}, 内容长度: ${content.length}字`);
        
        // 🔥 调试：输出完整内容用于检查
        if (this.debugMode) {
            this.debugLog(`📄 API返回完整内容：
${content.substring(0, 200)}${content.length > 200 ? '...' : ''}`);
            this.debugLog(`📄 内容结尾：...${content.substring(Math.max(0, content.length - 50))}`);
        }
        
        return { content, success: true };
    }
    
    // 🔥 新增：检查发言完整性的方法
    isResponseComplete(content) {
        const trimmed = content.trim();
        
        // 检查是否以完整的句子结束（中英文标点）
        const endsWithPunctuation = /[。！？.!?]$/.test(trimmed);
        
        // 检查是否明显被截断（以逗号、顿号、字母、数字结尾）
        const endsIncomplete = /[，,、；;]$/.test(trimmed);
        
        // 检查长度是否过短（小于100字可能是截断）
        const tooShort = trimmed.length < 100;
        
        // 🔥 关键：检查是否在句子中间被截断
        // 如果最后一个字符是中文字符但不是标点，可能被截断
        const lastChar = trimmed.charAt(trimmed.length - 1);
        const isChineseChar = /[\u4e00-\u9fa5]/.test(lastChar);
        const isChinesePunctuation = /[。！？、，；：""''（）【】《》]/.test(lastChar);
        const midSentenceCut = isChineseChar && !isChinesePunctuation;
        
        if (!endsWithPunctuation || endsIncomplete || tooShort || midSentenceCut) {
            this.debugLog(`📝 发言完整性检查失败: 
                - 以标点结尾: ${endsWithPunctuation}
                - 不完整结尾: ${endsIncomplete}  
                - 长度过短: ${tooShort} (${trimmed.length}字)
                - 句中截断: ${midSentenceCut} (最后字符: '${lastChar}')`);
            return false;
        }
        
        return true;
    }
    
    // 🔥 修复后的消息显示方法 - 增加打字效果和头像晃动
    addMessageToUI(messageData, botName) {
        const messageDiv = document.createElement('div');
        messageDiv.className = `message ${messageData.bot === 'pro' ? 'pro' : 'con'}-insurance`;
        messageDiv.setAttribute('data-message-id', messageData.messageId); // 添加唯一标识

        const avatar = messageData.bot === 'pro' ? '🐷' : '🐶';
        const wordCount = messageData.content.length;

        messageDiv.innerHTML = `
            <div class="message-avatar-wrapper">
                <div class="message-avatar" data-avatar-id="${messageData.messageId}">${avatar}</div>
                <div class="message-name">${botName}</div>
            </div>
            <div class="message-body">
                <div class="message-header">
                    <div class="message-meta">
                        <span class="message-round">第${messageData.round}轮</span>
                        <span class="message-time">${messageData.timestamp}</span>
                        <span class="message-count">${wordCount}字</span>
                        ${this.debugMode ? `<span class="message-id" style="font-size:10px;color:#666;">[${messageData.messageId.slice(-8)}]</span>` : ''}
                    </div>
                </div>
                <div class="message-content" data-content-id="${messageData.messageId}"></div>
            </div>
        `;

        this.debateMessages.appendChild(messageDiv);
        this.debateMessages.scrollTop = this.debateMessages.scrollHeight;

        // 添加淡入动画效果
        setTimeout(() => {
            messageDiv.style.opacity = '1';
            messageDiv.style.transform = 'translateY(0)';
        }, 100);

        // 🆕 启动打字效果（异步，不阻塞）
        setTimeout(() => {
            this.typeWriterEffect(messageData.messageId, messageData.content);
        }, 200);
    }

    // 🆕 打字机效果 - 逐字显示并晃动头像
    async typeWriterEffect(messageId, fullText) {
        const contentElement = document.querySelector(`[data-content-id="${messageId}"]`);
        const avatarElement = document.querySelector(`[data-avatar-id="${messageId}"]`);

        if (!contentElement || !avatarElement) {
            console.warn('找不到内容或头像元素，跳过打字效果');
            contentElement.textContent = fullText;
            return;
        }

        // 🎯 根据文字长度动态计算打字速度
        // 公式：总时长 = 文字长度 * 每字耗时（目标3-5秒完成）
        const targetDuration = Math.min(Math.max(3000, fullText.length * 15), 8000); // 3-8秒
        const charDelay = targetDuration / fullText.length; // 每个字的延迟时间

        this.debugLog(`📝 开始打字效果: ${fullText.length}字, 预计${(targetDuration/1000).toFixed(1)}秒, 每字${charDelay.toFixed(1)}ms`);

        // ✨ 开始晃动头像
        avatarElement.classList.add('speaking');

        let currentText = '';
        for (let i = 0; i < fullText.length; i++) {
            currentText += fullText[i];
            contentElement.textContent = currentText;

            // 自动滚动到底部
            this.debateMessages.scrollTop = this.debateMessages.scrollHeight;

            // 等待下一个字符
            await this.delay(charDelay);
        }

        // ✨ 停止晃动头像
        avatarElement.classList.remove('speaking');

        this.debugLog(`✅ 打字效果完成: ${fullText.length}字`);
    }
    
    // 🚨 增强调试日志和实时状态更新
    debugLog(message) {
        if (this.debugMode) {
            const timestamp = new Date().toLocaleTimeString();
            console.log(`[${timestamp}] 🐛 ${message}`);
            
            // 在页面上显示调试信息
            if (document.getElementById('debugPanel')) {
                const debugPanel = document.getElementById('debugPanel');
                const logDiv = document.createElement('div');
                logDiv.textContent = `${timestamp} - ${message}`;
                logDiv.style.fontSize = '11px';
                logDiv.style.color = '#666';
                logDiv.style.marginBottom = '1px';
                logDiv.style.padding = '1px 0';
                
                // 重要消息高亮
                if (message.includes('❌') || message.includes('错误') || message.includes('失败')) {
                    logDiv.style.color = '#d32f2f';
                    logDiv.style.fontWeight = 'bold';
                } else if (message.includes('✅') || message.includes('成功') || message.includes('完成')) {
                    logDiv.style.color = '#388e3c';
                } else if (message.includes('🔒') || message.includes('🔓') || message.includes('发言权')) {
                    logDiv.style.color = '#1976d2';
                    logDiv.style.fontWeight = 'bold';
                }
                
                debugPanel.appendChild(logDiv);
                debugPanel.scrollTop = debugPanel.scrollHeight;
                
                // 保持日志数量在合理范围内
                const logs = debugPanel.children;
                if (logs.length > 100) {
                    debugPanel.removeChild(logs[1]); // 保留标题
                }
            }
            
            // 🚨 更新实时状态监控
            this.updateStatusMonitor();
        }
    }
    
    // 🚨 新增：实时状态监控更新
    updateStatusMonitor() {
        const speakingStatusElement = document.getElementById('speakingStatus');
        const currentSpeakerElement = document.getElementById('currentSpeakerStatus');
        const messageCountElement = document.getElementById('messageCountStatus');
        const roundStatusElement = document.getElementById('roundStatus');
        
        if (speakingStatusElement) {
            if (this.speakingInProgress) {
                speakingStatusElement.textContent = '🔒 占用';
                speakingStatusElement.style.color = '#f44336';
            } else {
                speakingStatusElement.textContent = '🔓 空闲';
                speakingStatusElement.style.color = '#4CAF50';
            }
        }
        
        if (currentSpeakerElement) {
            if (this.currentSpeaker === 'pro') {
                currentSpeakerElement.textContent = '💼 爱保险';
                currentSpeakerElement.style.color = '#2196F3';
            } else if (this.currentSpeaker === 'con') {
                currentSpeakerElement.textContent = '🚫 烦保险';
                currentSpeakerElement.style.color = '#FF5722';
            } else {
                currentSpeakerElement.textContent = '无';
                currentSpeakerElement.style.color = '#9E9E9E';
            }
        }
        
        if (messageCountElement) {
            messageCountElement.textContent = this.messageCount || 0;
        }
        
        if (roundStatusElement) {
            roundStatusElement.textContent = `${this.currentRound}/${this.maxRounds}`;
        }
    }
    
    // 🆕 系统消息显示
    showSystemMessage(content, type = 'info') {
        const messageDiv = document.createElement('div');
        messageDiv.className = `message system-message ${type}`;
        
        const icon = type === 'error' ? '❌' : 
                    type === 'success' ? '✅' : 
                    type === 'warning' ? '⚠️' : 'ℹ️';
        
        messageDiv.innerHTML = `
            <div class="message-content system-content">
                <span class="system-icon">${icon}</span>
                ${content}
            </div>
        `;
        
        this.debateMessages.appendChild(messageDiv);
        this.debateMessages.scrollTop = this.debateMessages.scrollHeight;
        
        // 自动滚动到底部
        setTimeout(() => {
            messageDiv.style.opacity = '1';
            messageDiv.style.transform = 'translateY(0)';
        }, 100);
    }
    
    updateRoundCounter() {
        this.roundCounter.textContent = this.currentRound;
    }
    
    // 🆕 增强的状态更新
    updateStatus(text, type = 'info') {
        this.statusText.innerHTML = text;
        
        // 根据状态类型添加不同的样式和图标
        this.statusText.className = `status-text ${type}`;
        
        if (type === 'thinking') {
            this.statusText.innerHTML += '<div class="loading"></div>';
        } else if (type === 'success') {
            this.statusText.innerHTML = '✅ ' + text;
        } else if (type === 'error') {
            this.statusText.innerHTML = '❌ ' + text;
        } else if (type === 'retry') {
            this.statusText.innerHTML = '🔄 ' + text;
        }
    }
    
    // 🆕 增强的辩论结束
    endDebate() {
        this.isDebating = false;
        this.currentSpeaker = null;
        this.speakingInProgress = false;
        this.startBtn.disabled = false;
        this.startBtn.textContent = '开始新辩论';
        this.stopBtn.style.display = 'none';
        
        // 生成辩论统计
        const proMessages = this.debateHistory.filter(msg => msg.bot === 'pro').length;
        const conMessages = this.debateHistory.filter(msg => msg.bot === 'con').length;
        const totalWords = this.debateHistory.reduce((sum, msg) => sum + msg.content.length, 0);
        
        this.updateStatus(`🏁 辩论结束！共${this.currentRound}轮，${this.messageCount}条消息`, 'success');
        
        // 添加结束统计消息
        const endDiv = document.createElement('div');
        endDiv.className = 'message debate-summary';
        endDiv.innerHTML = `
            <div class="message-content summary-content">
                <div class="summary-header">
                    <h3>🏁 辩论总结</h3>
                </div>
                <div class="summary-stats">
                    <div class="stat-item">
                        <span class="stat-label">总轮次：</span>
                        <span class="stat-value">${this.currentRound}轮</span>
                    </div>
                    <div class="stat-item">
                        <span class="stat-label">爱保险发言：</span>
                        <span class="stat-value">${proMessages}次</span>
                    </div>
                    <div class="stat-item">
                        <span class="stat-label">烦保险发言：</span>
                        <span class="stat-value">${conMessages}次</span>
                    </div>
                    <div class="stat-item">
                        <span class="stat-label">总字数：</span>
                        <span class="stat-value">${totalWords}字</span>
                    </div>
                </div>
                <div class="summary-footer">
                    <em>💡 理性思考，智慧碰撞！感谢两位AI的精彩表现 ✨</em>
                </div>
            </div>
        `;
        
        this.debateMessages.appendChild(endDiv);
        this.debateMessages.scrollTop = this.debateMessages.scrollHeight;

        // [停用] 显示裁判最终总结已停用
        /*
        if (this.judgeSystem.judgeMode !== 'disabled' && this.judgeSystem.zhipuApiKey && this.judgeSystem.scores.pro.length > 0) {
            this.judgeSystem.displayFinalSummary();
        } else if (this.judgeSystem.judgeMode === 'final' && this.judgeSystem.zhipuApiKey) {
            // 最终评判模式：在辩论结束后统一评判
            this.performFinalJudgment();
        }
        */

        // 🆕 生成用户立场变化总结
        if (this.commentSystem.selectedUsers.length > 0) {
            this.debugLog('📊 开始生成用户立场总结');
            this.commentSystem.generateFinalSummary();
        }

        // 显示保存按钮（辩论结束时）
        this.saveDebateBtn.style.display = 'inline-block';
        this.saveDebateBtn.textContent = '💾 保存本次辩论';
        this.saveDebateBtn.disabled = false;
    }

    // [停用] 执行最终评判已停用（适用于final模式）
    /*
    async performFinalJudgment() {
        if (this.debateHistory.length === 0) {
            return;
        }

        this.updateStatus('⚖️ 裁判正在进行最终评判...');

        // 将所有轮次的内容整合起来评判
        for (let round = 1; round <= this.currentRound; round++) {
            const proMessage = this.debateHistory.find(m => m.round === round && m.bot === 'pro');
            const conMessage = this.debateHistory.find(m => m.round === round && m.bot === 'con');

            if (proMessage && conMessage) {
                await this.judgeSystem.judge(round, proMessage.content, conMessage.content);
                await this.delay(500); // 每轮评判间隔
            }
        }

        // 显示最终总结
        this.judgeSystem.displayFinalSummary();
    }
    */

    // 🆕 强制结束辩论方法
    stopDebate() {
        if (!this.isDebating) {
            return;
        }
        
        this.debugLog('🛑 用户强制结束辩论');
        
        // 立即停止辩论状态
        this.isDebating = false;
        this.speakingInProgress = false;
        this.currentSpeaker = null;
        
        // 更新UI状态
        this.startBtn.disabled = false;
        this.startBtn.textContent = '开始新辩论';
        this.stopBtn.style.display = 'none';

        // 显示保存按钮（强制结束后也可以保存）
        if (this.debateHistory.length > 0) {
            this.saveDebateBtn.style.display = 'inline-block';
            this.saveDebateBtn.textContent = '💾 保存本次辩论';
            this.saveDebateBtn.disabled = false;
        }

        // 显示强制结束消息
        this.showSystemMessage('⏹️ 辩论已被用户强制结束', 'warning');
        this.updateStatus('⏹️ 辩论已强制结束', 'warning');
        
        // 添加强制结束统计
        const proMessages = this.debateHistory.filter(msg => msg.bot === 'pro').length;
        const conMessages = this.debateHistory.filter(msg => msg.bot === 'con').length;
        const totalWords = this.debateHistory.reduce((sum, msg) => sum + msg.content.length, 0);
        
        // 添加强制结束总结
        const stopDiv = document.createElement('div');
        stopDiv.className = 'message debate-summary forced-stop';
        stopDiv.innerHTML = `
            <div class="message-content summary-content">
                <div class="summary-header">
                    <h3>⏹️ 辩论强制结束</h3>
                </div>
                <div class="summary-stats">
                    <div class="stat-item">
                        <span class="stat-label">进行轮次：</span>
                        <span class="stat-value">${this.currentRound}轮</span>
                    </div>
                    <div class="stat-item">
                        <span class="stat-label">爱保险发言：</span>
                        <span class="stat-value">${proMessages}次</span>
                    </div>
                    <div class="stat-item">
                        <span class="stat-label">烦保险发言：</span>
                        <span class="stat-value">${conMessages}次</span>
                    </div>
                    <div class="stat-item">
                        <span class="stat-label">总字数：</span>
                        <span class="stat-value">${totalWords}字</span>
                    </div>
                </div>
                <div class="summary-footer">
                    <em>⚡ 辩论虽然提前结束，但观点的碰撞依然精彩！</em>
                </div>
            </div>
        `;
        
        this.debateMessages.appendChild(stopDiv);
        this.debateMessages.scrollTop = this.debateMessages.scrollHeight;
        
        this.debugLog('✅ 强制结束完成，状态已重置');
    }
    
    delay(ms) {
        return new Promise(resolve => setTimeout(resolve, ms));
    }
}

// 🆕 初始化优化版应用
// 🔥 全局变量：暴露到window以便调试脚本访问
let debateBot;

document.addEventListener('DOMContentLoaded', () => {
    debateBot = new AdvancedDebateBot();
    // 暴露到全局作用域
    window.debateBot = debateBot;
    console.log('✅ debateBot已初始化并暴露到全局作用域');
});

// 添加一些默认话题建议
document.addEventListener('DOMContentLoaded', () => {
    const topicInput = document.getElementById('debateTopic');
    const suggestions = [
        '是否应该购买商业保险',
        '年轻人是否需要买保险',
        '保险是投资还是消费',
        '网上买保险是否靠谱',
        '保险公司是否值得信任'
    ];
    
    topicInput.addEventListener('focus', () => {
        if (!topicInput.value) {
            const randomSuggestion = suggestions[Math.floor(Math.random() * suggestions.length)];
            topicInput.placeholder = `例如：${randomSuggestion}`;
        }
    });
});