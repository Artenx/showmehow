(() => {
  const dictionaries = {
    en: {
      'popup.subtitle': 'Local Markdown reports. No video or screenshots.',
      'popup.idle': 'Idle',
      'popup.idleMeta': 'Open a normal website and start recording.',
      'popup.recording': 'Recording',
      'popup.paused': 'Paused',
      'popup.events': '{count} events',
      'popup.start': 'Start recording',
      'popup.pause': 'Pause',
      'popup.resume': 'Resume',
      'popup.stop': 'Stop',
      'popup.dashboard': 'Open recordings dashboard',
      'popup.privacy': 'Sensitive fields are masked. Data stays in chrome.storage.local.',
      'app.title': 'showmeHow Recordings',
      'app.subtitle': 'Local, text-only browser session reports.',
      'dashboard.clearAll': 'Clear all',
      'dashboard.sessions': 'Sessions',
      'dashboard.sessionsAria': 'Saved recordings',
      'dashboard.empty': 'No recordings yet. Start a recording from the extension popup.',
      'dashboard.detailEmpty': 'Select a recording to view its Markdown report.',
      'dashboard.recordingTitle': 'Recording',
      'dashboard.copy': 'Copy Markdown',
      'dashboard.download': 'Download .md',
      'dashboard.rename': 'Rename',
      'dashboard.save': 'Save',
      'dashboard.cancel': 'Cancel',
      'dashboard.renamed': 'Recording name updated.',
      'dashboard.renameFailed': 'Could not update the recording name.',
      'dashboard.delete': 'Delete',
      'dashboard.confirmDelete': 'Delete this recording? This cannot be undone.',
      'dashboard.deleted': 'Recording deleted.',
      'dashboard.deleteFailed': 'Could not delete the recording.',
      'dashboard.copied': 'Markdown copied to clipboard.',
      'dashboard.copyFailed': 'Clipboard access failed. Select the preview text manually.',
      'dashboard.downloadStarted': 'Markdown download started.',
      'dashboard.confirmClear': 'Delete all locally stored recordings? This cannot be undone.',
      'dashboard.cleared': 'All recordings cleared.',
      'status.recording': 'Recording',
      'status.paused': 'Paused',
      'status.completed': 'Completed',
      'status.truncated': 'Truncated',
      'indicator.recording': 'showmeHow Recording',
      'indicator.paused': 'showmeHow Paused',
      'errors.noActiveTab': 'No active tab is available.',
      'errors.anotherTab': 'Another tab is already being recorded.',
      'errors.restrictedPage': 'Recording is available on normal HTTP and HTTPS pages only.',
      'errors.noActiveRecording': 'No active recording for this tab.',
      'errors.emptyName': 'Enter a recording name.',
      'errors.sessionNotFound': 'Recording not found.',
      'system.hookFailed': 'Runtime error capture hook could not be loaded.',
      'report.title': 'Browser Recording',
      'report.session': 'Session',
      'report.started': 'Started',
      'report.ended': 'Ended',
      'report.duration': 'Duration',
      'report.status': 'Status',
      'report.url': 'URL',
      'report.page': 'Page',
      'report.titleLabel': 'Title',
      'report.events': 'Events',
      'report.inProgress': 'In progress',
      'report.interactions': 'Interactions',
      'report.pageMessages': 'Page Messages',
      'report.consoleExceptions': 'Console and Exceptions',
      'report.networkFailures': 'Network Failures',
      'report.browserRecording': 'Browser recording',
      'report.unknown': 'unknown',
      'report.target': 'Target',
      'report.text': 'Text',
      'report.tooltip': 'Tooltip',
      'report.field': 'Field',
      'report.value': 'Value',
      'report.key': 'Key',
      'report.control': 'Control',
      'report.form': 'Form',
      'report.offset': 'Offset',
      'report.message': 'Message',
      'report.level': 'Level',
      'report.stack': 'Stack',
      'report.durationMs': 'Duration',
      'report.error': 'Error',
      'event.click': 'Clicked {tag}{label}',
      'event.hover': 'Hovered {tag}{label}{tooltip}',
      'event.input': 'Entered {value} in {field}',
      'event.keydown': 'Pressed {key}',
      'event.change': 'Changed {control} to {value}',
      'event.submit': 'Submitted form {form}',
      'event.scroll': 'Scrolled to {x}, {y}',
      'event.navigation': 'Navigated to {url}',
      'event.pageMessage': 'Page message: {text}',
      'event.console': '{level}: {message}',
      'event.exception': '{name}: {message}',
      'event.networkStatus': '{method} {url} returned {status}',
      'event.networkFailed': '{method} {url} failed'
    },
    'zh-CN': {
      'popup.subtitle': '本地 Markdown 报告，无录屏和截图。',
      'popup.idle': '空闲',
      'popup.idleMeta': '打开普通网站并开始录制。',
      'popup.recording': '录制中',
      'popup.paused': '已暂停',
      'popup.events': '{count} 个事件',
      'popup.start': '开始录制',
      'popup.pause': '暂停',
      'popup.resume': '继续',
      'popup.stop': '停止',
      'popup.dashboard': '打开录制面板',
      'popup.privacy': '敏感字段自动脱敏，数据仅保存在本地。',
      'app.title': 'showmeHow 录制记录',
      'app.subtitle': '本地纯文本浏览器会话报告。',
      'dashboard.clearAll': '清空全部',
      'dashboard.sessions': '录制会话',
      'dashboard.sessionsAria': '已保存的录制记录',
      'dashboard.empty': '暂无录制记录。请在扩展弹窗中开始录制。',
      'dashboard.detailEmpty': '选择一条录制记录以查看 Markdown 报告。',
      'dashboard.recordingTitle': '录制记录',
      'dashboard.copy': '复制 Markdown',
      'dashboard.download': '下载 .md',
      'dashboard.rename': '重命名',
      'dashboard.save': '保存',
      'dashboard.cancel': '取消',
      'dashboard.renamed': '录制名称已更新。',
      'dashboard.renameFailed': '无法更新录制名称。',
      'dashboard.delete': '删除',
      'dashboard.confirmDelete': '确定删除这条录制记录吗？此操作无法撤销。',
      'dashboard.deleted': '录制记录已删除。',
      'dashboard.deleteFailed': '无法删除录制记录。',
      'dashboard.copied': 'Markdown 已复制到剪贴板。',
      'dashboard.copyFailed': '剪贴板访问失败，请手动选择预览文本。',
      'dashboard.downloadStarted': 'Markdown 下载已开始。',
      'dashboard.confirmClear': '确定删除所有本地录制记录吗？此操作无法撤销。',
      'dashboard.cleared': '所有录制记录已清空。',
      'status.recording': '录制中',
      'status.paused': '已暂停',
      'status.completed': '已完成',
      'status.truncated': '已截断',
      'indicator.recording': 'showmeHow 录制中',
      'indicator.paused': 'showmeHow 已暂停',
      'errors.noActiveTab': '当前没有可用的标签页。',
      'errors.anotherTab': '另一个标签页正在录制。',
      'errors.restrictedPage': '仅支持在普通 HTTP 和 HTTPS 页面录制。',
      'errors.noActiveRecording': '当前标签页没有正在进行的录制。',
      'errors.emptyName': '请输入录制名称。',
      'errors.sessionNotFound': '未找到录制记录。',
      'system.hookFailed': '运行错误采集脚本加载失败。',
      'report.title': '浏览器录制记录',
      'report.session': '会话信息',
      'report.started': '开始时间',
      'report.ended': '结束时间',
      'report.duration': '时长',
      'report.status': '状态',
      'report.url': '页面地址',
      'report.page': '页面',
      'report.titleLabel': '标题',
      'report.events': '事件数',
      'report.inProgress': '进行中',
      'report.interactions': '交互操作',
      'report.pageMessages': '页面提示',
      'report.consoleExceptions': '控制台与异常',
      'report.networkFailures': '网络失败',
      'report.browserRecording': '浏览器录制',
      'report.unknown': '未知',
      'report.target': '目标',
      'report.text': '文本',
      'report.tooltip': '悬浮提示',
      'report.field': '字段',
      'report.value': '值',
      'report.key': '按键',
      'report.control': '控件',
      'report.form': '表单',
      'report.offset': '偏移',
      'report.message': '消息',
      'report.level': '级别',
      'report.stack': '堆栈',
      'report.durationMs': '耗时',
      'report.error': '错误',
      'event.click': '点击 {tag}{label}',
      'event.hover': '悬停 {tag}{label}{tooltip}',
      'event.input': '在 {field} 输入 {value}',
      'event.keydown': '按下 {key}',
      'event.change': '将 {control} 改为 {value}',
      'event.submit': '提交表单 {form}',
      'event.scroll': '滚动到 {x}, {y}',
      'event.navigation': '跳转到 {url}',
      'event.pageMessage': '页面提示：{text}',
      'event.console': '{level}：{message}',
      'event.exception': '{name}：{message}',
      'event.networkStatus': '{method} {url} 返回 {status}',
      'event.networkFailed': '{method} {url} 请求失败'
    }
  };

  function detectLocale() {
    const query = new URLSearchParams(globalThis.location?.search || '').get('lang');
    if (query && dictionaries[query]) return query;
    const language = globalThis.chrome?.i18n?.getUILanguage?.() || globalThis.navigator?.language || 'en';
    return language.toLowerCase().startsWith('zh') ? 'zh-CN' : 'en';
  }

  let locale = detectLocale();

  function t(key, variables = {}) {
    const template = dictionaries[locale]?.[key] || dictionaries.en[key] || key;
    return template.replace(/\{(\w+)\}/g, (match, name) => variables[name] ?? match);
  }

  function apply(root = globalThis.document) {
    if (!root?.querySelectorAll) return;
    root.querySelectorAll('[data-i18n]').forEach((element) => {
      element.textContent = t(element.dataset.i18n);
    });
    root.querySelectorAll('[data-i18n-aria]').forEach((element) => {
      element.setAttribute('aria-label', t(element.dataset.i18nAria));
    });
    root.querySelectorAll('[data-i18n-toggle]').forEach((element) => {
      element.textContent = locale === 'zh-CN' ? 'EN' : '中文';
    });
    if (root.documentElement) root.documentElement.lang = locale;
  }

  async function init(shouldApply = true) {
    try {
      const stored = await globalThis.chrome?.storage?.local?.get('ptarLocale');
      if (stored?.ptarLocale && dictionaries[stored.ptarLocale]) locale = stored.ptarLocale;
    } catch {
      locale = detectLocale();
    }
    if (shouldApply) apply();
    return locale;
  }

  function setLocale(nextLocale, shouldApply = true) {
    if (!dictionaries[nextLocale]) return locale;
    locale = nextLocale;
    if (shouldApply) apply();
    return locale;
  }

  async function toggle() {
    locale = locale === 'zh-CN' ? 'en' : 'zh-CN';
    try {
      await globalThis.chrome?.storage?.local?.set({ ptarLocale: locale });
    } catch {
      return locale;
    }
    apply();
    return locale;
  }

  globalThis.PTAR_I18N = {
    dictionaries,
    getLocale: () => locale,
    setLocale,
    t,
    apply,
    init,
    toggle
  };
})();
