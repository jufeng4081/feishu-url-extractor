# URL链接智能提取 — 飞书多维表格字段捷径

> 一键从文本中提取所有URL链接，支持去重、多种输出格式，并提供URL清洗和结构解析功能。纯本地处理，数据安全。

[![飞书字段捷径](https://img.shields.io/badge/飞书-字段捷径-blue)](https://open.feishu.cn/)

## 功能特性

| 功能模式 | 说明 | 适用场景 |
|---------|------|---------|
| 🔗 **URL提取** | 从文本中自动识别所有URL链接 | 运营人员从用户反馈中提取链接、爬虫数据解析 |
| 🧹 **URL清洗** | 去除追踪参数、协议标准化、去www | 数据分析前清洗UTM参数、链接整理 |
| 🔍 **URL解析** | 分解URL结构、按域名分组、统计报告 | SEO分析、外链审计、竞品监控 |

## 快速开始

### 使用步骤

1. 在多维表格中新增字段 → 选择「字段捷径」→「URL链接智能提取」
2. 选择「操作模式」：提取URL（免费）/ URL清洗（专业版）/ URL解析（专业版）
3. 选择「源文本字段」（必选）
4. 根据需要配置输出格式、去重等选项
5. 完成！自动输出结果

### URL提取配置项

| 配置项 | 必填 | 说明 |
|-------|------|------|
| 操作模式 | ✅ | 提取URL（免费）/ URL清洗（专业版）/ URL解析（专业版） |
| 源文本字段 | ✅ | 要提取URL的文本字段 |
| 输出格式 | ✅ | 逐行列 / 逗号分隔 / 仅统计数量 |
| 去重 | ✅ | 开启 / 关闭 |

### URL清洗配置项

| 配置项 | 说明 |
|-------|------|
| 去除追踪参数 | 移除 utm_source/fbclid/gclid 等 20+ 种追踪参数 |
| 去除协议头 | 删除 http:// 或 https:// 前缀 |
| 去除 www | 移除域名前的 www 前缀 |
| 补全协议头 | 为缺少协议的URL添加 https:// |
| 全面清洗 | 一站式处理：去追踪 + 去www + 协议标准化 |

### URL解析配置项

| 配置项 | 说明 |
|-------|------|
| 分解URL结构 | 输出协议、域名、路径、查询参数等详细信息 |
| 按域名分组 | 按域名统计URL数量和列表 |
| 统计报告 | 生成完整URL分析报告（总数/域名数/追踪参数统计） |

## 支持的追踪参数（20+种）

```
utm_source, utm_medium, utm_campaign, utm_term, utm_content,
fbclid, gclid, gclsrc, dclid, gbraid, wbraid,
msclkid, twclid, igshid, yclid,
sc_campaign, sc_channel, sc_content, sc_medium, sc_outcome, sc_geo,
ref, referrer, source, mc_cid, mc_eid
```

## 使用示例

### 示例1：从反馈文本中提取链接

**输入文本：**
```
欢迎访问我们的官网 https://example.com 了解更多信息
也可以关注我们的博客 www.blog.example.com/articles/2024

更多资源请查看 https://docs.example.com/guide
```

**输出（逐行列）：**
```
1. https://example.com
2. https://www.blog.example.com/articles/2024
3. https://docs.example.com/guide
```

### 示例2：清洗追踪参数

**输入：** `https://example.com/page?utm_source=wechat&utm_medium=social&id=123`

**清洗后：** `https://example.com/page?id=123`

### 示例3：URL统计报告

```
📊 URL分析报告
━━━━━━━━━━━━━━━━━━━
总URL数: 15
有效URL: 15
不同域名: 5个
含追踪参数: 8个
```

## 定价

| 功能 | 价格 |
|------|------|
| URL提取（逐行列/逗号分隔/统计数量/去重） | 免费 |
| URL清洗（去除追踪参数/协议标准化/去www） | 专业版 ¥4.9/月 |
| URL解析（结构分解/域名分组/统计报告） | 专业版 ¥4.9/月 |

## 隐私与安全

- **纯本地处理**：无需网络请求，数据不出飞书安全环境
- **无需 API Key**：不依赖任何第三方服务
- **无数据上传**：所有计算在飞书 FaaS 环境中完成

## 技术说明

- 开发框架：`@lark-opdev/block-basekit-server-api`
- 运行时：飞书 FaaS 环境
- 代码开源：[GitHub 仓库地址]
- 版本：v1.0.0

## 版本历史

- **v1.0.0**（当前）— 初始发布，支持 URL提取/清洗/解析三大功能

## 支持与反馈

如有问题或建议，请联系开发者。
