import {
  basekit,
  FieldType,
  FieldComponent,
  FieldCode,
} from '@lark-opdev/block-basekit-server-api';

// ──────────────────────────────────────────────
// 1. 域名白名单（纯本地处理，无需网络请求）
// ──────────────────────────────────────────────
basekit.addDomainList([]);

// ──────────────────────────────────────────────
// 2. 类型定义
// ──────────────────────────────────────────────

type URLMode = 'extract' | 'clean' | 'analyze';
type ExtractFormat = 'list' | 'comma' | 'count';
type CleanAction = 'remove_tracking' | 'strip_protocol' | 'strip_www' | 'add_protocol' | 'full_clean';
type AnalyzeOutput = 'components' | 'by_domain' | 'summary';

interface ExtractedURL {
  url: string;
  protocol: string;
  domain: string;
  path: string;
  query: string;
  hash: string;
  isValid: boolean;
}

// ──────────────────────────────────────────────
// 3. 工具函数
// ──────────────────────────────────────────────

/**
 * 从文本中提取所有URL
 */
function extractURLs(text: string): ExtractedURL[] {
  // 匹配常见URL格式: http/https/ftp 协议开头，或 www. 开头
  const urlRegex = /(https?:\/\/[^\s<>"']+|www\.[^\s<>"']+)/gi;
  const matches: ExtractedURL[] = [];
  const seen = new Set<string>();

  let match: RegExpExecArray | null;
  const regex = new RegExp(urlRegex.source, 'gi');

  while ((match = regex.exec(text)) !== null) {
    let url = match[0].trim();
    // 去除尾部标点（句号、逗号、括号、引号等）
    url = url.replace(/[.,;:!?）\)\]}>""'"’”]+$/, '');
    // 去除尾部斜杠（但保留协议后的 //）
    if (url.endsWith('/') && url !== 'http://' && url !== 'https://') {
      url = url.slice(0, -1);
    }

    const key = url.toLowerCase();
    if (seen.has(key)) continue;
    seen.add(key);

    // 补全协议
    if (url.startsWith('www.')) {
      url = 'https://' + url;
    }

    const parsed = parseURL(url);
    matches.push(parsed);
  }

  return matches;
}

/**
 * 解析URL各个组件
 */
function parseURL(url: string): ExtractedURL {
  try {
    const u = new URL(url);
    return {
      url: u.href,
      protocol: u.protocol.replace(':', ''),
      domain: u.hostname,
      path: u.pathname,
      query: u.search,
      hash: u.hash,
      isValid: true,
    };
  } catch {
    // URL解析失败，尝试补上https再试
    if (!url.startsWith('http://') && !url.startsWith('https://')) {
      return parseURL('https://' + url);
    }
    return {
      url,
      protocol: '',
      domain: '',
      path: '',
      query: '',
      hash: '',
      isValid: false,
    };
  }
}

/**
 * 追踪参数列表
 */
const TRACKING_PARAMS = [
  'utm_source', 'utm_medium', 'utm_campaign', 'utm_term', 'utm_content',
  'fbclid', 'gclid', 'gclsrc',
  'dclid', 'gbraid', 'wbraid',
  'msclkid', 'twclid', 'igshid',
  'sc_campaign', 'sc_channel', 'sc_content', 'sc_medium', 'sc_outcome', 'sc_geo',
  'yclid', 'ref', 'referrer', 'source',
  'mc_cid', 'mc_eid',
];

/**
 * 去除URL中的追踪参数
 */
function removeTrackingParams(url: string): { cleaned: string; removed: string[] } {
  try {
    const u = new URL(url);
    const removed: string[] = [];
    const params = new URLSearchParams(u.search);

    for (const tp of TRACKING_PARAMS) {
      if (params.has(tp)) {
        removed.push(`${tp}=${params.get(tp)}`);
        params.delete(tp);
      }
    }

    const newSearch = params.toString();
    u.search = newSearch;
    return { cleaned: u.toString(), removed };
  } catch {
    return { cleaned: url, removed: [] };
  }
}

/**
 * 去除协议头
 */
function stripProtocol(url: string): string {
  return url.replace(/^https?:\/\//, '');
}

/**
 * 添加协议头
 */
function addProtocol(url: string, protocol: 'http' | 'https'): string {
  if (!url.startsWith('http://') && !url.startsWith('https://')) {
    return protocol + '://' + url;
  }
  return url;
}

/**
 * 去除www
 */
function stripWww(url: string): string {
  try {
    const u = new URL(url);
    if (u.hostname.startsWith('www.')) {
      u.hostname = u.hostname.slice(4);
    }
    return u.toString();
  } catch {
    return url.replace(/\/\/www\./, '//');
  }
}

/**
 * 按域名分组统计
 */
function groupByDomain(urls: ExtractedURL[]): { domain: string; count: number; urls: string[] }[] {
  const groups = new Map<string, { count: number; urls: string[] }>();

  for (const u of urls) {
    if (!u.isValid) continue;
    const existing = groups.get(u.domain) || { count: 0, urls: [] };
    existing.count++;
    existing.urls.push(u.url);
    groups.set(u.domain, existing);
  }

  return Array.from(groups.entries())
    .map(([domain, data]) => ({ domain, count: data.count, urls: data.urls }))
    .sort((a, b) => b.count - a.count);
}

/**
 * 生成URL摘要统计
 */
function summarize(urls: ExtractedURL[]): string {
  const total = urls.length;
  const valid = urls.filter(u => u.isValid).length;
  const domains = new Set(urls.filter(u => u.isValid).map(u => u.domain));
  const withTracking = urls.filter(u => {
    try {
      return new URL(u.url).searchParams.toString().length > 0;
    } catch { return false; }
  }).length;

  let result = `📊 URL分析报告\n`;
  result += `━━━━━━━━━━━━━━━━━━━\n`;
  result += `总URL数: ${total}\n`;
  result += `有效URL: ${valid}\n`;
  result += `不同域名: ${domains.size}个\n`;
  result += `含追踪参数: ${withTracking}个\n`;

  if (domains.size > 0) {
    result += `\n📂 域名分布:\n`;
    const groups = groupByDomain(urls);
    for (const g of groups.slice(0, 10)) {
      const bar = '█'.repeat(Math.min(g.count, 20));
      result += `  ${g.domain}: ${g.count} ${bar}\n`;
    }
    if (groups.length > 10) {
      result += `  ...还有 ${groups.length - 10} 个域名\n`;
    }
  }

  return result;
}

// ──────────────────────────────────────────────
// 4. 注册字段捷径
// ──────────────────────────────────────────────

basekit.addField({
  i18n: {
    messages: {
      'zh-CN': {
        'field_name': 'URL链接智能提取',
        'mode': '操作模式',
        'mode_extract': '提取URL',
        'mode_clean': 'URL清洗',
        'mode_analyze': 'URL解析',
        // 提取配置
        'source_field': '源文本字段',
        'extract_format': '输出格式',
        'extract_fmt_list': '逐行列',
        'extract_fmt_comma': '逗号分隔',
        'extract_fmt_count': '仅统计数量',
        'extract_dedup': '去重',
        'extract_dedup_on': '开启',
        'extract_dedup_off': '关闭',
        // 清洗配置
        'clean_action': '清洗操作',
        'clean_remove_tracking': '去除追踪参数',
        'clean_strip_protocol': '去除协议头(http://)',
        'clean_strip_www': '去除www',
        'clean_add_protocol': '补全协议头',
        'clean_full': '全面清洗（追踪+www+协议标准化）',
        // 解析配置
        'analyze_output': '输出方式',
        'analyze_components': '分解URL结构',
        'analyze_by_domain': '按域名分组',
        'analyze_summary': '统计报告',
        // 付费墙
        'paywall_clean': '🔒 URL清洗为专业版功能，请升级后使用',
        'paywall_analyze': '🔒 URL解析为专业版功能，请升级后使用',
        // 通用
        'no_input': '（请先选择字段）',
        'no_urls_found': '未找到URL链接',
        'upgrade_hint': '💡 升级专业版解锁URL清洗与解析功能 →',
      },
      'en-US': {
        'field_name': 'URL Extractor',
        'mode': 'Mode',
        'mode_extract': 'Extract URLs',
        'mode_clean': 'Clean URLs',
        'mode_analyze': 'Analyze URLs',
        'source_field': 'Source Text Field',
        'extract_format': 'Output Format',
        'extract_fmt_list': 'Line by line',
        'extract_fmt_comma': 'Comma separated',
        'extract_fmt_count': 'Count only',
        'extract_dedup': 'Deduplicate',
        'extract_dedup_on': 'Yes',
        'extract_dedup_off': 'No',
        'clean_action': 'Clean Action',
        'clean_remove_tracking': 'Remove tracking params',
        'clean_strip_protocol': 'Remove protocol',
        'clean_strip_www': 'Remove www',
        'clean_add_protocol': 'Add protocol',
        'clean_full': 'Full clean (tracking+www+protocol)',
        'analyze_output': 'Output Type',
        'analyze_components': 'URL components',
        'analyze_by_domain': 'Group by domain',
        'analyze_summary': 'Summary report',
        'paywall_clean': '🔒 URL Clean is a Pro feature. Please upgrade.',
        'paywall_analyze': '🔒 URL Analyze is a Pro feature. Please upgrade.',
        'no_input': '(Please select a field)',
        'no_urls_found': 'No URLs found',
        'upgrade_hint': '💡 Upgrade to Pro to unlock URL cleaning & analysis →',
      },
    },
  },

  formItems: [
    // ── 操作模式 ──
    {
      key: 'mode',
      label: '操作模式',
      component: FieldComponent.SingleSelect,
      props: {
        options: [
          { label: '提取URL（免费）', value: 'extract' },
          { label: 'URL清洗（专业版）', value: 'clean' },
          { label: 'URL解析（专业版）', value: 'analyze' },
        ],
      },
      validator: { required: true },
    },
    // ── 源字段 ──
    {
      key: 'sourceField',
      label: '源文本字段',
      component: FieldComponent.FieldSelect,
      props: { supportType: [FieldType.Text] },
      validator: { required: true },
    },
    // ── 提取格式 ──
    {
      key: 'extractFormat',
      label: '输出格式',
      component: FieldComponent.SingleSelect,
      props: {
        options: [
          { label: '逐行列', value: 'list' },
          { label: '逗号分隔', value: 'comma' },
          { label: '仅统计数量', value: 'count' },
        ],
      },
      validator: { required: true },
    },
    // ── 去重开关 ──
    {
      key: 'extractDedup',
      label: '去重',
      component: FieldComponent.SingleSelect,
      props: {
        options: [
          { label: '开启', value: 'on' },
          { label: '关闭', value: 'off' },
        ],
      },
      validator: { required: true },
    },
    // ── 清洗操作 ──
    {
      key: 'cleanAction',
      label: '清洗操作',
      component: FieldComponent.SingleSelect,
      props: {
        options: [
          { label: '去除追踪参数', value: 'remove_tracking' },
          { label: '去除协议头', value: 'strip_protocol' },
          { label: '去除www', value: 'strip_www' },
          { label: '补全协议头', value: 'add_protocol' },
          { label: '全面清洗', value: 'full_clean' },
        ],
      },
      validator: { required: true },
    },
    // ── 解析输出方式 ──
    {
      key: 'analyzeOutput',
      label: '输出方式',
      component: FieldComponent.SingleSelect,
      props: {
        options: [
          { label: '分解URL结构', value: 'components' },
          { label: '按域名分组', value: 'by_domain' },
          { label: '统计报告', value: 'summary' },
        ],
      },
      validator: { required: true },
    },
  ],

  resultType: {
    type: FieldType.Text,
  },

  execute: async (formItemParams: Record<string, any>, context) => {
    const log = (msg: string, data?: any) => {
      console.log(JSON.stringify({ msg, data, logID: context.logID }));
    };

    const payEnabled = context.isNeedPayPack === true;
    const isPro = context.hasQuota === true;

    const checkPro = (feature: string): boolean => {
      if (!payEnabled) return true;
      if (isPro) return true;
      log('付费墙触发', { feature });
      return false;
    };

    try {
      const mode: URLMode = formItemParams.mode || 'extract';
      const sourceValue = String(formItemParams.sourceField ?? '');

      if (!sourceValue.trim()) {
        return { code: FieldCode.Success, data: '（请先选择字段）' };
      }

      // ── 提取模式（免费） ──
      if (mode === 'extract') {
        const urls = extractURLs(sourceValue);
        const format = formItemParams.extractFormat || 'list';
        const dedup = (formItemParams.extractDedup || 'on') === 'on';

        log('提取URL', { found: urls.length, format, dedup });

        if (urls.length === 0) {
          return { code: FieldCode.Success, data: '未找到URL链接' };
        }

        let resultUrls = urls.map(u => u.url);
        if (dedup) {
          resultUrls = [...new Set(resultUrls)];
        }

        if (format === 'count') {
          return {
            code: FieldCode.Success,
            data: `共找到 ${resultUrls.length} 个URL链接${dedup && urls.length !== resultUrls.length ? `（去重前 ${urls.length} 个）` : ''}`,
          };
        }

        if (format === 'comma') {
          return { code: FieldCode.Success, data: resultUrls.join(', ') };
        }

        // list format
        const lines = resultUrls.map((url, i) => `${i + 1}. ${url}`);
        return {
          code: FieldCode.Success,
          data: `🔗 共找到 ${resultUrls.length} 个URL:\n` + lines.join('\n'),
        };
      }

      // ── 清洗模式（专业版） ──
      if (mode === 'clean') {
        if (!checkPro('clean')) {
          return { code: FieldCode.FeishuPaidBenefitsExhausted, data: '🔒 URL清洗为专业版功能，请升级后使用（免费版支持URL提取）' };
        }

        const urls = extractURLs(sourceValue);
        const action = formItemParams.cleanAction || 'remove_tracking';

        if (urls.length === 0) {
          return { code: FieldCode.Success, data: '未找到URL链接' };
        }

        log('清洗URL', { action, urlCount: urls.length });

        const results: string[] = [];
        let totalRemoved = 0;

        for (const extracted of urls) {
          let processed = extracted.url;
          const notes: string[] = [];

          switch (action) {
            case 'remove_tracking': {
              const { cleaned, removed } = removeTrackingParams(processed);
              if (removed.length > 0) {
                notes.push(`去除了 ${removed.length} 个追踪参数`);
                totalRemoved += removed.length;
              }
              processed = cleaned;
              break;
            }
            case 'strip_protocol':
              processed = stripProtocol(processed);
              break;
            case 'strip_www':
              processed = stripWww(processed);
              break;
            case 'add_protocol':
              processed = addProtocol(processed, 'https');
              break;
            case 'full_clean': {
              // 去追踪
              const trackResult = removeTrackingParams(processed);
              if (trackResult.removed.length > 0) {
                notes.push(`去追踪: ${trackResult.removed.length}个`);
                totalRemoved += trackResult.removed.length;
              }
              processed = trackResult.cleaned;
              // 去www
              processed = stripWww(processed);
              break;
            }
          }

          if (notes.length > 0) {
            results.push(`${processed}  // ${notes.join(', ')}`);
          } else {
            results.push(processed);
          }
        }

        const output = results.join('\n');
        const summary = totalRemoved > 0 ? `\n━━━\n共去除 ${totalRemoved} 个追踪参数` : '';
        return {
          code: FieldCode.Success,
          data: `✅ 清洗完成（${results.length} 个URL）${summary}\n` + output,
        };
      }

      // ── 解析模式（专业版） ──
      if (mode === 'analyze') {
        if (!checkPro('analyze')) {
          return { code: FieldCode.FeishuPaidBenefitsExhausted, data: '🔒 URL解析为专业版功能，请升级后使用（免费版支持URL提取）' };
        }

        const urls = extractURLs(sourceValue);
        const output = formItemParams.analyzeOutput || 'summary';

        if (urls.length === 0) {
          return { code: FieldCode.Success, data: '未找到URL链接' };
        }

        log('解析URL', { output, urlCount: urls.length });

        if (output === 'summary') {
          return { code: FieldCode.Success, data: summarize(urls) };
        }

        if (output === 'by_domain') {
          const groups = groupByDomain(urls);
          const lines: string[] = ['📂 按域名分组:'];
          for (const g of groups) {
            lines.push(`\n${g.domain}（${g.count}个）:`);
            for (const u of g.urls.slice(0, 5)) {
              lines.push(`  • ${u}`);
            }
            if (g.urls.length > 5) {
              lines.push(`  ...还有 ${g.urls.length - 5} 个`);
            }
          }
          return { code: FieldCode.Success, data: lines.join('\n') };
        }

        // components
        const lines: string[] = [];
        for (const u of urls) {
          if (!u.isValid) {
            lines.push(`❌ ${u.url}（无效URL）`);
            continue;
          }
          lines.push(`━━━ ${u.url} ━━━`);
          lines.push(`  协议: ${u.protocol}`);
          lines.push(`  域名: ${u.domain}`);
          lines.push(`  路径: ${u.path || '/'}`);
          if (u.query) {
            // 解析query参数
            const params = new URLSearchParams(u.query);
            const paramLines: string[] = [];
            params.forEach((val, key) => {
              const isTracking = TRACKING_PARAMS.includes(key);
              paramLines.push(`    ${key} = ${val}${isTracking ? ' ⚠️追踪参数' : ''}`);
            });
            lines.push(`  查询参数 (${params.size}个):`);
            lines.push(...paramLines);
          }
          if (u.hash) {
            lines.push(`  哈希: ${u.hash}`);
          }
        }
        return { code: FieldCode.Success, data: lines.join('\n') };
      }

      return { code: FieldCode.Success, data: '（未知模式）' };
    } catch (err: any) {
      log('字段捷径异常', { error: String(err), stack: err?.stack });
      return { code: FieldCode.Error, data: '执行异常，请检查配置和输入数据' };
    }
  },
});

export default basekit;
