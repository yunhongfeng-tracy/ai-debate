# 🤖 AI辩论机器人 - 爱保险 VS 烦保险

一个基于双AI大语言模型的智能辩论系统，实现GPT-4与DeepSeek的实时对话与观点碰撞。

[![GitHub](https://img.shields.io/badge/GitHub-debate--app-blue?logo=github)](https://github.com/zhoukj2025ai-glitch/debate-app)
[![License](https://img.shields.io/badge/license-MIT-green.svg)](LICENSE)

## ✨ 项目特色

### 🎯 双AI对决
- **爱保险** (GPT-4) - 理性分析保险价值的AI
- **烦保险** (DeepSeek) - 质疑保险必要性的AI
- 真实的AI对话，无预设台词

### 🔥 核心功能
- ✅ **实时辩论** - 双AI自动化、多轮次智能对话
- ✅ **强制结束** - 随时终止辩论，查看当前统计
- ✅ **轮次控制** - 自由设置1-20轮辩论深度
- ✅ **智能提示** - 根据轮次提供体验建议
- ✅ **调试模式** - 完整的日志和状态监控
- ✅ **响应式设计** - 支持PC、平板、手机访问

### 🛡️ 技术亮点
- **严格的并发控制** - 防止发言冲突和重复
- **完整性保障机制** - 确保AI回复不被截断
- **双API架构** - OpenAI + DeepSeek无缝集成
- **实时状态监控** - 可视化辩论流程
- **智能重试机制** - 自动处理API错误

## 🚀 快速开始

### 前置要求
- 现代浏览器（Chrome、Firefox、Edge等）
- OpenAI API Key（支持GPT-4）
- DeepSeek API Key

### 本地运行

**方式1: 直接打开（推荐）**
```bash
# 双击 index.html 即可在浏览器中运行
```

**方式2: 使用HTTP服务器**
```bash
# Python
python -m http.server 8080

# Node.js
npx serve -p 5173

# 然后访问 http://localhost:8080 或 http://localhost:5173
```

### 使用步骤

1. **配置API密钥**
   - 输入OpenAI API Key（用于爱保险机器人）
   - 输入DeepSeek API Key（用于烦保险机器人）
   - 点击"保存"按钮

2. **设置辩论**
   - 输入辩论话题（例如：是否应该购买商业保险）
   - 选择辩论轮次（1-20轮，默认10轮）
   - 查看智能提示选择合适的深度

3. **开始辩论**
   - 点击"开始辩论"按钮
   - 系统自动测试API连接
   - 双AI开始自动对话

4. **控制辩论**
   - 随时点击"强制结束"按钮终止辩论
   - 按 `Ctrl+D` 打开/关闭调试面板
   - 查看实时状态和统计信息

## 📸 界面预览

```
┌─────────────────────────────────────┐
│     🤖 AI辩论擂台                    │
│  爱保险 VS 烦保险 - 理性辩论          │
├─────────────────────────────────────┤
│  API配置                             │
│  ├─ OpenAI API Key: [••••••••] 保存 │
│  └─ DeepSeek API Key: [••••••••] 保存│
├─────────────────────────────────────┤
│  辩论设置                             │
│  ├─ 话题: [输入辩论话题...]          │
│  ├─ 轮次: [10] 轮 (推荐设置)         │
│  └─ [开始辩论] [强制结束]            │
├─────────────────────────────────────┤
│  辩论区域                             │
│  ┌───────────────────────────────┐  │
│  │ 💼 爱保险 (GPT-4)             │  │
│  │ AI的观点和论述...             │  │
│  └───────────────────────────────┘  │
│  ┌───────────────────────────────┐  │
│  │ 🚫 烦保险 (DeepSeek)          │  │
│  │ AI的反驳和质疑...             │  │
│  └───────────────────────────────┘  │
└─────────────────────────────────────┘
```

## 🔧 高级功能

### 调试模式
按 `Ctrl+D` 打开调试面板，查看：
- API调用详情
- 发言锁状态
- 消息完整性检查
- 实时状态监控

### 轮次选择智能提示
- **1-3轮**: 快速体验（绿色）- 快速了解辩论效果
- **4-10轮**: 推荐设置（蓝色）- 平衡深度和时间
- **11-20轮**: 深度辩论（橙色）- 全面探讨话题

### 强制结束功能
- 辩论开始后自动显示"强制结束"按钮
- 点击立即停止所有API调用
- 显示当前进度统计（轮次、发言次数、字数）

## 📁 项目结构

```
debate-app/
├── index.html              # 主页面
├── script.js              # 核心逻辑（AdvancedDebateBot类）
├── styles.css             # 完整样式（含调试面板）
├── README.md              # 项目说明
├── CODEBUDDY.md          # 开发者指南
├── push-to-github.bat    # Windows推送脚本
├── push-to-github.ps1    # PowerShell推送脚本
├── GitHub推送-快速开始.md # 推送快速指南
├── 创建GitHub-Token指南.md # Token创建教程
└── 轮次选择功能说明.md    # 功能详细说明
```

## 🔑 API密钥获取

### OpenAI API Key
1. 访问: https://platform.openai.com/api-keys
2. 登录或注册账户
3. 创建新的API密钥
4. 确保账户有GPT-4访问权限

### DeepSeek API Key
1. 访问: https://platform.deepseek.com/
2. 注册并登录
3. 进入API管理页面
4. 创建新的API密钥

## 🌐 部署到GitHub Pages

### 方式1: 使用推送脚本（推荐）
1. 创建Personal Access Token（参考`创建GitHub-Token指南.md`）
2. 双击运行 `push-to-github.bat` 或 `push-to-github.ps1`
3. 输入用户名和Token
4. 启用GitHub Pages

### 方式2: 手动推送
```bash
# 1. 提交代码
git add .
git commit -m "Initial commit"

# 2. 推送到GitHub
git push -u origin main

# 3. 启用GitHub Pages
# 访问仓库设置 → Pages → Source选择main分支
```

### 访问在线版本
推送成功后，访问: https://zhoukj2025ai-glitch.github.io/debate-app/

## 🛠️ 技术栈

- **前端**: 纯HTML + CSS + JavaScript（无框架依赖）
- **AI模型**: 
  - OpenAI GPT-4
  - DeepSeek Chat
- **API**: 
  - OpenAI API v1
  - DeepSeek API

## 📖 开发文档

详细的开发文档请查看：
- **CODEBUDDY.md** - 项目架构、关键技术、开发指南
- **轮次选择功能说明.md** - 轮次选择功能详细说明
- **创建GitHub-Token指南.md** - GitHub Token创建教程
- **GitHub推送-快速开始.md** - 3步完成部署

## 🎨 自定义配置

### 修改AI模型
在 `script.js` 中修改模型名称：
```javascript
const model = botType === 'pro' ? 'gpt-4' : 'deepseek-chat';
```

### 调整Token限制
在API调用中修改 `max_tokens`:
```javascript
max_tokens: 1500  // 调整最大token数
```

### 自定义提示词
修改 `generateEnhancedPrompt` 方法中的角色设定

### 修改默认轮次
在构造函数中修改：
```javascript
this.maxRounds = 10;  // 默认轮次
```

## ⚠️ 注意事项

### API成本
- 每轮辩论需要调用2次AI API（双方各一次）
- GPT-4成本较高，建议控制轮次
- DeepSeek成本相对较低

### 性能考虑
- 每轮辩论约需10-30秒（取决于API响应速度）
- 建议首次使用选择3-5轮体验
- 深度辩论（15-20轮）可能需要5-10分钟

### 安全提示
- ⚠️ 不要将API密钥提交到代码仓库
- ⚠️ 不要在公开场合分享API密钥
- ✅ 使用localStorage安全存储密钥
- ✅ 定期更换API密钥

## 🐛 常见问题

### Q: API连接失败？
**A**: 检查API密钥是否正确，网络是否正常

### Q: 发言被截断？
**A**: 系统会自动检测并重试，查看调试日志了解详情

### Q: 辩论卡住不动？
**A**: 点击"强制结束"重新开始，或刷新页面

### Q: 如何查看详细日志？
**A**: 按 `Ctrl+D` 打开调试面板，或打开浏览器开发者工具

### Q: GitHub推送失败？
**A**: 参考 `创建GitHub-Token指南.md` 创建正确的Token

## 📄 许可证

MIT License - 详见 LICENSE 文件

## 🤝 贡献

欢迎提交Issue和Pull Request！

## 📧 联系方式

- GitHub: [@zhoukj2025ai-glitch](https://github.com/zhoukj2025ai-glitch)
- Email: zhoukj2025ai@gmail.com

## 🙏 致谢

- OpenAI - 提供强大的GPT-4模型
- DeepSeek - 提供优秀的AI对话能力
- 所有贡献者和使用者

---

**⭐ 如果这个项目对您有帮助，请给个Star支持一下！**

*最后更新: 2025-01-11*
