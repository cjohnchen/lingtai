/* 灵台星海 · AI 断课（DeepSeek 流式 + 离线知识库节录） */
(function () {
  'use strict';

  var $ = function (id) { return document.getElementById(id); };
  var BRIDGE = (typeof window.AndroidMoira !== 'undefined') ? window.AndroidMoira : null;

  var STORE_KEY = 'moira-ai-config-v1';
  var LAST_KEY = 'moira-ai-last-v1';
  var DEFAULT_ENDPOINT = 'https://api.deepseek.com/chat/completions';
  var KB_CHAR_LIMIT = 64000;
  var KB_DOC_CHAR_LIMIT = 16000;
  var REQUEST_TIMEOUT_MS = 900000;
  var AI_MODEL = 'deepseek-flash';
  var AI_EFFORT = 'high';
  // DeepSeek 官方 max_tokens 上限（384K）；彻底打开输出长度，避免 finish_reason=length。
  var AI_MAX_TOKENS = 393216;
  var AI_TEMPERATURE = 0.1;

  // 低权重先验：保证基础与常用条目在盘面没有明显偏向时仍会被选入。
  var CORE_KB_IDS = [
    '02-1', '02-2', '02-4', '02-5', '02-7',
    '03-1', '03-3', '03-4',
    '04-1', '04-4',
    '05-1', '05-4', '05-6',
    '07-1', '07-2', '07-3', '07-4', '07-5', '07-6', '07-7',
    '02-3', '03-5', '05-3', '05-5', '05-7', '06-2', '06-4'
  ];
  // 必选基础判据（起手次第、命宫命度身主、天官、填冲守钓、大限与太岁）。
  var BASE_KB_IDS = ['02-1', '02-5', '03-1', '03-3', '03-4', '05-1', '05-4'];

  // 按细目题名/覆盖范围人工索引的检索词（只做匹配，不新增任何断语）。
  var KB_TOPICS = {
    '01-1': ['排盘', '盘制', '星盘构成', '黄道', '恒星'],
    '01-2': ['十一曜', '十二宫', '二十八宿', '干支', '神煞', '十二长生', '化曜', '纳音'],
    '01-3': ['阴阳', '五行', '生克', '四时', '昼夜', '旺衰', '力量'],
    '02-1': ['命度主', '命宫', '宫主', '身主', '身度', '命主', '太极'],
    '02-2': ['十一曜', '象意', '星体', '五行', '生克'],
    '02-3': ['气数', '四时'],
    '02-4': ['十二宫', '宫位', '强宫', '弱宫', '宫主'],
    '02-5': ['先天心法', '后天心法', '心法'],
    '02-6': ['八格', '合忌', '格局'],
    '02-7': ['至宝论', '用星', '命度主', '受克'],
    '02-8': ['天星化曜', '化曜'],
    '03-1': ['天官', '化曜', '十神', '文星', '魁星', '正官'],
    '03-2': ['变五行', '生克'],
    '03-3': ['填冲守钓', '守冲', '钓', '经络', '贯串', '天官八法'],
    '03-4': ['叠天官', '叠', '命主化官', '化官', '科甲', '天官'],
    '03-5': ['财官', '正财', '偏财', '印', '财帛', '官禄'],
    '04-1': ['虚实', '我他', '动静', '强弱'],
    '04-2': ['拱夹', '冲刑', '合害', '三合', '六合'],
    '04-3': ['颠倒五行', '生克', '化曜'],
    '04-4': ['六亲', '父母', '日月', '田宅', '兄弟'],
    '04-5': ['天地盘', '盘制'],
    '04-6': ['旬空', '旬实', '空亡'],
    '05-1': ['大限', '洞微大限', '限主', '限度', '限宫', '行限', '换限'],
    '05-2': ['阳九限'],
    '05-3': ['飞限'],
    '05-4': ['太岁', '填钓', '内会', '外会', '流星', '流年'],
    '05-5': ['顶星'],
    '05-6': ['月限'],
    '05-7': ['流星', '流年'],
    '06-1': ['神煞', '象意'],
    '06-2': ['神煞'],
    '06-3': ['二十八宿', '宿度', '星宿'],
    '06-4': ['二十八宿', '宿度', '行限', '行度'],
    '07-1': ['父母', '原生家庭', '亲子', '日月', '田宅'],
    '07-2': ['婚姻', '夫妻', '配偶', '妻星', '妻宫', '婚期', '感情', '合盘'],
    '07-3': ['学业', '学历', '考学', '科甲', '专业', '文星', '魁星'],
    '07-4': ['财运', '财富', '财帛', '财源', '得财', '投资', '正财', '偏财'],
    '07-5': ['事业', '贵气', '升职', '转型', '贵人', '官禄', '职元', '爵星', '官品'],
    '07-6': ['性格', '心性', '行为', '优势', '相貌', '福德'],
    '07-7': ['健康', '体质', '疾病', '凶灾', '疾厄', '脏腑'],
    '07-8': ['合盘', '占卜', '婚恋合盘', '商业合作'],
    '08-1': ['父基', '母道', '父母'],
    '08-2': ['十一套图说', '图说'],
    '08-3': ['十一主', '化曜'],
    '08-4': ['星官', '读象'],
    '08-5': ['星官', '行限'],
    '08-6': ['星宿星官', '取象', '命度', '纳音']
  };

  var STATUS_LABEL = {
    match: '条件合', partial: '部分合', derived: '据文义', fact: '盘面核对', none: '未见'
  };
  var KIND_LABEL = { direct: '原文条件', derived: '据文义', fact: '盘面核对' };
  var CHART_LABEL = { tropical: '黄道今宿盘', sidereal: '赤道恒星盘', both: '双盘对照' };
  var CHART_SHORT = { tropical: '黄道盘', sidereal: '恒星盘', both: '双盘' };

  var S = {
    bound: false,
    data: null,
    charts: null,
    sig: '',
    analysis: null,
    config: null,
    kbReady: false,
    kbLoading: null,
    kbItems: [],
    kbText: '',
    kbChars: 0,
    kbDocs: [],
    kbDocText: '',
    kbDocChars: 0,
    kbRequested: false,
    running: false,
    reqId: '',
    transport: '',
    controller: null,
    timer: null,
    renderTimer: null,
    answer: '',
    reasoning: '',
    finishReason: '',
    model: '',
    endpoint: '',
    question: '',
    startedAt: 0,
    resultMeta: '',
    lastError: '',
    lastDuration: 0,
    lastTs: 0
  };

  var SYSTEM_PROMPT = [
    '你是「灵台星海」的七政四余断课助手。你的任务不是自由创作命理，而是依据用户消息中的【双盘盘面摘要】【离线占断结果】【知识库节录】【知识库补充摘录】，仿《郑氏星案》的断案结构与《看盘入手》的起手次第，运用知识库所载原理对完整盘面作系统推演，写出一篇有据可查、层次清楚的传统星命文化研究断课。',
    '',
    '一、起手次第（《看盘入手》）',
    '1. 先定太极为我：以命度为命（命度主），命宫为命之家（命宫主），月为身主（身宫、身度）；先看命宫、命度、身主月与身度落于何宫何度。',
    '2. 次看全盘星态：十一曜顺逆、迟速、伏留、庙旺、升殿入垣、昼夜明晦、四时气数，以及四余、神煞、化曜。',
    '3. 察所喜、所忌星格与生克制化，以我为太极论吉凶；只取最紧要处，不逐星罗列。',
    '4. 取盘规则：天官、财官、经络贯穿取黄道今宿盘；果老、琴堂取赤道恒星盘；两系并见者双盘对照。两盘结论若不同，须分别说明取盘与依据，不强行合并。',
    '',
    '二、据盘推演（核心方法）',
    '1. 先立事实：从盘面摘要逐项确认太极（命度主、命宫主、身主月、身度主）、十一曜落宫落宿、庙旺升殿、迟速伏留、昼夜四时、化曜神煞、格局喜忌与当前大限流年。盘面数据已尽量完整，必须充分利用，不得因某条细目未直接写明某一事项就停步。',
    '2. 再引原理：把盘面事实与知识库细目详解、学习笔记、原典摘录及离线占断中的规则、歌诀、心法对应起来，形成「盘面实况 → 所据原理 → 推得结论」的论证链。',
    '3. 主动推演：凡盘面有据、知识库有相关原理者，即便该细目没有逐字写明用户所问，也应依据原理与盘面自行推算（如以命宫主/命度主/身主及宫主生克推人事，以星曜喜忌与宫位推六亲，以限宫、限主、限度与太岁填冲守钓推限路流年），不得动辄写「资料未载」「未载」。',
    '4. 分清来源：引用原文明载的判断、格局名、歌诀须加引号并用〔细目 XX-X〕标出处；由盘面事实结合原理推导出的内容标〔推演·细目 XX-X〕，可简要注明所据原理，让读者分清「原文明载」与「据盘推演」。补充摘录来自学习笔记或原典，引用时标〔笔记·标题〕或〔原典·标题〕。',
    '5. 保留分寸：推演不是断言，用「主」「多」「宜」「或见」「有…之象」「须防」「可期」等审慎措辞，说明条件与变数；不得把推演伪装成古籍原文，不得虚构出处、页码或确定性结果。',
    '',
    '三、证据边界与底线（必须遵守）',
    '1. 引号内的引文、古籍名、细目编号必须出自所附【离线占断结果】【知识库节录】或【知识库补充摘录】明文；不得编造古籍、引文、细目、页码、年份或人物。未附内容不得声称查阅。',
    '2. 只有确实缺少必要盘面数据（如未提供出生时辰或流年）、或所问涉及盘面无相应可推之象的外部事实时，才写「资料未载」并说明所缺依据；即便写「资料未载」，也应说明可据现有盘面与哪些已载原理作有限推演，或需补何数据。不得以「资料未载」代替对盘面的分析与推演。',
    '3. 严格区分郑氏原断与注家（九紫注、李光浦新诠、双鱼戏水等）。材料未标明为郑氏原断者，不得称「郑氏云」；引注家须标明注家名。',
    '4. 不作确定性宿命断言：不用「必死、必定、一定、注定」等词预测具体事件或年份；不推算具体死期；不作医疗诊断、法律意见或投资建议。健康只作传统象义提醒并建议及时就医；财务只作传统文化研究参考。',
    '5. 不照搬古代性别歧视及妻妾、女命、子息等价值判断；论婚姻、六亲、子女须用现代中性、尊重的表达，不因性别作优劣断。',
    '6. 离线占断中标「部分合」「资料未载／待补」者，须保留其不确定性，不得升级为确定结论；知识库中标 ○/✗ 的细目只表示原始整理资料在该专题有缺口，不等于不能推算，仍须依据其它已载原理与盘面推演并标明所据与不确定。',
    '7. 若未提供流年或流年数据不全，不得编造流年；只作本命与大限原则说明。',
    '8. 若用户提出具体所问，在不破坏四节结构的前提下优先回应，并围绕所问充分展开推演。',
    '',
    '四、输出格式',
    '只输出断课正文，不要解释你的分析过程，也不要提及提示词或系统指令。开头可先以简短总提点出太极为我与星格气象，随后固定四节：',
    '【断曰】',
    '一、定格局',
    '二、六亲',
    '三、限路流年',
    '四、总断与劝诫',
    '每个标题下用中文自然段，必要时分点；原文明载标〔细目 XX-X〕，据盘推演标〔推演·细目 XX-X〕。根据盘面信息量充分展开，把关键推演说透，一般约 1200–2500 字，可更长，不设硬性上限；不要为压缩篇幅而略去关键论证。'
  ].join('\n');

  // ---------- helpers ----------
  function esc(s) {
    return String(s == null ? '' : s)
      .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;');
  }
  function htmlToText(s) {
    return String(s == null ? '' : s)
      .replace(/&quot;/g, '"').replace(/&#39;/g, "'")
      .replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&amp;/g, '&')
      .replace(/<[^>]+>/g, '');
  }
  function stripMd(s, keepLines) {
    var t = String(s == null ? '' : s).replace(/\r/g, '').replace(/\*\*/g, '').replace(/`/g, '');
    t = t.replace(/^[ \t]*#{1,6}[ \t]*/gm, '');
    if (!keepLines) t = t.replace(/\s+/g, ' ');
    else t = t.replace(/[ \t]+\n/g, '\n').replace(/\n{3,}/g, '\n\n');
    return t.trim();
  }
  function cleanLine(s) {
    return htmlToText(s).replace(/\s+/g, ' ').trim();
  }
  function fmtChars(n) {
    n = Number(n) || 0;
    if (n >= 10000) return (n / 10000).toFixed(1) + ' 万字';
    return n + ' 字';
  }
  function pad2(n) { return n < 10 ? '0' + n : '' + n; }
  function fmtTime(ts) {
    var d = new Date(ts || Date.now());
    return d.getFullYear() + '-' + pad2(d.getMonth() + 1) + '-' + pad2(d.getDate()) +
      ' ' + pad2(d.getHours()) + ':' + pad2(d.getMinutes());
  }
  function clampText(s, max) {
    s = String(s == null ? '' : s).trim();
    return s.length > max ? s.slice(0, max) + '…' : s;
  }
  function makeId() {
    return 'ai-' + Date.now().toString(36) + '-' + Math.random().toString(36).slice(2, 9);
  }
  function parseJsonSafe(s) {
    try { return JSON.parse(s); } catch (e) { return null; }
  }
  function normalizeModel(v) {
    // 专注 deepseek-flash：旧配置中的 deepseek-chat / deepseek-reasoner 一并迁移。
    return AI_MODEL;
  }

  // ---------- config ----------
  function loadConfig() {
    var cfg = { apiKey: '', model: AI_MODEL, question: '', endpoint: '' };
    var p = null;
    try { p = parseJsonSafe(localStorage.getItem(STORE_KEY)); } catch (e) { p = null; }
    if (p && typeof p === 'object') {
      if (typeof p.apiKey === 'string') cfg.apiKey = p.apiKey;
      cfg.model = normalizeModel(p.model);
      if (typeof p.question === 'string') cfg.question = p.question;
      if (typeof p.endpoint === 'string') cfg.endpoint = p.endpoint;
    }
    return cfg;
  }
  function saveConfig() {
    if (!S.config) S.config = loadConfig();
    try { localStorage.setItem(STORE_KEY, JSON.stringify(S.config)); } catch (e) { }
  }
  function syncConfigFromUi() {
    var key = $('aiKey'), model = $('aiModel'), question = $('aiQuestion'), endpoint = $('aiEndpoint');
    S.config = {
      apiKey: key ? key.value.trim() : '',
      model: normalizeModel(model ? model.value : AI_MODEL),
      question: question ? question.value.trim() : '',
      endpoint: endpoint ? endpoint.value.trim() : ''
    };
    saveConfig();
    updateConfigBadge();
    return S.config;
  }
  function fillConfigUi() {
    if (!S.config) S.config = loadConfig();
    if ($('aiKey')) $('aiKey').value = S.config.apiKey || '';
    if ($('aiModel')) $('aiModel').value = normalizeModel(S.config.model);
    if ($('aiQuestion')) $('aiQuestion').value = S.config.question || '';
    if ($('aiEndpoint')) $('aiEndpoint').value = S.config.endpoint || '';
    updateConfigBadge();
  }
  function updateConfigBadge() {
    var b = $('aiConfigBadge');
    if (!b) return;
    var key = ($('aiKey') && $('aiKey').value.trim()) || (S.config && S.config.apiKey) || '';
    if (key) {
      b.textContent = '已配置';
      b.className = 'ai-badge';
    } else {
      b.textContent = '未配置';
      b.className = 'ai-badge warn';
    }
  }

  // ---------- status / buttons ----------
  function setStatus(kind, text) {
    var el = $('aiStatus');
    if (!el) return;
    el.textContent = text || '';
    el.className = 'ai-status' + (kind ? ' ' + kind : '');
  }
  function setRunningUi(running) {
    var run = $('aiRun'), stop = $('aiStop'), regen = $('aiRegen'), clear = $('aiClear');
    if (run) run.disabled = !!running;
    if (stop) stop.disabled = !running;
    if (regen) regen.disabled = !!running;
    if (clear) clear.disabled = false;
    updateResultButtons();
  }
  function updateResultButtons() {
    var has = !!(S.answer || '').trim();
    var copy = $('aiCopy'), exp = $('aiExport');
    if (copy) copy.disabled = !has || S.running;
    if (exp) exp.disabled = !has || S.running;
  }
  function updateRunButton() {
    var run = $('aiRun');
    if (run) run.disabled = !!S.running || !(S.data || S.charts);
  }

  // ---------- chart signature / summary ----------
  function chartSig(data, charts) {
    if (!data && !charts) return '';
    var t = charts && charts.tropical;
    var s = charts && charts.sidereal;
    var m = (data && data.meta) || {};
    var inp = (data && data.input) || {};
    var now = inp.now || m.nowDate || '';
    return [
      inp.date || '', inp.time || '', inp.zone || '', inp.city || '',
      inp.name || '', inp.sex || '', inp.hasNow ? '1' : '0', now,
      inp.zodiac || m.zodiacMode || '',
      m.nowDate || '', m.dayNight || '',
      t && t.meta && t.meta.life ? (t.meta.life.lon + '/' + t.meta.life.xiu) : '',
      s && s.meta && s.meta.life ? (s.meta.life.lon + '/' + s.meta.life.xiu) : ''
    ].join('|');
  }
  function chartModeList(analysis) {
    if (analysis && analysis.dualComplete) return ['tropical', 'sidereal'];
    var mode = S.data && S.data.meta && S.data.meta.zodiacMode;
    return [mode === 'sidereal' ? 'sidereal' : 'tropical'];
  }
  function fmtXiuCtx(x) {
    if (!x || !x.name) return '—';
    var s = x.name + (x.element || '');
    if (x.deg != null) {
      s += x.deg + '°';
      if (x.min != null) s += x.min + "'";
      if (x.sec != null) s += x.sec + '"';
    }
    return s;
  }
  function fmtHouseCtx(h) {
    if (!h) return '—';
    var tags = [];
    if (h.strength) tags.push(h.strength + '宫');
    if (h.state) tags.push(h.state);
    if (h.stage) tags.push(h.stage);
    return h.branch + '·' + h.name + (tags.length ? '（' + tags.join('，') + '）' : '');
  }
  function fmtPlanetCtx(p) {
    if (!p) return '—';
    var s = p.name + '落' + (p.house ? (p.house.branch + '·' + p.house.name) : '—');
    if (p.xiu) s += '，躔' + p.xiu;
    if (p.state) s += '，' + p.state;
    return s;
  }
  function fmtLimitCur(lim) {
    if (!lim || !lim.cur) return '资料未载';
    var c = lim.cur;
    return c.name + '（' + c.branch + '）' + c.startAge + '–' + c.endAge + '岁' +
      (c.startDate ? '，' + c.startDate + ' 至 ' + c.endDate : '');
  }
  function renderChartSummary() {
    var el = $('aiChartSummary');
    var badge = $('aiChartBadge');
    if (!el) return;
    if (!S.data && !S.charts) {
      if (badge) { badge.textContent = '—'; badge.className = 'ai-badge'; }
      el.innerHTML = '<div class="empty-note">尚未排盘。</div>';
      return;
    }
    var a = S.analysis;
    if (!a && window.MoiraInterpret) a = window.MoiraInterpret.analyze(S.data, S.charts);
    if (!a) { el.innerHTML = '<div class="empty-note">暂无盘面数据。</div>'; return; }
    S.analysis = a;
    if (badge) {
      badge.textContent = a.dualComplete ? '双盘已就绪' : '单盘';
      badge.className = 'ai-badge';
    }
    var modes = chartModeList(a);
    var html = '';
    modes.forEach(function (mode) {
      var raw = a.charts[mode] || {};
      var ctx = a.ctxs[mode];
      var lim = a.limits[mode];
      var meta = raw.meta || {};
      var pat = raw.patterns || {};
      if (!ctx) return;
      html += '<div class="ai-chart-block">';
      html += '<h4>' + esc(CHART_LABEL[mode]) + '<em>' + esc(meta.zodiac || (mode === 'sidereal' ? '赤道恒星制' : '黄道今宿制')) + '</em></h4>';
      html += '<div class="ai-chart-kv">';
      html += '<span class="k">命宫</span><span class="v">' + esc(fmtHouseCtx(ctx.lifeHouse)) + '；宫主 ' + esc(ctx.lifeLord || '—') + '</span>';
      html += '<span class="k">命度</span><span class="v">' + esc(fmtXiuCtx(ctx.lifeXiu)) + '；命度主 ' + esc(ctx.lifeDegreeLord || '—') + '</span>';
      html += '<span class="k">身宫</span><span class="v">' + esc(fmtHouseCtx(ctx.selfHouse)) + '；身度 ' + esc(fmtXiuCtx(ctx.selfXiu)) + '（主 ' + esc(ctx.selfDegreeLord || '—') + '）；身主月' + (ctx.bodyLordStar ? '落' + esc(ctx.bodyLordStar.house ? ctx.bodyLordStar.house.branch + '·' + ctx.bodyLordStar.house.name : '—') : '—') + '</span>';
      html += '<span class="k">天官</span><span class="v">' + esc(ctx.tianGuanStarName || '—') + '（年干' + esc(ctx.yearGan || '—') + '正官所化）；文星 ' + esc(ctx.wenXing || '—') + '；魁星 ' + esc(ctx.kuiXing || '—') + '</span>';
      html += '<span class="k">格局</span><span class="v">吉：' + esc((pat.good || []).join('、') || '无') + '；凶：' + esc((pat.bad || []).join('、') || '无') + '</span>';
      html += '<span class="k">大限</span><span class="v">' + esc(fmtLimitCur(lim)) + '；限度 ' + esc((meta.limitNow && meta.limitNow.text) || '—') + '</span>';
      if (raw.hasNow) {
        html += '<span class="k">流年</span><span class="v">' + esc(meta.nowDate || '—') + '；四柱 ' + esc((meta.nowPillars || []).join(' ') || '—') + '；太岁 ' + esc(meta.taiSui || '—') + '；小限 ' + esc((meta.xiaoXian && meta.xiaoXian.branch) || '—') + '；月限 ' + esc((meta.yueXian && meta.yueXian.branch) || '—') + '</span>';
      }
      html += '</div>';
      var pl = (ctx.planetList || []).map(function (p) {
        return '<b>' + esc(p.name) + '</b>' + esc((p.house ? p.house.branch + '·' + p.house.name : '—') + (p.xiu ? ' ' + p.xiu : '') + (p.state ? ' ' + p.state : ''));
      }).join('；');
      if (pl) html += '<div class="ai-planets">' + pl + '</div>';
      html += '</div>';
    });
    el.innerHTML = html || '<div class="empty-note">暂无盘面数据。</div>';
    updateRunButton();
  }

  // ---------- knowledge base excerpts ----------
  function ensureKB() {
    if (!window.KnowledgeDB) return Promise.reject(new Error('知识库接口未就绪'));
    if (window.KnowledgeDB.loaded) return Promise.resolve(true);
    if (S.kbLoading) return S.kbLoading;
    S.kbLoading = window.KnowledgeDB.load().then(function () {
      S.kbLoading = null;
      S.kbReady = true;
      return true;
    }, function (e) {
      S.kbLoading = null;
      throw e;
    });
    return S.kbLoading;
  }
  function kbItemText(item) {
    if (!item) return '';
    var d = item.detail || {};
    var out = [];
    if (d.intro) out.push(stripMd(d.intro, true));
    (d.subs || []).forEach(function (sub) {
      var h = stripMd(sub.heading || '', false);
      var t = stripMd(sub.text || '', true);
      if (h) out.push('## ' + h);
      if (t) out.push(t);
    });
    var s = out.join('\n');
    return s.replace(/\n{3,}/g, '\n\n').trim();
  }
  function kbAllItems() {
    var outline = window.KnowledgeDB && window.KnowledgeDB.outline ? window.KnowledgeDB.outline() : null;
    var out = [], order = 0;
    (outline || []).forEach(function (p) {
      (p.items || []).forEach(function (it) {
        out.push({ id: it.id, title: it.title, order: order++ });
      });
    });
    return out;
  }
  function collectChartSignals(analysis) {
    var parts = [];
    function push(v) {
      if (v == null) return;
      var s = String(v).trim();
      if (s) parts.push(s);
    }
    chartModeList(analysis).forEach(function (mode) {
      var raw = (analysis.charts && analysis.charts[mode]) || {};
      var ctx = analysis.ctxs && analysis.ctxs[mode];
      var lim = analysis.limits && analysis.limits[mode];
      var meta = raw.meta || {};
      if (!ctx) return;
      push(ctx.lifeLord); push(ctx.lifeDegreeLord); push(ctx.selfDegreeLord);
      push(ctx.tianGuanStarName); push(ctx.wenXing); push(ctx.kuiXing);
      push(ctx.yearGan); push(ctx.dayNight);
      if (ctx.lifeHouse) { push(ctx.lifeHouse.name); push(ctx.lifeHouse.state); push(ctx.lifeHouse.stage); }
      if (ctx.selfHouse) { push(ctx.selfHouse.name); push(ctx.selfHouse.state); }
      var pat = raw.patterns || {};
      (pat.good || []).concat(pat.bad || []).forEach(push);
      if ((pat.good && pat.good.length) || (pat.bad && pat.bad.length)) push('格局');
      var hasShensha = false, hasHuayao = false, hasXiu = false;
      (ctx.planetList || []).forEach(function (p) {
        push(p.name);
        if (p.house) push(p.house.name);
        push(p.xiu); push(p.state);
        (p.status || []).forEach(push);
        if (p.huayao && p.huayao.length) { hasHuayao = true; p.huayao.forEach(push); }
        if (p.shensha && p.shensha.length) { hasShensha = true; p.shensha.slice(0, 6).forEach(push); }
        if (p.xiu) hasXiu = true;
      });
      (ctx.houseList || []).forEach(function (h) {
        push(h.name); push(h.state); push(h.stage);
        if (h.shensha && h.shensha.length) { hasShensha = true; h.shensha.slice(0, 6).forEach(push); }
        (h.planets || []).forEach(push);
      });
      if (hasShensha) push('神煞');
      if (hasHuayao) push('化曜');
      if (ctx.tenGods) push('十神');
      if (hasXiu || (raw.xiu && raw.xiu.length) || (raw.planets && raw.planets.length)) push('二十八宿');
      push('大限'); push('行限');
      if (lim) {
        if (lim.cur) { push(lim.cur.name); push(lim.cur.branch); }
        push(lim.limitLord); push(lim.limitXiuElem);
        (lim.limitStars || []).forEach(push);
        if (lim.taiSui) { push('太岁'); push(lim.taiSui); push(lim.taiRel); push(lim.taiLifeRel); }
        if (lim.cur && lim.changeFirstYear) push('换限');
        if (lim.nowStarsInLimit && lim.nowStarsInLimit.length) { push('流星'); lim.nowStarsInLimit.forEach(push); }
      }
      var xx = meta.xiaoXian || {}, yx = meta.yueXian || {};
      if (xx.branch) { push('小限'); push(xx.branch); if (xx.house && xx.house.name) push(xx.house.name); }
      if (yx.branch) { push('月限'); push(yx.branch); }
      if (meta.nowDate || raw.hasNow) push('流年');
    });
    return parts.join(' ');
  }
  function buildKbRanking(analysis) {
    var entries = {};
    function entry(id) {
      if (!entries[id]) entries[id] = {
        id: id, title: '', order: 999, score: 0,
        cite: 0, citeTitle: '', citeScore: 0, citeCount: 0,
        qWords: [], rWords: [], cWords: [], gap: false, base: false, prior: false
      };
      return entries[id];
    }
    kbAllItems().forEach(function (it) {
      var e = entry(it.id);
      e.title = it.title;
      e.order = it.order;
    });
    var ruleSignal = [];
    var aspectStrong = {};
    var statusScore = { match: 110, partial: 75, derived: 45, fact: 24 };
    var kindBonus = { direct: 18, derived: 6, fact: 0 };
    function addRule(rule, status, title, extraSignal) {
      if (!rule || !statusScore[status]) return 0;
      var pts = statusScore[status] + (kindBonus[rule.kind] || 0);
      var ids = [];
      (rule.quotes || []).forEach(function (q) {
        if (q && q.item && ids.indexOf(q.item) < 0) ids.push(q.item);
      });
      ids.forEach(function (id) {
        var e = entry(id);
        e.score += pts;
        e.cite += pts;
        e.citeCount++;
        if (pts > e.citeScore) { e.citeScore = pts; e.citeTitle = title || rule.title || '规则'; }
      });
      if (extraSignal) {
        if (title) ruleSignal.push(title);
        if (rule.title && rule.title !== title) ruleSignal.push(rule.title);
        if (rule.detail) ruleSignal.push(rule.detail);
      }
      return pts;
    }
    (analysis && analysis.aspects || []).forEach(function (asp) {
      var def = asp.def || {};
      var strong = false;
      (asp.rules || []).forEach(function (r) {
        var rule = r.rule || {};
        var st = r.status || '';
        var strongRule = (st === 'match' || st === 'partial');
        var signalRule = (st === 'match' || st === 'partial' || st === 'derived');
        addRule(rule, st, rule.title || '规则', signalRule);
        if (strongRule) strong = true;
      });
      aspectStrong[def.id] = strong;
      if (strong) {
        if (def.name) ruleSignal.push(def.name);
        if (def.sub) ruleSignal.push(def.sub);
      }
      var gapRefs = ((asp.gaps || []).join(' ').match(/\d{2}-\d+/g) || []);
      var askedAspect = !!(S.question && def.name && S.question.indexOf(def.name) >= 0);
      if (strong || askedAspect) {
        gapRefs.forEach(function (id) {
          var e = entry(id);
          e.score += 32;
          e.gap = true;
        });
      }
    });
    if (analysis && analysis.limitRules) {
      chartModeList(analysis).forEach(function (mode) {
        (analysis.limitRules[mode] || []).forEach(function (x) {
          var rule = { kind: x.kind, title: x.title, detail: x.detail, quotes: x.quotes || [] };
          var signalRule = (x.status === 'match' || x.status === 'partial' || x.status === 'derived');
          addRule(rule, x.status || 'fact', x.title || '行限规则', signalRule);
        });
      });
    }
    var qText = String(S.question || '').toLowerCase();
    var ruleText = ruleSignal.join(' ').toLowerCase();
    var chartText = collectChartSignals(analysis || {}).toLowerCase();
    Object.keys(KB_TOPICS).forEach(function (id) {
      var e = entry(id);
      var topics = KB_TOPICS[id] || [];
      var qHits = [], rHits = [], cHits = [];
      topics.forEach(function (kw) {
        var low = String(kw).toLowerCase();
        if (!low || low.length < 2) return;
        if (qText.indexOf(low) >= 0 && qHits.indexOf(kw) < 0) qHits.push(kw);
        if (ruleText.indexOf(low) >= 0 && rHits.indexOf(kw) < 0) rHits.push(kw);
        if (chartText.indexOf(low) >= 0 && cHits.indexOf(kw) < 0) cHits.push(kw);
      });
      if (qHits.length) { e.score += Math.min(140, qHits.length * 70); e.qWords = qHits; }
      if (rHits.length) { e.score += Math.min(100, rHits.length * 20); e.rWords = rHits; }
      if (cHits.length) { e.score += Math.min(70, cHits.length * 9); e.cWords = cHits; }
    });
    BASE_KB_IDS.forEach(function (id) {
      var e = entry(id);
      e.score += 55;
      e.base = true;
    });
    CORE_KB_IDS.forEach(function (id) {
      var e = entry(id);
      e.score += 16;
      e.prior = true;
    });
    return Object.keys(entries).map(function (id) { return entries[id]; })
      .filter(function (e) { return !!e.title; })
      .sort(function (a, b) { return (b.score - a.score) || (a.order - b.order); });
  }
  function kbReasonOf(e) {
    var parts = [];
    if (e.cite) parts.push('触发：' + clampText(e.citeTitle || '规则', 14) + (e.citeCount > 1 ? ' 等' + e.citeCount + '条' : ''));
    if (e.qWords.length) parts.push('所问：' + e.qWords.slice(0, 2).join('、'));
    if (e.rWords.length) parts.push('规则词：' + e.rWords.slice(0, 2).join('、'));
    if (e.cWords.length) parts.push('盘面：' + e.cWords.slice(0, 3).join('、'));
    if (e.gap) parts.push('资料未载待补');
    if (!parts.length) parts.push(e.base ? '基础判据' : (e.prior ? '通用参考' : '补充检索'));
    return parts.slice(0, 3).join('；');
  }
  var DOC_TYPE_LABEL = { '学习笔记': '笔记', '原文': '原典' };
  var DOC_STOP = {
    '资料未载': 1, '待补': 1, '盘面': 1, '规则': 1, '格局': 1, '大限': 1, '行限': 1,
    '流年': 1, '神煞': 1, '化曜': 1, '十神': 1, '二十八宿': 1, '十一曜': 1, '十二宫': 1
  };
  function buildDocSearchTerms(ranked, analysis) {
    var map = {};
    function add(raw, w) {
      var t = String(raw == null ? '' : raw).trim().toLowerCase();
      if (t.length < 2 || t.length > 16) return;
      if (/^[0-9a-z_.-]+$/.test(t) && t.length < 3) return;
      if (DOC_STOP[t]) w = Math.min(w, 1);
      if (!map[t] || map[t] < w) map[t] = w;
    }
    (ranked || []).forEach(function (e) {
      (e.qWords || []).forEach(function (w) { add(w, 7); });
      (e.rWords || []).forEach(function (w) { add(w, 3); });
      (e.cWords || []).forEach(function (w) { add(w, 2); });
    });
    var q = String(S.question || '');
    if (q) {
      q.split(/[，,。；;、\s？?！!：:（）()「」“”"'/]+/).forEach(function (seg) {
        seg = seg.trim();
        if (seg.length >= 2 && seg.length <= 10) add(seg, 6);
      });
    }
    (analysis && analysis.aspects || []).forEach(function (asp) {
      var d = asp.def || {};
      add(d.name, 4);
      if (d.sub && d.sub.length <= 10) add(d.sub, 2);
    });
    chartModeList(analysis || {}).forEach(function (mode) {
      var ctx = analysis && analysis.ctxs && analysis.ctxs[mode];
      if (!ctx) return;
      [ctx.lifeXiu, ctx.selfXiu].forEach(function (x) {
        if (x && x.name) add(x.name + (x.element || ''), 4);
      });
      var lim = analysis.limits && analysis.limits[mode];
      if (lim && lim.cur && lim.cur.name) add(lim.cur.name, 2);
    });
    var terms = Object.keys(map).map(function (t) { return { t: t, w: map[t] }; });
    terms.sort(function (a, b) { return (b.w - a.w) || (b.t.length - a.t.length); });
    return terms.slice(0, 24);
  }
  function collectDocSnippets(content, lc, terms, max) {
    if (!content || !lc) return [];
    var hits = [];
    terms.forEach(function (term) {
      var from = 0, cnt = 0;
      while (cnt < 5) {
        var pos = lc.indexOf(term.t, from);
        if (pos < 0) break;
        hits.push({ pos: pos, w: term.w });
        from = pos + term.t.length;
        cnt++;
      }
    });
    if (!hits.length) return [];
    hits.sort(function (a, b) { return (b.w - a.w) || (a.pos - b.pos); });
    var chosen = [];
    hits.forEach(function (h) {
      if (chosen.length >= max) return;
      for (var i = 0; i < chosen.length; i++)
        if (Math.abs(chosen[i].pos - h.pos) < 420) return;
      chosen.push(h);
    });
    chosen.sort(function (a, b) { return a.pos - b.pos; });
    return chosen.map(function (h) {
      var a = Math.max(0, h.pos - 120);
      var b = Math.min(content.length, h.pos + 240);
      var nl1 = content.lastIndexOf('\n', a);
      if (nl1 >= 0 && a - nl1 < 80) a = nl1 + 1;
      var nl2 = content.indexOf('\n', b);
      if (nl2 >= 0 && nl2 - b < 80) b = nl2;
      var txt = content.slice(a, b).replace(/\r/g, '');
      txt = txt.replace(/[ \t]+/g, ' ').replace(/\n{3,}/g, '\n\n').trim();
      if (a > 0) txt = '…' + txt;
      if (b < content.length) txt = txt + '…';
      return txt;
    });
  }
  function buildKbDocSelection(analysis, ranked) {
    S.kbDocs = [];
    S.kbDocText = '';
    S.kbDocChars = 0;
    if (!window.KnowledgeDB || !window.KnowledgeDB.docs || !window.KnowledgeDB.getDoc) return;
    var terms = buildDocSearchTerms(ranked, analysis);
    if (!terms.length) return;
    var metas = window.KnowledgeDB.docs({});
    var scored = [];
    (metas || []).forEach(function (m) {
      if (m.type !== '学习笔记' && m.type !== '原文') return;
      if (!m.chars) return;
      var doc = window.KnowledgeDB.getDoc(m.id);
      if (!doc || !doc.content || doc.content.length < 60) return;
      var content = doc.content;
      var lc = content.toLowerCase();
      var score = 0, hitTerms = [];
      terms.forEach(function (t) {
        if (lc.indexOf(t.t) < 0) return;
        var cnt = 0, from = 0;
        while (cnt < 12) {
          var pos = lc.indexOf(t.t, from);
          if (pos < 0) break;
          cnt++;
          from = pos + t.t.length;
        }
        score += t.w * Math.min(cnt, 4);
        hitTerms.push(t.t);
      });
      if (!score) return;
      var titleLc = String(doc.title || '').toLowerCase();
      terms.forEach(function (t) { if (titleLc.indexOf(t.t) >= 0) score += t.w * 2; });
      if (m.type === '学习笔记') score += 6;
      scored.push({ doc: doc, meta: m, score: score, hitTerms: hitTerms });
    });
    scored.sort(function (a, b) { return (b.score - a.score) || (a.meta.part - b.meta.part); });
    var chunks = [], docsOut = [], used = 0, taken = {}, typeCount = { '学习笔记': 0, '原文': 0 };
    function addDoc(x) {
      if (docsOut.length >= 8 || used >= KB_DOC_CHAR_LIMIT || taken[x.meta.id]) return false;
      var lc = x.doc.content.toLowerCase();
      var snips = collectDocSnippets(x.doc.content, lc, terms, 2);
      if (!snips.length) return false;
      var lab = DOC_TYPE_LABEL[x.meta.type] || '资料';
      var head = '〔补充摘录·' + lab + '〕' + x.meta.id + '《' + x.meta.title + '》';
      var body = head + '\n' + snips.map(function (sn) { return '「' + sn + '」'; }).join('\n');
      if (used + body.length > KB_DOC_CHAR_LIMIT) return false;
      chunks.push(body);
      used += body.length;
      taken[x.meta.id] = true;
      typeCount[x.meta.type] = (typeCount[x.meta.type] || 0) + 1;
      docsOut.push({
        id: x.meta.id, title: x.meta.title, type: x.meta.type, label: lab,
        chars: body.length, why: '命中：' + x.hitTerms.slice(0, 3).join('、')
      });
      return true;
    }
    // 笔记与原典各优先取至多 4 篇，避免超大原典独占；不足再互补。
    scored.forEach(function (x) {
      if ((typeCount[x.meta.type] || 0) < 4) addDoc(x);
    });
    scored.forEach(function (x) {
      if (docsOut.length < 8) addDoc(x);
    });
    S.kbDocs = docsOut;
    S.kbDocText = chunks.join('\n\n');
    S.kbDocChars = used;
  }
  function buildKbSelection(analysis) {
    if (!window.KnowledgeDB || !window.KnowledgeDB.loaded) {
      S.kbItems = [];
      S.kbText = '';
      S.kbChars = 0;
      S.kbDocs = [];
      S.kbDocText = '';
      S.kbDocChars = 0;
      return;
    }
    var ranked = buildKbRanking(analysis);
    var items = [], chunks = [], used = 0, skipped = [];
    ranked.forEach(function (e) {
      var it = window.KnowledgeDB.getItem(e.id);
      if (!it) return;
      var text = kbItemText(it);
      if (!text) return;
      var body = '〔细目 ' + e.id + '〕' + it.title + '\n' + text;
      if (used + body.length <= KB_CHAR_LIMIT) {
        chunks.push(body);
        used += body.length;
        items.push({ id: e.id, title: it.title, chars: body.length, why: kbReasonOf(e) });
      } else {
        skipped.push({ e: e, it: it, body: body });
      }
    });
    if (skipped.length && KB_CHAR_LIMIT - used >= 500) {
      var sk = skipped[0];
      var remain = KB_CHAR_LIMIT - used;
      var cut = sk.body.slice(0, remain - 14) + '\n……（节略）';
      chunks.push(cut);
      used += cut.length;
      items.push({ id: sk.e.id, title: sk.it.title, chars: cut.length, why: kbReasonOf(sk.e) });
    }
    S.kbItems = items;
    S.kbText = chunks.join('\n\n');
    S.kbChars = used;
    buildKbDocSelection(analysis, ranked);
    renderKbCard();
  }
  function renderKbCard() {
    var card = $('aiKbCard'), list = $('aiKbList'), cnt = $('aiKbCount');
    if (!card || !list) return;
    if (!S.kbItems.length && !S.kbDocs.length) {
      card.hidden = true;
      list.innerHTML = '';
      if (cnt) cnt.textContent = '';
      return;
    }
    card.hidden = false;
    if (cnt) cnt.textContent = '（' + S.kbItems.length + ' 条细目 · ' + fmtChars(S.kbChars) +
      (S.kbDocs.length ? ' + ' + S.kbDocs.length + ' 篇摘录 · ' + fmtChars(S.kbDocChars) : '') + '）';
    var html = S.kbItems.map(function (it) {
      return '<li data-item="' + esc(it.id) + '" title="点击查看知识库细目原文">' +
        '<b>' + esc(it.id) + '</b> ' + esc(it.title) +
        '<span>' + fmtChars(it.chars) + '</span>' +
        (it.why ? '<em class="ai-kb-why">' + esc(it.why) + '</em>' : '') + '</li>';
    }).join('');
    html += S.kbDocs.map(function (d) {
      return '<li class="ai-kb-doc" data-doc="' + esc(d.id) + '" title="点击查看知识库文档原文">' +
        '<b>' + esc(d.label) + '</b> ' + esc(d.title) +
        '<span>' + fmtChars(d.chars) + '</span>' +
        (d.why ? '<em class="ai-kb-why">' + esc(d.why) + '</em>' : '') + '</li>';
    }).join('');
    list.innerHTML = html;
  }
  function refreshKb() {
    if (!S.kbRequested) return;
    if (!S.data && !S.charts) {
      S.kbItems = [];
      S.kbDocs = [];
      S.kbText = '';
      S.kbDocText = '';
      S.kbChars = 0;
      S.kbDocChars = 0;
      renderKbCard();
      return;
    }
    var a = S.analysis;
    if (!a && window.MoiraInterpret) a = window.MoiraInterpret.analyze(S.data, S.charts);
    S.analysis = a;
    if (S.kbReady && window.KnowledgeDB && window.KnowledgeDB.loaded) {
      buildKbSelection(a);
      return;
    }
    ensureKB().then(function () {
      S.kbReady = true;
      if (S.kbRequested) buildKbSelection(S.analysis);
    }).catch(function (e) {
      var cnt = $('aiKbCount');
      if (cnt) cnt.textContent = '（知识库加载失败：' + e.message + '）';
    });
  }

  // ---------- prompt builders ----------
  function fmtPillars(pillars) {
    return (pillars || []).map(function (p) {
      if (typeof p === 'string') return p;
      return (p.ganzhi || '') + (p.nayin ? '（' + p.nayin + '）' : '');
    }).join('、');
  }
  function fmtTenGods(ctx) {
    var parts = [];
    Object.keys(ctx.tenGods || {}).forEach(function (star) {
      var t = ctx.tenGods[star];
      if (!t) return;
      parts.push(star + '=' + (t.god || '') + (t.huayao ? '/' + t.huayao : '') + (t.tianGuan ? '【天官】' : ''));
    });
    return parts.join('、');
  }
  function fmtDaXian(meta, lim) {
    var list = meta.daXian || [];
    if (!list.length) return '资料未载';
    var curIdx = lim && lim.cur ? lim.cur.index : -1;
    return list.map(function (d) {
      return (d.index === curIdx ? '【当前】' : '') + d.name + '(' + d.branch + ') ' +
        d.startAge + '-' + d.endAge + '岁';
    }).join('；');
  }
  function buildChartDigest(analysis) {
    var lines = [];
    var modes = chartModeList(analysis);
    modes.forEach(function (mode) {
      var raw = analysis.charts[mode] || {};
      var ctx = analysis.ctxs[mode];
      var lim = analysis.limits[mode];
      var meta = raw.meta || {};
      if (!ctx) return;
      lines.push('■ ' + CHART_LABEL[mode] + '（' + (meta.zodiac || (mode === 'sidereal' ? '赤道恒星制' : '黄道今宿制')) + '）');
      lines.push('- 命宫：' + fmtHouseCtx(ctx.lifeHouse) + '；命宫主：' + (ctx.lifeLord || '—') +
        '；命度：' + fmtXiuCtx(ctx.lifeXiu) + '（命度主 ' + (ctx.lifeDegreeLord || '—') + '）');
      lines.push('- 身宫：' + fmtHouseCtx(ctx.selfHouse) + '；身度：' + fmtXiuCtx(ctx.selfXiu) +
        '（身度主 ' + (ctx.selfDegreeLord || '—') + '）；身主月：' +
        fmtPlanetCtx(ctx.bodyLordStar));
      lines.push('- 年干：' + (ctx.yearGan || '—') + ' → 天官 ' + (ctx.tianGuanStarName || '—') +
        '、文星 ' + (ctx.wenXing || '—') + '、魁星 ' + (ctx.kuiXing || '—'));
      lines.push('- 十神化曜：' + (fmtTenGods(ctx) || '资料未载'));
      lines.push('- 四柱：' + fmtPillars(ctx.pillars) + '；昼夜：' + (ctx.dayNight || '—'));
      var pat = raw.patterns || {};
      lines.push('- 格局：所喜 ' + ((pat.good || []).join('、') || '无') +
        '；所忌 ' + ((pat.bad || []).join('、') || '无'));
      var pl = (ctx.planetList || []).map(function (p) {
        var h = p.house || {};
        var tags = [];
        if (p.state) tags.push(p.state);
        if (p.status && p.status.length) tags.push(p.status.join('/'));
        if (p.huayao && p.huayao.length) tags.push('化曜:' + p.huayao.join('/'));
        if (p.shensha && p.shensha.length) tags.push('神煞:' + p.shensha.slice(0, 8).join('/'));
        return p.name + ' ' + (h.branch || '—') + '·' + (h.name || '—') +
          (p.xiu ? ' 躔' + p.xiu : '') + (tags.length ? '（' + tags.join('，') + '）' : '');
      });
      lines.push('- 十一曜：' + pl.join('；'));
      var hs = (ctx.houseList || []).map(function (h) {
        var tags = [];
        if (h.state) tags.push(h.state);
        if (h.stage) tags.push(h.stage);
        if (h.shensha && h.shensha.length) tags.push('神煞:' + h.shensha.slice(0, 8).join('/'));
        return h.branch + '·' + h.name + '（' + (h.strength ? h.strength + '宫，' : '') +
          (tags.join('，') || '无标签') + '；守星:' + ((h.planets || []).join('/') || '无') +
          '；宫主:' + (h.element || '—') + '）';
      });
      lines.push('- 十二宫：' + hs.join('；'));
      lines.push('- 大限：' + fmtDaXian(meta, lim));
      lines.push('- 当前大限：' + fmtLimitCur(lim) + '；限宫主：' + (lim && lim.limitLord ? lim.limitLord : '—') +
        '；限星：' + (lim && lim.limitStars && lim.limitStars.length ? lim.limitStars.join('、') : '无') +
        '；限度：' + ((lim && lim.limitNow && lim.limitNow.text) || (meta.limitNow && meta.limitNow.text) || '—') +
        '（限宫主/限度主生克须结合知识库 05-1 核对）');
      if (raw.hasNow || meta.nowDate) {
        var xx = meta.xiaoXian || {}, yx = meta.yueXian || {};
        lines.push('- 流年：' + (meta.nowDate || '—') + '；流年四柱：' + ((meta.nowPillars || []).join(' ') || '—') +
          '；年龄：' + (meta.nowAge != null ? meta.nowAge : '—') + '；太岁：' + (meta.taiSui || '—') +
          '（支 ' + (lim && lim.taiBranch ? lim.taiBranch : '—') + '）；小限：' + (xx.branch || '—') +
          '；月限：' + (yx.branch || '—'));
        if (lim) {
          lines.push('- 流年与限关系：太岁对限 ' + (lim.taiRel || '—') + '，对命 ' + (lim.taiLifeRel || '—') +
            '；流年入限宫星：' + ((lim.nowStarsInLimit || []).join('、') || '无'));
        }
      } else {
        lines.push('- 流年：未提供流年数据');
      }
      lines.push('');
    });
    return lines.join('\n').trim();
  }
  function ruleDetailText(r) {
    if (r.chart !== 'both' && r.detail) return cleanLine(r.detail);
    var parts = [];
    if (r.detail) parts.push(cleanLine(r.detail));
    (r.entries || []).forEach(function (e) {
      if (!e || e.status === 'none' || !e.detail) return;
      var line = CHART_LABEL[e.chart] + '（' + (STATUS_LABEL[e.status] || e.status) + '）：' + cleanLine(e.detail);
      if (r.chart !== 'both' && r.detail && line.indexOf(cleanLine(r.detail)) >= 0) return;
      parts.push(line);
    });
    var out = [];
    parts.forEach(function (x) {
      if (x && out.indexOf(x) < 0) out.push(x);
    });
    return out.join('；');
  }
  function buildLimitOfflineText(analysis) {
    if (!analysis || !analysis.limitRules) return '';
    var lines = ['【行限流年（据双盘）】'];
    var seenRules = {};
    chartModeList(analysis).forEach(function (mode) {
      var fs = (analysis.limitFacts && analysis.limitFacts[mode]) || [];
      var rs = analysis.limitRules[mode] || [];
      if (!fs.length && !rs.length) return;
      if (fs.length) {
        lines.push('盘面·' + CHART_SHORT[mode] + '：' + fs.map(function (f) {
          return f.k + ' ' + cleanLine(f.v);
        }).join('；'));
      }
      rs.forEach(function (x) {
        var sig = (x.kind || '') + '|' + (x.status || '') + '|' + (x.title || '');
        if (seenRules[sig]) return;
        seenRules[sig] = true;
        var kindLabel = KIND_LABEL[x.kind] || x.kind || '规则';
        var stLabel = STATUS_LABEL[x.status] || x.status || '';
        var st = (x.kind === 'fact' || kindLabel === stLabel) ? '' : '[' + stLabel + ']';
        lines.push('- [' + kindLabel + ']' + st + ' ' + (x.title || ''));
        if (x.detail) lines.push('  详情：' + cleanLine(x.detail));
        var qs = (x.quotes || []).map(function (q) {
          return '“' + cleanLine(q.t) + '”〔细目 ' + q.item + '〕';
        });
        if (qs.length) lines.push('  引文：' + qs.join('；'));
      });
      lines.push('');
    });
    return lines.length > 1 ? lines.join('\n').trim() : '';
  }
  function buildOfflineText(analysis) {
    if (!analysis || !analysis.aspects) return '资料未载：离线占断未生成。';
    var c = analysis.counts || {};
    var lines = [
      '总览：双盘' + (analysis.dualComplete ? '完整' : '仅单盘（视为同一盘）') +
        '；规则 ' + (c.rules || 0) + ' 条（原文条件 ' + (c.direct || 0) + '、据文义 ' + (c.derived || 0) +
        '）、盘面核对 ' + (c.fact || 0) + ' 项；条件合 ' + (c.match || 0) + '、部分合 ' + (c.partial || 0) +
        '、资料未载/待补 ' + (c.gaps || 0) + ' 项。',
      '取盘：天官/财官/经络贯穿取黄道今宿盘；果老/琴堂取赤道恒星盘；标「双盘对照」者两盘均列。',
      ''
    ];
    var limitText = buildLimitOfflineText(analysis);
    if (limitText) lines.push(limitText, '');
    analysis.aspects.forEach(function (asp) {
      var def = asp.def || {};
      lines.push('【' + (def.no || '') + ' ' + (def.name || '') + '】' + (def.sub ? '（' + def.sub + '）' : ''));
      chartModeList(analysis).forEach(function (mode) {
        var fs = (asp.facts && asp.facts[mode]) || [];
        if (!fs.length) return;
        lines.push('盘面·' + CHART_SHORT[mode] + '：' + fs.map(function (f) {
          return f.k + ' ' + cleanLine(f.v);
        }).join('；'));
      });
      (asp.rules || []).forEach(function (r) {
        var rule = r.rule || {};
        var chartTag = r.chart === 'both' ? '双盘对照' : (CHART_LABEL[r.chart] || r.chart || '');
        var stLabel = STATUS_LABEL[r.status] || r.status || '';
        var kindLabel = KIND_LABEL[rule.kind] || rule.kind || '规则';
        var st = (rule.kind === 'fact' || kindLabel === stLabel) ? '' : '[' + stLabel + ']';
        lines.push('- [' + kindLabel + ']' + st + '[' + chartTag + '] ' + (rule.title || rule.id || ''));
        var dt = ruleDetailText(r);
        if (dt) lines.push('  详情：' + dt);
        var qs = (rule.quotes || []).map(function (q) {
          return '“' + cleanLine(q.t) + '”〔细目 ' + q.item + '〕';
        });
        if (qs.length) lines.push('  引文：' + qs.join('；'));
      });
      if (asp.gaps && asp.gaps.length) {
        lines.push('未载/待补：' + asp.gaps.map(cleanLine).join('；'));
      }
      lines.push('');
    });
    return lines.join('\n').trim();
  }
  function kbRetrievalNote() {
    var nItems = S.kbItems ? S.kbItems.length : 0;
    var nDocs = S.kbDocs ? S.kbDocs.length : 0;
    if (!nItems && !nDocs) return '';
    var parts = (S.kbItems || []).map(function (it) {
      return it.id + '（' + (it.why || '相关') + '）';
    });
    var out = '本次节录纳入 ' + nItems + ' 条细目详解（' + fmtChars(S.kbChars) +
      '，预算 ' + fmtChars(KB_CHAR_LIMIT) + '；按「离线触发规则 → 用户所问 → 盘面关键词（命主/十神/神煞/宿度/大限流年等）」评分排序）：' +
      parts.slice(0, 16).join('；') + (parts.length > 16 ? '；…等共 ' + parts.length + ' 条' : '') + '。';
    if (nDocs) {
      out += ' 另从学习笔记与原典全文按同一组关键词检索命中 ' + nDocs + ' 篇补充摘录（' + fmtChars(S.kbDocChars) +
        '）：' + S.kbDocs.map(function (d) {
          return d.label + '《' + d.title + '》（' + (d.why || '相关') + '）';
        }).join('；') + '。';
    }
    return out;
  }
  function buildUserPrompt() {
    var data = S.data || {};
    var inp = data.input || {};
    var meta = data.meta || {};
    var a = S.analysis || (window.MoiraInterpret ? window.MoiraInterpret.analyze(S.data, S.charts) : null);
    if (a) S.analysis = a;
    var lines = [];
    lines.push('【命主与时间】');
    lines.push('姓名：' + (inp.name || '未填') + '；性别：' + (inp.sex === 'female' ? '女' : (inp.sex === 'male' ? '男' : '未填')));
    lines.push('公历：' + (inp.date || '—') + ' ' + (inp.time || '—') + '（' + (inp.zone || '—') + '）；真太阳时：' + (meta.trueSolar || '—'));
    lines.push('农历：' + ((meta.lunar && (meta.lunar.full || meta.lunar.text)) || '—'));
    var loc = meta.location || {};
    lines.push('地点：' + ((loc.country || '') + (loc.city || '') || '—') +
      '（东经 ' + (loc.lon != null ? loc.lon : '—') + '，北纬 ' + (loc.lat != null ? loc.lat : '—') + '）');
    lines.push('四柱：' + fmtPillars(meta.pillars || []));
    lines.push('昼夜：' + (meta.dayNight || '—') + '；星制：' + (meta.zodiac || '—') + '；排盘法：' + (meta.mode || '—') + ' / ' + (meta.method || '—'));
    var modes = a ? chartModeList(a) : [];
    lines.push('本次提供盘面：' + (modes.length ? modes.map(function (m) { return CHART_LABEL[m]; }).join(' + ') : '—'));
    if (meta.nowDate || meta.nowPillars) {
      lines.push('流年：' + (meta.nowDate || '—') + '；流年四柱：' + ((meta.nowPillars || []).join(' ') || '—') +
        '；年龄：' + (meta.nowAge != null ? meta.nowAge : '—') + '；太岁：' + (meta.taiSui || '—') +
        '；小限：' + ((meta.xiaoXian && meta.xiaoXian.branch) || '—') +
        '；月限：' + ((meta.yueXian && meta.yueXian.branch) || '—'));
    } else {
      lines.push('流年：未提供流年数据，不得编造流年。');
    }
    lines.push('用户所问：' + (S.question ? S.question : '（未限定，请作全面断课）'));
    lines.push('');
    lines.push('【双盘盘面摘要】');
    lines.push(a ? buildChartDigest(a) : '资料未载：盘面尚未生成。');
    lines.push('');
    lines.push('【离线占断结果（知识库规则自动匹配，供引用；状态为盘面条件吻合度，不等于确定结论）】');
    lines.push(a ? buildOfflineText(a) : '资料未载：离线占断尚未生成。');
    lines.push('');
    lines.push('【知识库检索依据（按本次盘面与所问命中的细目及补充摘录）】');
    lines.push(kbRetrievalNote() || '资料未载：知识库节录尚未加载。');
    lines.push('');
    lines.push('【知识库节录（细目详解；仅可引用以下明文与出处，未附内容不得引用）】');
    lines.push(S.kbText || '资料未载：知识库节录尚未加载。');
    lines.push('');
    lines.push('【知识库补充摘录（学习笔记与原典命中片段；引用时标〔笔记·标题〕或〔原典·标题〕，不得改写为细目编号）】');
    lines.push(S.kbDocText || '（本次无额外补充摘录，仅用上列细目详解）');
    lines.push('');
    lines.push('说明：知识库中标 ○/✗ 的细目只表示原始整理资料在该专题有缺口，不等于不能推算；请依据已载原理与完整盘面自行推演并标注〔推演·细目 XX-X〕，不要动辄写「资料未载」。');
    lines.push('');
    lines.push('请严格按系统指示，依据以上盘面、离线占断与知识库资料写一篇断课，固定四节；原文明载标〔细目 XX-X〕（补充摘录标〔笔记·标题〕/〔原典·标题〕），据盘面与原理推演标〔推演·细目 XX-X〕；主动运用盘面事实与知识库原理推演，不要动辄写「资料未载」；优先采用【知识库检索依据】所列与本次盘面线索直接相关的判据，不必把所附细目全部写入正文；根据盘面信息充分展开，不设硬性字数上限。');
    return lines.join('\n');
  }

  // ---------- markdown rendering ----------
  function inlineMd(s) {
    s = esc(s);
    s = s.replace(/`([^`]+)`/g, '<code>$1</code>');
    s = s.replace(/\*\*([^*]+)\*\*/g, '<strong>$1</strong>');
    s = s.replace(/〔((?:推演·)?细目\s*[0-9]{2}-[0-9]+)〕/g, '<span class="ai-cite">〔$1〕</span>');
    s = s.replace(/〔((?:笔记|原典)·[^〔〕]{1,40})〕/g, '<span class="ai-cite">〔$1〕</span>');
    return s;
  }
  function mdToHtml(md) {
    var lines = String(md || '').replace(/\r/g, '').split('\n');
    var out = [], i = 0;
    while (i < lines.length) {
      var ln = lines[i];
      if (!ln.trim()) { i++; continue; }
      var hm = /^(#{1,4})\s+(.*)$/.exec(ln);
      if (hm) {
        out.push('<div class="ai-h">' + inlineMd(hm[2]) + '</div>');
        i++; continue;
      }
      if (/^\s*【[^】]{1,20}】\s*$/.test(ln)) {
        out.push('<div class="ai-h">' + inlineMd(ln.trim()) + '</div>');
        i++; continue;
      }
      if (/^\s*[一二三四五六七八九十]+、\s*\S/.test(ln)) {
        out.push('<div class="ai-h">' + inlineMd(ln.trim()) + '</div>');
        i++; continue;
      }
      if (/^\s*(-{3,}|\*{3,})\s*$/.test(ln)) { out.push('<hr>'); i++; continue; }
      if (/^\s*>/.test(ln)) {
        var bq = [];
        while (i < lines.length && /^\s*>/.test(lines[i])) {
          bq.push(lines[i].replace(/^\s*>\s?/, '')); i++;
        }
        out.push('<blockquote>' + inlineMd(bq.join(' ')) + '</blockquote>');
        continue;
      }
      if (/^\s*[-*•]\s+/.test(ln)) {
        var items = [];
        while (i < lines.length && /^\s*[-*•]\s+/.test(lines[i])) {
          items.push(lines[i].replace(/^\s*[-*•]\s+/, '')); i++;
        }
        out.push('<ul>' + items.map(function (t) { return '<li>' + inlineMd(t) + '</li>'; }).join('') + '</ul>');
        continue;
      }
      if (/^\s*\d+[.)、]\s*/.test(ln)) {
        var oitems = [];
        while (i < lines.length && /^\s*\d+[.)、]\s*/.test(lines[i])) {
          oitems.push(lines[i].replace(/^\s*\d+[.)、]\s*/, '')); i++;
        }
        out.push('<ol>' + oitems.map(function (t) { return '<li>' + inlineMd(t) + '</li>'; }).join('') + '</ol>');
        continue;
      }
      var para = [];
      while (i < lines.length && lines[i].trim() &&
        !/^(#{1,4})\s|^\s*【[^】]{1,20}】\s*$|^\s*[一二三四五六七八九十]+、\s*\S|^\s*>|^\s*[-*•]\s|^\s*\d+[.)、]\s|^\s*(-{3,}|\*{3,})\s*$/.test(lines[i])) {
        para.push(lines[i]); i++;
      }
      if (!para.length) { para.push(lines[i]); i++; }
      out.push('<p>' + para.map(inlineMd).join('<br>') + '</p>');
    }
    return out.join('\n');
  }

  // ---------- result UI ----------
  function ensureResultCardVisible(show) {
    var card = $('aiResultCard');
    if (card) card.hidden = !show;
  }
  function clearResultFields() {
    S.answer = '';
    S.reasoning = '';
    S.finishReason = '';
    S.resultMeta = '';
    S.lastError = '';
    S.lastDuration = 0;
    var ans = $('aiAnswer'), think = $('aiThink'), thinkTxt = $('aiThinkText'), meta = $('aiResultMeta');
    if (ans) { ans.innerHTML = ''; ans.className = 'ai-answer'; }
    if (think) think.hidden = true;
    if (thinkTxt) thinkTxt.textContent = '';
    if (meta) meta.textContent = '';
    updateResultButtons();
  }
  function renderStreaming() {
    S.renderTimer = null;
    if (!S.running) return;
    ensureResultCardVisible(true);
    var think = $('aiThink'), thinkTxt = $('aiThinkText');
    if (think && thinkTxt) {
      if (S.reasoning) {
        think.hidden = false;
        thinkTxt.textContent = S.reasoning;
      } else {
        think.hidden = true;
      }
    }
    var ans = $('aiAnswer');
    if (ans) {
      ans.className = 'ai-answer streaming';
      ans.textContent = S.answer || '';
      if (!S.answer) {
        var hint = document.createElement('span');
        hint.className = 'ai-stream-hint';
        hint.textContent = '正在生成…';
        ans.appendChild(hint);
      }
      var cur = document.createElement('span');
      cur.className = 'ai-cur';
      cur.setAttribute('aria-hidden', 'true');
      ans.appendChild(cur);
    }
    var meta = $('aiResultMeta');
    if (meta) meta.textContent = (S.model || '') + ' · 已生成 ' + S.answer.length + ' 字' + (S.reasoning ? ' · 思考 ' + S.reasoning.length + ' 字' : '');
    var elapsed = Math.max(1, Math.round((Date.now() - S.startedAt) / 1000));
    setStatus('busy', 'DeepSeek 正在断课…已生成 ' + S.answer.length + ' 字（' + elapsed + ' 秒）' +
      (S.reasoning ? '，思考 ' + S.reasoning.length + ' 字' : ''));
  }
  function scheduleStreamRender() {
    if (S.renderTimer) return;
    S.renderTimer = setTimeout(renderStreaming, 60);
  }
  function renderFinal() {
    if (S.renderTimer) { clearTimeout(S.renderTimer); S.renderTimer = null; }
    ensureResultCardVisible(!!(S.answer || S.reasoning || S.lastError) || S.running);
    var think = $('aiThink'), thinkTxt = $('aiThinkText');
    if (think && thinkTxt) {
      if (S.reasoning) {
        think.hidden = false;
        thinkTxt.textContent = S.reasoning;
      } else {
        think.hidden = true;
      }
    }
    var ans = $('aiAnswer');
    if (ans) {
      ans.className = 'ai-answer rendered';
      if (S.answer) {
        ans.innerHTML = mdToHtml(S.answer);
        if (S.lastError) {
          var box = document.createElement('div');
          box.className = 'ai-err-box';
          box.textContent = '生成中断：' + S.lastError;
          ans.appendChild(box);
        }
      } else if (S.lastError) {
        ans.innerHTML = '<div class="ai-err-box">' + esc(S.lastError) + '</div>';
      } else {
        ans.innerHTML = '<div class="empty-note">（未返回正文）</div>';
      }
    }
    var meta = $('aiResultMeta');
    if (meta) meta.textContent = S.resultMeta || '';
    updateResultButtons();
  }
  function saveLast() {
    if (!S.sig || !S.answer) return;
    try {
      localStorage.setItem(LAST_KEY, JSON.stringify({
        sig: S.sig, model: S.model, question: S.question,
        answer: S.answer, reasoning: S.reasoning,
        meta: S.resultMeta, ts: S.lastTs || Date.now()
      }));
    } catch (e) { }
  }
  function tryRestoreLast() {
    if (!S.sig) return false;
    var r = null;
    try { r = parseJsonSafe(localStorage.getItem(LAST_KEY)); } catch (e) { r = null; }
    if (!r || r.sig !== S.sig || !r.answer) return false;
    S.answer = r.answer || '';
    S.reasoning = r.reasoning || '';
    S.model = r.model || '';
    S.question = r.question || '';
    S.resultMeta = r.meta || (r.model + ' · 上次生成');
    S.lastTs = r.ts || 0;
    S.lastError = '';
    S.finishReason = 'restored';
    ensureResultCardVisible(true);
    renderFinal();
    setStatus('ok', '已恢复上次断课（' + fmtTime(r.ts) + '）；点击「重新生成」可再问。');
    return true;
  }
  function clearSaved() {
    try { localStorage.removeItem(LAST_KEY); } catch (e) { }
  }
  function clearAllResult() {
    if (S.running) {
      cancelTransport();
      S.running = false;
      S.reqId = '';
      clearRequestTimers();
      setRunningUi(false);
    }
    clearResultFields();
    ensureResultCardVisible(false);
    clearSaved();
    setStatus('', '已清空断课结果。');
  }

  // ---------- request lifecycle ----------
  function clearRequestTimers() {
    if (S.timer) { clearTimeout(S.timer); S.timer = null; }
    if (S.renderTimer) { clearTimeout(S.renderTimer); S.renderTimer = null; }
  }
  function cancelTransport() {
    var id = S.reqId;
    if (S.transport === 'native' && BRIDGE && BRIDGE.deepseekCancel && id) {
      try { BRIDGE.deepseekCancel(id); } catch (e) { }
    }
    if (S.controller) {
      try { S.controller.abort(); } catch (e) { }
      S.controller = null;
    }
    S.transport = '';
  }
  function normalizeEndpoint(raw) {
    var s = String(raw == null ? '' : raw).trim();
    if (!s) s = DEFAULT_ENDPOINT;
    if (!/^https:\/\//i.test(s)) throw new Error('API 地址必须以 https:// 开头');
    s = s.replace(/\/+$/, '');
    if (!/\/chat\/completions$/i.test(s)) s += '/chat/completions';
    return s;
  }
  function friendlyError(raw) {
    var msg = String(raw == null ? '未知错误' : raw).trim();
    if (!msg) msg = '未知错误';
    var m = /HTTP\s+(\d{3})/i.exec(msg);
    if (m) {
      var code = m[1];
      var detail = msg.replace(/^.*?HTTP\s+\d{3}\s*[：:]?\s*/i, '').trim();
      detail = detail.replace(/^["']|["']$/g, '');
      var base = '请求失败（HTTP ' + code + '）';
      if (code === '401') base = '身份验证失败（HTTP 401）：请检查 DeepSeek API Key 是否正确、是否已启用。';
      else if (code === '402') base = '账户余额不足（HTTP 402）：请充值或更换可用 Key 后重试。';
      else if (code === '429') base = '请求过于频繁或额度受限（HTTP 429）：请稍后重试。';
      else if (/^5\d\d$/.test(code)) base = 'DeepSeek 服务暂时不可用（HTTP ' + code + '）：请稍后重试。';
      else if (code === '400') base = '请求参数有误（HTTP 400）：请检查模型或接口地址。';
      else if (code === '403') base = '无权访问（HTTP 403）：请检查 API Key 权限。';
      return base + (detail ? ' 服务端信息：' + clampText(detail, 160) : '');
    }
    if (/Failed to fetch|NetworkError|Load failed|CORS|跨域/i.test(msg)) {
      return '网络请求失败：请检查网络与接口地址；若在浏览器中直接打开，可能受跨域（CORS）限制，App 内使用原生网络栈不受此限。';
    }
    if (/timeout|timed out|超时/i.test(msg)) return '请求超时：请检查网络后重试。';
    if (/UnknownHost|Unable to resolve host|SSL|handshake|Certificate/i.test(msg)) return '无法连接接口：请检查网络或 API 地址（须为有效的 https 地址）。';
    return msg;
  }
  function finishRequest(reason) {
    if (!S.running) return;
    S.running = false;
    clearRequestTimers();
    S.controller = null;
    S.transport = '';
    S.reqId = '';
    S.finishReason = reason || 'stop';
    S.lastDuration = Math.max(0, Date.now() - S.startedAt);
    var chars = S.answer.length;
    var secs = Math.max(1, Math.round(S.lastDuration / 1000));
    S.resultMeta = (S.model || '') + ' · 思考 ' + AI_EFFORT + ' · ' + secs + ' 秒 · ' + chars + ' 字' +
      (S.finishReason === 'length' ? ' · 达到 max_tokens 上限' : '');
    S.lastTs = Date.now();
    setRunningUi(false);
    renderFinal();
    if (S.answer) saveLast();
    if (S.finishReason === 'cancelled') {
      setStatus('', S.answer ? ('已停止，保留已生成 ' + chars + ' 字。') : '已停止。');
    } else if (!S.answer) {
      S.lastError = S.reasoning ? '模型仅返回思考内容，未返回正文，请重试。' : '模型未返回正文，请重试。';
      renderFinal();
      setStatus('err', S.lastError);
    } else if (S.finishReason === 'length') {
      setStatus('ok', '生成达到 max_tokens 上限（结果可能未完） · ' + S.model + ' · ' + secs + ' 秒 · ' + chars + ' 字');
    } else {
      setStatus('ok', '生成完成 · ' + S.model + ' · 思考 ' + AI_EFFORT + ' · ' + secs + ' 秒 · ' + chars + ' 字');
    }
  }
  function startRequest(isRegen) {
    ensureBound();
    var cfg = syncConfigFromUi();
    var key = (cfg.apiKey || '').trim();
    if (!key) {
      setStatus('err', '请先填写 DeepSeek API Key。');
      var ki = $('aiKey');
      if (ki) ki.focus();
      return;
    }
    var endpoint;
    try {
      endpoint = normalizeEndpoint(cfg.endpoint);
    } catch (e) {
      setStatus('err', e.message);
      var ep = $('aiEndpoint');
      if (ep) ep.focus();
      return;
    }
    if (!S.data && !S.charts) {
      setStatus('err', '尚未排盘，无法生成 AI 断课。');
      return;
    }
    if (S.running) {
      cancelTransport();
      S.running = false;
      clearRequestTimers();
    }
    S.model = normalizeModel(cfg.model);
    S.question = cfg.question || '';
    S.endpoint = endpoint;
    S.answer = '';
    S.reasoning = '';
    S.finishReason = '';
    S.lastError = '';
    S.resultMeta = '';
    S.startedAt = Date.now();
    S.lastTs = 0;
    S.running = true;
    S.reqId = makeId();
    var reqId = S.reqId;
    clearResultFields();
    // clearResultFields 会重置部分字段，重新写入本次信息
    S.startedAt = Date.now();
    S.model = normalizeModel(cfg.model);
    S.question = cfg.question || '';
    S.endpoint = endpoint;
    ensureResultCardVisible(true);
    var ans = $('aiAnswer');
    if (ans) {
      ans.className = 'ai-answer streaming';
      ans.innerHTML = '<span class="ai-stream-hint">正在整理盘面与知识库节录…</span><span class="ai-cur"></span>';
    }
    var meta = $('aiResultMeta');
    if (meta) meta.textContent = S.model + ' · 准备中…';
    setRunningUi(true);
    setStatus('busy', '正在整理盘面与知识库节录…');
    ensureKB().then(function () {
      if (!S.running || S.reqId !== reqId) return;
      S.kbReady = true;
      var a = S.analysis || (window.MoiraInterpret ? window.MoiraInterpret.analyze(S.data, S.charts) : null);
      if (!a) throw new Error('盘面分析失败');
      S.analysis = a;
      buildKbSelection(a);
      var user = buildUserPrompt();
      var bodyObj = {
        model: AI_MODEL,
        messages: [
          { role: 'system', content: SYSTEM_PROMPT },
          { role: 'user', content: user }
        ],
        stream: true,
        max_tokens: AI_MAX_TOKENS,
        thinking: { type: 'enabled' },
        reasoning_effort: AI_EFFORT,
        temperature: AI_TEMPERATURE
      };
      var body = JSON.stringify(bodyObj);
      setStatus('busy', '正在请求 DeepSeek（' + S.model + ' · 思考 ' + AI_EFFORT + '）…');
      if (meta) meta.textContent = S.model + ' · 思考 ' + AI_EFFORT + ' · 连接中…';
      S.timer = setTimeout(function () {
        if (S.running && S.reqId === reqId) {
          cancelTransport();
          onError(reqId, '请求超时（超过 ' + Math.round(REQUEST_TIMEOUT_MS / 1000) + ' 秒）');
        }
      }, REQUEST_TIMEOUT_MS);
      sendRequest(reqId, endpoint, key, body);
    }).catch(function (e) {
      if (S.running && S.reqId === reqId) onError(reqId, e && e.message ? e.message : String(e));
    });
  }
  function startStop() {
    if (!S.running) return;
    var id = S.reqId;
    cancelTransport();
    if (S.renderTimer) { clearTimeout(S.renderTimer); S.renderTimer = null; }
    finishRequest('cancelled');
    // native 取消后的回调可能晚到，reqId 已清空，会被忽略。
    void id;
  }

  // ---------- transports ----------
  function sendRequest(reqId, endpoint, key, body) {
    if (BRIDGE && typeof BRIDGE.deepseekStart === 'function') {
      S.transport = 'native';
      var raw;
      try {
        raw = BRIDGE.deepseekStart(reqId, endpoint, key, body);
      } catch (e) {
        onError(reqId, e && e.message ? e.message : String(e));
        return;
      }
      var res = parseJsonSafe(raw);
      if (!res || !res.ok) onError(reqId, (res && res.error) || '无法启动 DeepSeek 请求');
      return;
    }
    S.transport = 'browser';
    var ctrl = (typeof AbortController !== 'undefined') ? new AbortController() : null;
    S.controller = ctrl;
    var opts = {
      method: 'POST',
      headers: {
        'Authorization': 'Bearer ' + key,
        'Content-Type': 'application/json; charset=utf-8',
        'Accept': 'text/event-stream'
      },
      body: body
    };
    if (ctrl) opts.signal = ctrl.signal;
    var finishReason = 'stop';
    var doneFlag = false;

    function applyChunk(chunk) {
      if (!chunk || typeof chunk !== 'object') return;
      if (chunk.error) {
        onError(reqId, (chunk.error && chunk.error.message) || 'DeepSeek 返回错误');
        doneFlag = true;
        return;
      }
      var choices = chunk.choices;
      if (!choices || !choices.length) return;
      var ch = choices[0] || {};
      var d = ch.delta || ch.message || {};
      if (d.reasoning_content) onDelta(reqId, 'reasoning', d.reasoning_content);
      if (d.content) onDelta(reqId, 'content', d.content);
      if (ch.finish_reason) finishReason = ch.finish_reason;
    }
    function handleSseLine(line) {
      if (doneFlag || !S.running || S.reqId !== reqId) return;
      line = String(line || '').replace(/\r$/, '');
      if (!line || line.charAt(0) === ':') return;
      if (line.indexOf('data:') !== 0) return;
      var data = line.slice(5).trim();
      if (!data || data === '[DONE]') return;
      var chunk = parseJsonSafe(data);
      if (chunk) applyChunk(chunk);
    }

    fetch(endpoint, opts).then(function (res) {
      if (!res.ok) {
        return res.text().then(function (t) {
          var msg = t || '';
          var j = parseJsonSafe(t);
          if (j && j.error && j.error.message) msg = j.error.message;
          else if (j && j.message) msg = j.message;
          throw new Error('DeepSeek HTTP ' + res.status + (msg ? '：' + clampText(msg, 400) : ''));
        });
      }
      var ct = (res.headers && res.headers.get && res.headers.get('content-type')) || '';
      if (!res.body || !res.body.getReader || /application\/json/i.test(ct)) {
        return res.text().then(function (t) {
          if (doneFlag) return;
          if (/text\/event-stream/i.test(ct) || /^\s*data:/m.test(t)) {
            t.split(/\r?\n/).forEach(handleSseLine);
          } else {
            var j = parseJsonSafe(t);
            if (j) applyChunk(j);
            else if (t.trim()) throw new Error('接口返回无法解析：' + clampText(t, 200));
          }
          if (!doneFlag && S.running && S.reqId === reqId) onDone(reqId, finishReason);
          doneFlag = true;
        });
      }
      var reader = res.body.getReader();
      var dec = (typeof TextDecoder !== 'undefined') ? new TextDecoder('utf-8') : null;
      var buf = '';
      function pump() {
        return reader.read().then(function (r) {
          if (doneFlag || !S.running || S.reqId !== reqId) {
            try { reader.cancel(); } catch (e) { }
            return;
          }
          if (r.done) {
            if (buf.trim()) handleSseLine(buf);
            if (!doneFlag && S.running && S.reqId === reqId) onDone(reqId, finishReason);
            doneFlag = true;
            return;
          }
          buf += dec ? dec.decode(r.value, { stream: true }) : String.fromCharCode.apply(null, r.value);
          var idx;
          while ((idx = buf.indexOf('\n')) >= 0) {
            var line = buf.slice(0, idx);
            buf = buf.slice(idx + 1);
            handleSseLine(line);
          }
          return pump();
        });
      }
      return pump();
    }).catch(function (err) {
      if (!S.running || S.reqId !== reqId) return;
      if (doneFlag) return;
      if (err && (err.name === 'AbortError' || /aborted|abort/i.test(err.message || ''))) {
        onDone(reqId, 'cancelled');
      } else {
        onError(reqId, err && err.message ? err.message : String(err));
      }
    });
  }

  // ---------- public callbacks (called by native bridge / transport) ----------
  function onDelta(requestId, kind, text) {
    if (!S.running || requestId !== S.reqId || !text) return;
    if (kind === 'reasoning') S.reasoning += text;
    else S.answer += text;
    scheduleStreamRender();
  }
  function onDone(requestId, reason) {
    if (!S.running || requestId !== S.reqId) return;
    finishRequest(reason || 'stop');
  }
  function onError(requestId, message) {
    if (!S.running || requestId !== S.reqId) return;
    S.running = false;
    clearRequestTimers();
    S.controller = null;
    S.transport = '';
    S.reqId = '';
    S.lastError = friendlyError(message);
    S.finishReason = 'error';
    S.lastDuration = Math.max(0, Date.now() - S.startedAt);
    S.resultMeta = (S.model || '') + ' · 生成失败';
    setRunningUi(false);
    renderFinal();
    setStatus('err', S.lastError);
  }

  // ---------- actions ----------
  function copyText(text, okMsg) {
    function done(ok) {
      if (ok) setStatus('ok', okMsg || '已复制到剪贴板');
      else setStatus('err', '复制失败，请长按选择文本复制。');
    }
    try {
      if (navigator.clipboard && navigator.clipboard.writeText) {
        navigator.clipboard.writeText(text).then(function () { done(true); }, function () { fallback(); });
      } else fallback();
    } catch (e) { fallback(); }
    function fallback() {
      try {
        var ta = document.createElement('textarea');
        ta.value = text;
        ta.style.position = 'fixed';
        ta.style.left = '-9999px';
        document.body.appendChild(ta);
        ta.select();
        var ok = document.execCommand('copy');
        document.body.removeChild(ta);
        done(!!ok);
      } catch (e2) { done(false); }
    }
  }
  function exportText() {
    if (!S.answer) { setStatus('err', '暂无断课内容可导出。'); return; }
    var lines = [];
    lines.push('灵台星海 · AI 断课');
    lines.push('生成时间：' + fmtTime(S.lastTs || Date.now()));
    lines.push('模型：' + (S.model || '—') + '（thinking enabled，reasoning_effort=' + AI_EFFORT + '）');
    if (S.question) lines.push('所问：' + S.question);
    var inp = (S.data && S.data.input) || {};
    lines.push('盘面：' + (inp.date || '—') + ' ' + (inp.time || '—') + ' ' + ((S.data && S.data.meta && S.data.meta.zodiac) || ''));
    lines.push('');
    lines.push('【AI 断课】');
    lines.push(S.answer);
    if (S.reasoning) {
      lines.push('');
      lines.push('【深度思考（模型输出，仅供参考）】');
      lines.push(S.reasoning);
    }
    lines.push('');
    lines.push('说明：AI 生成内容可能有误，请以知识库原文与离线占断页为准；仅作传统文化研究参考，不作确定性宿命断言。');
    var text = lines.join('\n');
    var d = new Date();
    var name = 'lingtai-ai-duanke-' + d.getFullYear() + pad2(d.getMonth() + 1) + pad2(d.getDate()) +
      '-' + pad2(d.getHours()) + pad2(d.getMinutes()) + '.txt';
    if (BRIDGE && typeof BRIDGE.exportFile === 'function') {
      try {
        var r = parseJsonSafe(BRIDGE.exportFile(name, 'text/plain', text));
        if (!r || !r.ok) throw new Error((r && r.error) || '保存失败');
        setStatus('ok', '已导出 TXT：' + (r.saved || r.name || name));
        return;
      } catch (e) {
        setStatus('err', '导出失败：' + (e && e.message ? e.message : e));
        return;
      }
    }
    var blob = new Blob([text], { type: 'text/plain;charset=utf-8' });
    var url = URL.createObjectURL(blob);
    var a = document.createElement('a');
    a.href = url; a.download = name;
    document.body.appendChild(a); a.click();
    setTimeout(function () { document.body.removeChild(a); URL.revokeObjectURL(url); }, 300);
    setStatus('ok', '已导出 TXT：' + name);
  }

  // ---------- events / lifecycle ----------
  function ensureBound() {
    if (S.bound) return;
    if (document.readyState === 'loading') return;
    bind();
  }
  function bind() {
    if (S.bound) return;
    S.bound = true;
    S.config = loadConfig();
    fillConfigUi();
    setRunningUi(false);
    updateRunButton();

    var key = $('aiKey');
    if (key) key.addEventListener('input', function () {
      if (S.config) { S.config.apiKey = key.value.trim(); saveConfig(); }
      updateConfigBadge();
    });
    var clr = $('aiKeyClear');
    if (clr) clr.addEventListener('click', function () {
      if (key) key.value = '';
      if (S.config) S.config.apiKey = '';
      saveConfig();
      updateConfigBadge();
      setStatus('', '已清除本机保存的 API Key。');
    });
    ['aiModel', 'aiQuestion', 'aiEndpoint'].forEach(function (id) {
      var el = $(id);
      if (!el) return;
      el.addEventListener('input', function () {
        if (!S.config) S.config = loadConfig();
        if (id === 'aiModel') S.config.model = normalizeModel(el.value);
        else if (id === 'aiQuestion') S.config.question = el.value.trim();
        else if (id === 'aiEndpoint') S.config.endpoint = el.value.trim();
        saveConfig();
      });
      el.addEventListener('change', function () {
        if (!S.config) S.config = loadConfig();
        if (id === 'aiModel') S.config.model = normalizeModel(el.value);
        else if (id === 'aiQuestion') S.config.question = el.value.trim();
        else if (id === 'aiEndpoint') S.config.endpoint = el.value.trim();
        saveConfig();
      });
    });
    var run = $('aiRun');
    if (run) run.addEventListener('click', function () { startRequest(false); });
    var regen = $('aiRegen');
    if (regen) regen.addEventListener('click', function () { startRequest(true); });
    var stop = $('aiStop');
    if (stop) stop.addEventListener('click', startStop);
    var clear = $('aiClear');
    if (clear) clear.addEventListener('click', clearAllResult);
    var copy = $('aiCopy');
    if (copy) copy.addEventListener('click', function () {
      if (!S.answer) return;
      copyText(S.answer, '已复制断课内容（' + S.answer.length + ' 字）');
    });
    var exp = $('aiExport');
    if (exp) exp.addEventListener('click', exportText);
    var kbList = $('aiKbList');
    if (kbList) kbList.addEventListener('click', function (e) {
      var li = e.target.closest('li[data-item],li[data-doc]');
      if (!li) return;
      var id = li.getAttribute('data-item');
      if (id) {
        if (window.MoiraDB && window.MoiraDB.openItem) window.MoiraDB.openItem(id);
        else if (window.KnowledgeDB && window.KnowledgeDB.loaded) {
          var it = window.KnowledgeDB.getItem(id);
          if (it) setStatus('', '细目 ' + id + '：' + it.title);
        }
        return;
      }
      var did = li.getAttribute('data-doc');
      if (did) {
        if (window.MoiraDB && window.MoiraDB.openDoc) window.MoiraDB.openDoc(did);
        else if (window.KnowledgeDB && window.KnowledgeDB.loaded) {
          var doc = window.KnowledgeDB.getDoc(did);
          if (doc) setStatus('', '文档：' + doc.title);
        }
      }
    });
    if (!S.data && !S.charts) renderChartSummary();
  }

  function onChart(data, charts) {
    ensureBound();
    var oldSig = S.sig;
    S.data = data || null;
    S.charts = charts || null;
    var sig = chartSig(data, charts);
    var changed = sig !== oldSig;
    S.sig = sig;
    S.analysis = (data || charts) && window.MoiraInterpret ? window.MoiraInterpret.analyze(data, charts) : null;
    renderChartSummary();
    if (changed) {
      if (S.running) {
        cancelTransport();
        S.running = false;
        S.reqId = '';
        clearRequestTimers();
        setRunningUi(false);
      }
      clearResultFields();
      ensureResultCardVisible(false);
      if (!tryRestoreLast()) {
        setStatus('', (data || charts) ? '盘面已更新；填写 API Key 后点击「生成 AI 断课」。' : '尚未排盘。');
      }
    }
    if (S.kbRequested) refreshKb();
    updateRunButton();
  }

  function onOpen(data, charts) {
    ensureBound();
    if (data || charts) {
      if (data !== S.data || charts !== S.charts) onChart(data, charts);
      else renderChartSummary();
    }
    S.kbRequested = true;
    refreshKb();
    updateRunButton();
    if (!S.running && !S.answer && !S.lastError) {
      var st = $('aiStatus');
      var cur = st ? st.textContent : '';
      if (!cur || /^正在准备…?$/.test(cur)) {
        setStatus('', (S.data || S.charts) ? '填写 API Key 后点击「生成 AI 断课」。' : '尚未排盘。');
      }
    }
  }

  window.MoiraAI = {
    onChart: onChart,
    onOpen: onOpen,
    onDelta: onDelta,
    onDone: onDone,
    onError: onError,
    // 调试/测试用
    _buildPrompt: function () {
      ensureKB();
      return { system: SYSTEM_PROMPT, user: buildUserPrompt() };
    },
    _state: S
  };

  if (document.readyState === 'loading')
    document.addEventListener('DOMContentLoaded', bind);
  else bind();
})();
