# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## 项目概述

这是一个**AI辩论模拟器** Web应用，让两个由不同大语言模型(GPT-4和DeepSeek)驱动的AI机器人进行自动化辩论。

- **正方辩手(爱保险)**: 使用GPT-4，支持购买宠物保险
- **反方辩手(烦保险)**: 使用DeepSeek，质疑购买宠物保险

> **⚠️ 重要提示：裁判功能已停用**
>
> 智谱AI裁判功能已被注释停用。相关代码保留在注释中以备将来恢复：
> - `index.html` 中的裁判UI（已注释）
> - `script.js` 中的裁判集成代码（已注释）
> - `styles.css` 中的裁判样式（已注释）
> - `judge-system.js` 和 `test-judge.html` 已被删除
>
> 当前系统保留的功能：
> - ✅ AI双方辩论（爱保险 vs 烦保险）
> - ✅ 用户立场追踪系统（使用DeepSeek API）
> - ✅ 用户评论和最终总结

## 核心架构

### 1. 主要文件结构

- `index.html` - 主页面，包含UI布局和调试面板
- `script.js` - 核心逻辑，单一类 `AdvancedDebateBot` 管理全部功能
- `styles.css` - 完整样式定义
- `README.md` - 详细的项目文档和使用说明

### 2. 核心类: AdvancedDebateBot

**关键属性**:
- `speakingInProgress` - 并发锁，防止双方同时发言
- `currentSpeaker` - 当前发言者('pro'或'con')
- `debateHistory` - 完整对话历史数组
- `processedMessages` - Set类型，防止消息重复处理
- `maxRounds` - 辩论轮次(1-20)

**核心流程**:
1. API密钥验证与存储(localStorage)
2. 严格的回合制控制(锁机制)
3. 双AI交替发言(pro -> con -> pro...)
4. 完整性保障(检测finish_reason，必要时重试)
5. 实时UI更新和调试日志

### 3. 关键技术设计

**并发控制机制**:
```javascript
// 发言前获取锁
if (this.speakingInProgress) return;
this.speakingInProgress = true;
this.currentSpeaker = botType;

// 发言后释放锁
finally {
    this.speakingInProgress = false;
    this.currentSpeaker = null;
}
```

**完整性保障**:
- API调用时设置 `max_tokens: 1500`
- 检查 `response.choices[0].finish_reason`
- 若为'length'则视为不完整，自动重试(最多3次)
- 指数退避的重试策略

**API集成**:
- OpenAI: `https://api.openai.com/v1/chat/completions` (model: gpt-4)
- DeepSeek: `https://api.deepseek.com/v1/chat/completions` (model: deepseek-chat)

## 常用开发命令

### 本地运行

**方式1: 直接打开**
```bash
# 双击 index.html 在浏览器中打开
```

**方式2: HTTP服务器**
```bash
# Python
python -m http.server 8080

# Node.js
npx serve -p 5173
```

### 调试

- 按 `Ctrl+D` 切换调试面板显示/隐藏
- 调试面板显示:
  - API调用详情
  - 发言锁状态
  - 消息完整性检查
  - 实时状态监控

## 代码修改指南

### 修改AI模型

在 `script.js` 的 `callAI` 方法中修改:
```javascript
const model = botType === 'pro' ? 'gpt-4' : 'deepseek-chat';
```

### 调整Token限制

在 `callAI` 方法的API请求体中:
```javascript
max_tokens: 1500  // 根据需要调整
```

### 自定义提示词

修改 `generateEnhancedPrompt` 方法(约536行)，调整角色设定和辩论风格。

### 修改默认轮次

在构造函数中:
```javascript
this.maxRounds = 10;  // 默认轮次
```

## 重要注意事项

### API成本控制
- 每轮辩论 = 2次API调用(双方各一次)
- GPT-4成本较高，建议控制轮次
- 深度辩论(15-20轮)可能需要5-10分钟

### 安全最佳实践
- API密钥存储在localStorage中
- 不要将API密钥提交到代码仓库
- 提供了密钥验证功能(调用models端点)

### 性能考虑
- 每轮约需10-30秒(取决于API响应)
- 首次使用建议3-5轮体验
- 实现了智能重试和错误处理

## 已知技术挑战

1. **发言截断问题** - 已通过增加token限制和完整性检查解决
2. **并发冲突** - 已通过严格的锁机制解决
3. **消息重复** - 已通过Set类型的processedMessages解决

## 部署

### GitHub Pages部署
```bash
# 1. 提交代码
git add .
git commit -m "更新描述"

# 2. 推送到GitHub
git push origin main

# 3. 在GitHub仓库设置中启用Pages(选择main分支)
```

注意: 项目是纯前端应用，无需构建步骤，直接部署即可。
