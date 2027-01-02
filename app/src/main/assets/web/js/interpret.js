/* 星海琼林 · 离线占断（知识库规则引擎 + 引文自检） */
(function () {
  'use strict';

  var ITEM_TITLES = {
    '01-3': '四时气数·昼夜明晦', '02-1': '三主', '02-2': '十一曜象意', '02-3': '气数与四时论',
    '02-4': '十二宫详解', '02-5': '先后天心法',
    '02-7': '至宝论', '02-8': '天星化曜',
    '03-1': '天官化曜与象意', '03-2': '变五行生克', '03-3': '填冲守钓与经络贯串',
    '03-4': '果老叠天官技法', '03-5': '财官印快速读取',
    '04-1': '虚实我他动静', '04-3': '颠倒五行', '04-4': '琴堂六亲定位',
    '05-1': '洞微大限', '05-2': '阳九限', '05-3': '飞限', '05-4': '太岁填钓',
    '05-5': '顶星', '05-6': '月限', '05-7': '流星应用',
    '07-1': '父母', '07-2': '婚姻', '07-3': '学业', '07-4': '财运',
    '07-5': '事业', '07-6': '性格', '07-7': '健康', '07-8': '合盘与占卜',
    '08-3': '十一主化曜应用', '08-5': '星官行限'
  };

  var STRONG_HOUSES = ['命宫', '官禄', '田宅', '夫妻', '男女', '福德', '财帛'];
  var WEAK_HOUSES = ['兄弟', '奴仆', '疾厄', '相貌', '迁移'];
  var STAR_HOME_BRANCH = {
    '日': ['午'], '月': ['未'], '木': ['寅', '亥'], '火': ['卯', '戌'],
    '土': ['子', '丑'], '金': ['辰', '酉'], '水': ['申', '巳']
  };
  var STAR_XIU_ELEM = { '日': '日', '月': '月', '木': '木', '火': '火', '土': '土', '金': '金', '水': '水' };
  var NU_JI_NAMES = ['禄马', '禄勋', '禄神', '禄元', '天禄', '驿马', '天马', '贵人', '天乙', '天贵', '玉贵', '长生', '帝旺', '殿驾', '岁殿', '岁驾', '崇勋', '临官', '冠带'];
  var NU_XIONG_NAMES = ['的杀', '劫杀', '阳刃', '飞刃', '阴刃', '亡神', '飞廉', '大杀', '六害', '贯索', '勾神', '死', '绝'];
  var STAGE_NAMES = ['长生', '沐浴', '冠带', '临官', '帝旺', '衰', '病', '死', '墓', '绝', '胎', '养'];
  var DOC_ZHANGGUO = 'raw-02-张果星宗-精校本-v2-0-纯文字版';
  var DOC_TIANGUAN = 'raw-03-天官五星-和谐版-';
  var DOC_KANPAN_QIANGRUO = '七政四余理法篇——论强弱';
  var DOC_KANPAN_NUPU = '七政四余之入手篇——论十二宫所守拱照活变看法';
  // 《看盘入手》起手必读十篇（今人汇编，非古籍；AI 提示词常驻，看盘必须）。
  var DOC_KANPAN_DX = '七政四余技法篇——论大限行度要诀';
  var DOC_KANPAN_ML = '七政四余技法篇——命限流年总论';
  var DOC_KANPAN_XX = '七政四余技法篇——小限法在论流年时的具体运用';
  var DOC_XIAOXIAN_ARTICLE = 'raw-05-看小限法在七政四余中的深入应用-虚中之行';
  var DOC_ANMING = 'raw-01-星学大成-十二宫安命论';
  var DOC_ANMING2 = 'raw-01-星学正脉-十二宫安命论';
  // 今人课程讲义《木马七政四余课程（完整版）》（非古籍；尽三出处）。
  var DOC_MUMA = 'raw-02-木马七政四余课程-完整版';
  // 今人整理图文《顶的解》（非古籍；「顶」的五种表述）。
  var DOC_DINGDE = 'raw-05-顶的解-文字整理';
  // 今人文章《土月同躔吉？凶？之论》（非古籍；转引《张果星宗》第 71 条等）。
  var DOC_TUYUE = 'raw-02-土月同躔吉凶之论-文字整理';
  // 李光浦《果老星宗新诠》（今人著作，非古籍、非郑氏原断；论坛帖汇编，实收 36 案）。
  var DOC_XINQUAN = 'raw-02-果老星宗新诠-文字整理';
  var OPP = {
    '子': '午', '午': '子', '丑': '未', '未': '丑', '寅': '申', '申': '寅',
    '卯': '酉', '酉': '卯', '辰': '戌', '戌': '辰', '巳': '亥', '亥': '巳'
  };
  var SANHE = {
    '申': ['子', '辰'], '子': ['申', '辰'], '辰': ['申', '子'],
    '亥': ['卯', '未'], '卯': ['亥', '未'], '未': ['亥', '卯'],
    '寅': ['午', '戌'], '午': ['寅', '戌'], '戌': ['寅', '午'],
    '巳': ['酉', '丑'], '酉': ['巳', '丑'], '丑': ['巳', '酉']
  };
  // 尽三三方顺序（今人课程讲义第 3 课固定表：三方四正同组先近后远）
  var JINSAN_SANHE = {
    '寅': ['午', '戌'], '午': ['寅', '戌'], '戌': ['午', '寅'],
    '亥': ['卯', '未'], '卯': ['亥', '未'], '未': ['卯', '亥'],
    '申': ['子', '辰'], '子': ['申', '辰'], '辰': ['子', '申'],
    '巳': ['酉', '丑'], '酉': ['巳', '丑'], '丑': ['酉', '巳']
  };
  // 余奴相犯四组：正星与余星相见即犯（火罗、水孛、木气、土计）
  var JINSAN_YUNU = [['火', '罗'], ['水', '孛'], ['木', '炁'], ['土', '计']];
  var JINSAN_MONTH_WATER = '辰巳午未申酉';
  var YIN_BRANCHES = '丑卯巳未酉亥';
  var YANG_BRANCHES = '子寅辰午申戌';

  var STEM_ORDER = ['甲', '乙', '丙', '丁', '戊', '己', '庚', '辛', '壬', '癸'];
  var STEM_INFO = {
    '甲': { el: '木', pol: 1 }, '乙': { el: '木', pol: -1 },
    '丙': { el: '火', pol: 1 }, '丁': { el: '火', pol: -1 },
    '戊': { el: '土', pol: 1 }, '己': { el: '土', pol: -1 },
    '庚': { el: '金', pol: 1 }, '辛': { el: '金', pol: -1 },
    '壬': { el: '水', pol: 1 }, '癸': { el: '水', pol: -1 }
  };
  var STEM_TO_STAR = {
    '甲': '火', '乙': '孛', '丙': '木', '丁': '金', '戊': '土',
    '己': '月', '庚': '水', '辛': '炁', '壬': '计', '癸': '罗'
  };
  var GOD_TO_HUA = {
    '比肩': '天禄', '劫财': '天暗', '食神': '天福', '伤官': '天耗', '偏财': '天荫',
    '正财': '天贵', '七杀': '天刑', '正官': '天官', '偏印': '天囚', '正印': '天权'
  };
  var WEN_XING = {
    '甲': '罗', '乙': '计', '丙': '金', '丁': '火', '戊': '金',
    '己': '炁', '庚': '木', '辛': '土', '壬': '日', '癸': '月'
  };
  var KUI_XING = {
    '甲': '月', '乙': '日', '丙': '罗', '丁': '计', '戊': '火',
    '己': '金', '庚': '水', '辛': '孛', '壬': '炁', '癸': '木'
  };
  // 流年天禄（十干禄）：甲禄在寅、乙卯、丙戊巳、丁己午、庚申、辛酉、壬亥、癸子
  var LU_BY_GAN = {
    '甲': '寅', '乙': '卯', '丙': '巳', '丁': '午', '戊': '巳',
    '己': '午', '庚': '申', '辛': '酉', '壬': '亥', '癸': '子'
  };
  var GEN = { '木': '火', '火': '土', '土': '金', '金': '水', '水': '木' };
  var KE = { '木': '土', '土': '水', '水': '火', '火': '金', '金': '木' };
  // 星情：十一曜五行（四余依《张果星宗》四余用：紫炁木之余、月孛水之余、罗睺火之余、计都土之余）
  var STAR_MOOD_ELEM = {
    '日': '火', '月': '水', '木': '木', '火': '火', '土': '土', '金': '金', '水': '水',
    '炁': '木', '孛': '水', '罗': '火', '计': '土'
  };
  var SEASON_BY_BRANCH = {
    '寅': '春', '卯': '春', '辰': '春', '巳': '夏', '午': '夏', '未': '夏',
    '申': '秋', '酉': '秋', '戌': '秋', '亥': '冬', '子': '冬', '丑': '冬'
  };
  var SEASON_ELEM = { '春': '木', '夏': '火', '秋': '金', '冬': '水' };
  var EARTH_MONTHS = '辰戌丑未';
  var SEASON_CLIMATE_CAT = { '春': '暖', '夏': '热', '秋': '凉', '冬': '寒' };
  // 节气气候：按月支交节后的二十四节气定寒暖，不以春夏秋冬四字概断
  var TERM_MONTH = {
    '立春': '寅', '雨水': '寅', '惊蛰': '卯', '春分': '卯', '清明': '辰', '谷雨': '辰',
    '立夏': '巳', '小满': '巳', '芒种': '午', '夏至': '午', '小暑': '未', '大暑': '未',
    '立秋': '申', '处暑': '申', '白露': '酉', '秋分': '酉', '寒露': '戌', '霜降': '戌',
    '立冬': '亥', '小雪': '亥', '大雪': '子', '冬至': '子', '小寒': '丑', '大寒': '丑'
  };
  var TERM_CLIMATE = {
    '立春': { label: '仍寒', cat: '寒', note: '春仍冬令，其气犹寒' },
    '雨水': { label: '仍寒', cat: '寒', note: '春仍冬令，其气犹寒' },
    '惊蛰': { label: '微寒向暖', cat: '凉', note: '惊蛰变气为韶，寒退向暖而犹带微寒' },
    '春分': { label: '暖', cat: '暖', note: '春分之燠气始得以生物' },
    '清明': { label: '暖', cat: '暖', note: '春温' },
    '谷雨': { label: '暖', cat: '暖', note: '春温' },
    '立夏': { label: '犹燠', cat: '暖', note: '夏仍春令，其气犹燠' },
    '小满': { label: '犹燠', cat: '暖', note: '夏仍春令，其气犹燠' },
    '芒种': { label: '向热', cat: '热', note: '芒种变气，暑气渐盛' },
    '夏至': { label: '热', cat: '热', note: '夏至之热气始得以长物' },
    '小暑': { label: '炎热', cat: '热', note: '暑热' },
    '大暑': { label: '炎热', cat: '热', note: '暑热' },
    '立秋': { label: '犹热', cat: '热', note: '秋仍夏令，其气犹热；初秋火气未除' },
    '处暑': { label: '犹热', cat: '热', note: '秋仍夏令，其气犹热；处暑后暑气渐退而未尽' },
    '白露': { label: '向凉', cat: '凉', note: '白露变气，暑退向凉' },
    '秋分': { label: '凉', cat: '凉', note: '秋分之凉气始得以成物' },
    '寒露': { label: '已寒', cat: '寒', note: '戌月向寒之时' },
    '霜降': { label: '已寒', cat: '寒', note: '戌月向寒之时；霜降后寒气渐重' },
    '立冬': { label: '犹凉', cat: '凉', note: '冬仍秋令，其气犹凉' },
    '小雪': { label: '犹凉', cat: '凉', note: '冬仍秋令，其气犹凉' },
    '大雪': { label: '向寒', cat: '寒', note: '大雪变气，寒气渐盛' },
    '冬至': { label: '寒', cat: '寒', note: '冬至之寒气始得以收物' },
    '小寒': { label: '严寒', cat: '寒', note: '天气严凝' },
    '大寒': { label: '严寒', cat: '寒', note: '天气严凝' }
  };
  var MONTH_CLIMATE = {
    '寅': { label: '仍寒', cat: '寒', note: '春仍冬令，其气犹寒' },
    '卯': { label: '微寒向暖', cat: '凉', note: '早春犹带微寒，较寅月渐暖' },
    '辰': { label: '暖', cat: '暖', note: '春温' },
    '巳': { label: '犹燠', cat: '暖', note: '夏仍春令，其气犹燠' },
    '午': { label: '热', cat: '热', note: '夏至热气用事' },
    '未': { label: '炎热', cat: '热', note: '暑热' },
    '申': { label: '犹热', cat: '热', note: '秋仍夏令，其气犹热；初秋火气未除' },
    '酉': { label: '凉', cat: '凉', note: '秋分之凉气始得以成物' },
    '戌': { label: '已寒', cat: '寒', note: '戌月向寒之时' },
    '亥': { label: '犹凉', cat: '凉', note: '冬仍秋令，其气犹凉' },
    '子': { label: '寒', cat: '寒', note: '冬至之寒气始得以收物' },
    '丑': { label: '严寒', cat: '寒', note: '天气严凝' }
  };
  var STAR_ORDER = ['日', '月', '木', '火', '土', '金', '水', '炁', '孛', '罗', '计'];
  var XIANG_DAY = ['日', '木', '土', '水', '炁', '计', '孛'];
  var XIANG_NIGHT = ['月', '火', '金', '罗'];
  var XIU_PAIRS = '角木 亢金 氐土 房日 心月 尾火 箕水 斗木 牛金 女土 虚日 危月 室火 壁水 奎木 娄金 胃土 昴日 毕月 觜火 参水 井木 鬼金 柳土 星日 张月 翼火 轸水';
  var XIU_ELEM = {};
  XIU_PAIRS.split(' ').forEach(function (x) {
    if (x.length >= 2) XIU_ELEM[x.charAt(0)] = x.charAt(1);
  });
  // 同五行四度相通（木金土日月火水各四宿）
  var XIU_GROUPS = {};
  XIU_PAIRS.split(' ').forEach(function (x) {
    if (x.length >= 2) {
      var el = x.charAt(1);
      if (!XIU_GROUPS[el]) XIU_GROUPS[el] = [];
      XIU_GROUPS[el].push(x.charAt(0));
    }
  });

  // ---------- helpers ----------
  function esc(s) {
    return String(s == null ? '' : s)
      .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;');
  }
  function norm(s) {
    return String(s == null ? '' : s).replace(/\*\*/g, '').replace(/`/g, '').replace(/\s+/g, ' ').trim();
  }
  function q(t, item, doc, title) {
    var out = { t: t, item: item, doc: doc || ('detail-' + String(item || '').slice(0, 2)) };
    if (title) out.title = title;
    return out;
  }
  function xq(t, item) {
    return q(t, item, DOC_XIAOXIAN_ARTICLE, '看小限法在七政四余中的深入应用');
  }
  function tenGodOf(selfStem, targetStem) {
    var a = STEM_INFO[selfStem], b = STEM_INFO[targetStem];
    if (!a || !b) return '';
    if (a.el === b.el) return a.pol === b.pol ? '比肩' : '劫财';
    if (GEN[a.el] === b.el) return a.pol === b.pol ? '食神' : '伤官';
    if (GEN[b.el] === a.el) return a.pol === b.pol ? '偏印' : '正印';
    if (KE[a.el] === b.el) return a.pol === b.pol ? '偏财' : '正财';
    if (KE[b.el] === a.el) return a.pol === b.pol ? '七杀' : '正官';
    return '';
  }
  function parseXiuSeg(s) {
    var str = String(s || '').trim();
    var m = /^(\d+)\s*([\u4e00-\u9fff])([木金土日月火水])(?:(\d+)['′]?(\d+)["″]?)?/.exec(str);
    if (m) {
      return {
        name: m[2], element: m[3],
        deg: parseInt(m[1], 10),
        min: m[4] ? parseInt(m[4], 10) : 0,
        sec: m[5] ? parseInt(m[5], 10) : 0
      };
    }
    var m1 = /^\d*\s*([\u4e00-\u9fff])([木金土日月火水])/.exec(str);
    if (m1) return { name: m1[1], element: m1[2], deg: null, min: 0, sec: 0 };
    var m2 = /^\s*([\u4e00-\u9fff])/.exec(str);
    if (m2) return { name: m2[1], element: XIU_ELEM[m2[1]] || '', deg: null, min: 0, sec: 0 };
    return { name: '', element: '', deg: null, min: 0, sec: 0 };
  }
  function sameXiu(a, b) {
    return !!(a && b && a.name && b.name && a.name === b.name);
  }
  function sameXiuDegree(a, b) {
    return !!(sameXiu(a, b) && a.deg != null && b.deg != null && a.deg === b.deg);
  }
  function sameXiuElement(a, b) {
    return !!(a && b && a.element && b.element && a.element === b.element);
  }
  function branchAdjacent(a, b) {
    var order = '子丑寅卯辰巳午未申酉戌亥';
    var i = order.indexOf(a), j = order.indexOf(b);
    if (i < 0 || j < 0) return false;
    var d = (i - j + 12) % 12;
    return d === 1 || d === 11;
  }
  function flankBranches(branch) {
    var order = '子丑寅卯辰巳午未申酉戌亥';
    var i = order.indexOf(branch);
    if (i < 0) return [];
    return [order[(i + 11) % 12], order[(i + 1) % 12]];
  }
  function starOwnElement(name) {
    return starElement(name);
  }
  function isKeStar(starName, targetElem) {
    var e = starOwnElement(starName);
    return !!(e && targetElem && KE[e] === targetElem);
  }
  function isYinBranch(b) { return YIN_BRANCHES.indexOf(b) >= 0; }
  function isYangBranch(b) { return YANG_BRANCHES.indexOf(b) >= 0; }
  function opp(b) { return OPP[b] || ''; }
  function sanhe(a, b) {
    if (!a || !b || a === b) return false;
    return !!(SANHE[a] && SANHE[a].indexOf(b) >= 0);
  }
  function inList(arr, v) { return !!arr && arr.indexOf(v) >= 0; }
  function sameHouseStar(a, b) {
    return !!(a && b && a.house && b.house && a.house.branch === b.house.branch);
  }
  function houseHasShensha(h, names) {
    if (!h) return false;
    var list = h.shensha || [];
    for (var i = 0; i < names.length; i++) if (list.indexOf(names[i]) >= 0) return true;
    return false;
  }
  function fmtXiu(x) {
    if (!x || !x.name) return '';
    return x.name + (x.element || '');
  }
  function fmtHouse(h) {
    if (!h) return '—';
    var tags = [];
    if (h.strength) tags.push(h.strength + '宫');
    if (h.state === '实') tags.push('实');
    else if (h.state === '虚') tags.push('虚');
    if (h.stage) tags.push(h.stage);
    return h.branch + '·' + h.name + (tags.length ? '（' + tags.join('，') + '）' : '');
  }
  function fmtPlanet(s) {
    if (!s) return '—';
    var x = parseXiuSeg(s.xiu);
    var tags = [];
    if (x.name) tags.push('躔' + fmtXiu(x));
    if (s.state) tags.push(s.state + '行');
    return s.name + '落' + s.house.branch + '·' + s.house.name +
      (tags.length ? '（' + tags.join('，') + '）' : '');
  }
  function shenshaText(h, cap) {
    var list = (h && h.shensha) || [];
    if (cap && list.length > cap) return list.slice(0, cap).join('、') + '…';
    return list.join('、') || '无';
  }
  function hasAnyShensha(ctx, starNames, names) {
    for (var i = 0; i < starNames.length; i++) {
      var s = getStar(ctx, starNames[i]);
      if (!s) continue;
      for (var j = 0; j < names.length; j++) if ((s.shensha || []).indexOf(names[j]) >= 0) return true;
    }
    return false;
  }
  function starNamesWithShensha(ctx, names) {
    var out = [];
    ctx.planetList.forEach(function (p) {
      var labels = [];
      for (var i = 0; i < names.length; i++) {
        if ((p.shensha || []).indexOf(names[i]) >= 0) labels.push(names[i]);
      }
      if (labels.length) out.push(p.name + '·' + labels.join('/'));
    });
    return out;
  }
  function houseNamesWithShensha(ctx, names) {
    var out = [];
    ctx.houseList.forEach(function (h) {
      for (var i = 0; i < names.length; i++) {
        if ((h.shensha || []).indexOf(names[i]) >= 0) { out.push(h.branch + h.name + '·' + names[i]); break; }
      }
    });
    return out;
  }
  function getStar(ctx, name) { return ctx.planetsByName[name] || null; }
  function getHouse(ctx, name) { return ctx.housesByName[name] || null; }
  function starElement(name) {
    if (name === '日') return '火';
    if (name === '月') return '水';
    return name || '';
  }
  // 宿度五行：房虚昴星以日火为主、心危毕张以月水为主，故日度作火、月度作水
  function xiuEffectiveElem(elem) {
    if (elem === '日') return '火';
    if (elem === '月') return '水';
    return elem || '';
  }
  function starXiu(ctx, name) {
    var s = getStar(ctx, name);
    return s ? parseXiuSeg(s.xiu) : null;
  }
  function lonDiff180(a, b) {
    if (a == null || b == null) return null;
    var raw = ((a - b) % 360 + 360) % 360;
    return Math.abs(raw - 180);
  }
  function starAspect(a, b) {
    if (!a || !b || !a.house || !b.house) {
      return { same: false, sameDeg: false, opp: false, oppDeg: false, sanhe: false, jing: false, guan: false, chuan: false };
    }
    var ab = a.house.branch, bb = b.house.branch;
    var ax = parseXiuSeg(a.xiu), bx = parseXiuSeg(b.xiu);
    var same = ab === bb;
    var oppB = !!ab && opp(ab) === bb;
    var diff = lonDiff180(a.lon, b.lon);
    return {
      same: same,
      sameDeg: same && sameXiuDegree(ax, bx),
      opp: oppB,
      oppDeg: oppB && diff != null && diff <= 1,
      oppDiff: diff,
      sanhe: sanhe(ab, bb),
      jing: sameXiuElement(ax, bx),
      guan: sameXiuElement(ax, bx),
      chuan: same && sameXiuDegree(ax, bx)
    };
  }

  // ---------- context ----------
  function buildContext(data) {
    var meta = data.meta || {};
    var houseList = [];
    var housesByName = {}, housesByBranch = {}, housesByIndex = {};
    var solidBranches = meta.solidHouses || [];
    var weakBranches = meta.weakHouses || [];
    (data.houses || []).forEach(function (h) {
      var st = '常';
      if (h.purity === '实' || inList(solidBranches, h.branch)) st = '实';
      else if (h.purity === '虚' || inList(weakBranches, h.branch)) st = '虚';
      var strength = inList(STRONG_HOUSES, h.name) ? '强' : (inList(WEAK_HOUSES, h.name) ? '弱' : '');
      var w = {
        raw: h, index: h.index, name: h.name, branch: h.branch, element: h.element,
        lon: h.lon, ruler: h.ruler || h.element || '', desc: h.desc || '',
        purity: h.purity || '', stage: h.stage || '', shensha: h.shensha || [],
        nowShensha: h.nowShensha || [],
        planets: h.planets || [], state: st, strength: strength
      };
      houseList.push(w);
      housesByName[w.name] = w;
      housesByBranch[w.branch] = w;
      housesByIndex[w.index] = w;
    });
    var planetsByName = {}, planetList = [];
    (data.planets || []).forEach(function (p) {
      var h = housesByIndex[p.houseIndex] || housesByBranch[p.branch] || null;
      var x = parseXiuSeg(p.xiu);
      var w = {
        raw: p, key: p.key, index: p.index, name: p.name, lon: p.lon,
        xiu: p.xiu || '', xiuName: x.name, xiuElem: x.element || '',
        xiuDeg: x.deg, xiuMin: x.min, xiuSec: x.sec,
        elem: p.element || x.element || '',
        branch: p.branch || (h && h.branch) || '',
        house: h, houseIndex: p.houseIndex, state: p.state || '',
        stateCode: p.stateCode, status: p.status || [], shensha: p.shensha || [],
        huayao: p.huayao || [], houseTags: p.houseTags || [], aux: !!p.aux,
        palace: p.palace || ''
      };
      planetsByName[w.name] = w;
      planetList.push(w);
    });

    var pillars = meta.pillars || [];
    var yearPillar = (pillars[0] && pillars[0].ganzhi) || '';
    var yearGan = yearPillar.charAt(0);
    var yearZhi = yearPillar.charAt(1);
    var pillarBranches = [];
    pillars.forEach(function (p) { var b = String(p.ganzhi || '').charAt(1); if (b) pillarBranches.push(b); });
    var dayNight = meta.dayNight || (meta.day ? '昼生' : '夜生');
    var monthBranch = String((pillars[1] && pillars[1].ganzhi) || '').charAt(1);
    var season = SEASON_BY_BRANCH[monthBranch] || '';
    var seasonElem = SEASON_ELEM[season] || '';
    var isEarthMonth = !!monthBranch && EARTH_MONTHS.indexOf(monthBranch) >= 0;

    var lifeBranch = meta.life && meta.life.branch;
    var lifeHouse = housesByBranch[lifeBranch] || housesByName['命宫'] || null;
    var lifeXiu = parseXiuSeg(meta.life && meta.life.xiu);
    var lifeLord = (meta.life && meta.life.element) || (lifeHouse && lifeHouse.element) || '';
    var lifeDegreeLord = lifeXiu.element || '';
    var selfBranch = meta.self && meta.self.branch;
    var selfHouse = housesByBranch[selfBranch] || housesByName[meta.self && meta.self.house] || null;
    var selfXiu = parseXiuSeg(meta.self && meta.self.xiu);
    var selfDegreeLord = selfXiu.element || '';

    var tenGods = {};
    var tianGuanStarName = '';
    if (yearGan && STEM_INFO[yearGan]) {
      STEM_ORDER.forEach(function (st) {
        var star = STEM_TO_STAR[st];
        var god = tenGodOf(yearGan, st);
        tenGods[star] = {
          stem: st, god: god, huayao: GOD_TO_HUA[god] || '',
          tianGuan: god === '正官'
        };
        if (god === '正官') tianGuanStarName = star;
      });
    }
    var wenXing = WEN_XING[yearGan] || '';
    var kuiXing = KUI_XING[yearGan] || '';
    var nowShenshaByBranch = {};
    (data.houses || []).forEach(function (h) {
      if (h.nowShensha && h.nowShensha.length) nowShenshaByBranch[h.branch] = h.nowShensha.slice();
    });
    var nowShenshaRaw = data.nowShensha || {};
    Object.keys(nowShenshaRaw).forEach(function (br) {
      if (nowShenshaRaw[br] && nowShenshaRaw[br].length) nowShenshaByBranch[br] = nowShenshaRaw[br].slice();
    });
    var nowPlanets = (data.nowPlanets || []).map(function (p) {
      var h = housesByIndex[p.houseIndex] || housesByBranch[p.branch] || null;
      var x = parseXiuSeg(p.xiu);
      return {
        raw: p, name: p.name, lon: p.lon, xiu: p.xiu || '',
        xiuName: x.name, xiuElem: x.element || '', xiuDeg: x.deg,
        branch: p.branch || (h && h.branch) || '', house: h, state: p.state || '',
        status: p.status || []
      };
    });

    var ctx = {
      data: data, meta: meta, input: data.input || {}, zodiacMode: meta.zodiacMode || '',
      branches: data.branches || [], xiuList: data.xiu || [],
      patterns: data.patterns || {}, auxPoints: data.auxPoints || [],
      nowPlanets: nowPlanets, hasNow: !!data.hasNow,
      nowShenshaByBranch: nowShenshaByBranch,
      houseList: houseList, housesByName: housesByName, housesByBranch: housesByBranch, housesByIndex: housesByIndex,
      planetList: planetList, planetsByName: planetsByName,
      solidBranches: solidBranches, weakBranches: weakBranches,
      pillars: pillars, pillarBranches: pillarBranches, yearPillar: yearPillar,
      yearGan: yearGan, yearZhi: yearZhi, dayNight: dayNight, isDay: !!(meta.day || dayNight === '昼生'),
      monthBranch: monthBranch, season: season, seasonElem: seasonElem, isEarthMonth: isEarthMonth,
      climate: computeClimate(meta, data.input || {}, monthBranch, season),
      lifeBranch: lifeBranch, lifeHouse: lifeHouse, lifeXiu: lifeXiu,
      lifeLon: meta.life && meta.life.lon,
      lifeLord: lifeLord, lifeDegreeLord: lifeDegreeLord,
      selfBranch: selfBranch, selfHouse: selfHouse, selfXiu: selfXiu, selfDegreeLord: selfDegreeLord,
      bodyLord: '月',
      tenGods: tenGods, tianGuanStarName: tianGuanStarName, wenXing: wenXing, kuiXing: kuiXing,
      lifeLordStar: planetsByName[lifeLord] || null,
      lifeDegreeStar: planetsByName[lifeDegreeLord] || null,
      selfDegreeStar: planetsByName[selfDegreeLord] || null,
      bodyLordStar: planetsByName['月'] || null,
      tianGuanStar: planetsByName[tianGuanStarName] || null
    };
    return ctx;
  }

  // 节气气候：以出生时刻所处二十四节气定寒暖，与月令四时旺相休囚死分层合看
  function parseDateMinute(s) {
    var m = /^(\d{4})-(\d{1,2})-(\d{1,2})(?:[ T](\d{1,2}):(\d{2}))?/.exec(String(s || '').trim());
    if (!m) return null;
    var y = +m[1], mo = +m[2], d = +m[3], hh = +(m[4] || 0), mi = +(m[5] || 0);
    return { y: y, m: mo, d: d, hh: hh, mi: mi, ms: Date.UTC(y, mo - 1, d, hh, mi) };
  }
  function activeSolarTerm(meta, input) {
    var terms = (meta && meta.solarTerms) || [];
    if (!terms.length) return null;
    var dt = parseDateMinute(meta && meta.trueSolar);
    if (!dt && input) dt = parseDateMinute(String(input.date || '') + ' ' + String(input.time || ''));
    if (!dt) return null;
    var list = [], yy = dt.y - 1, prevMonth = null;
    terms.forEach(function (t) {
      var mm = /^(\d{1,2})-(\d{1,2})(?:\s+(\d{1,2}):(\d{2}))?/.exec(String(t.time || '').trim());
      if (!mm) return;
      var mon = +mm[1], day = +mm[2], hh = +(mm[3] || 0), mi = +(mm[4] || 0);
      if (prevMonth != null && mon < prevMonth) yy++;
      prevMonth = mon;
      list.push({ name: t.name, time: t.time, ms: Date.UTC(yy, mon - 1, day, hh, mi) });
    });
    if (!list.length) return null;
    var active = null, next = null;
    for (var i = 0; i < list.length; i++) {
      if (list[i].ms <= dt.ms) active = list[i];
      else if (!next) next = list[i];
    }
    if (!active) active = list[0];
    return { active: active, next: next, birthMs: dt.ms };
  }
  function climateContrast(branch, season, termName, info) {
    var head = (branch ? branch + '月' : '') + (season ? '虽属' + season + '令' : '');
    if (head) head += '，';
    var tn = termName || '';
    if (branch === '寅') {
      return head + '节气' + (tn ? '值' + tn : '在立春、雨水') + '，气候仍寒（春仍冬令，其气犹寒）';
    }
    if (branch === '卯') {
      if (tn === '春分') return head + '节气值春分，气候已暖（春分之燠气始得以生物）';
      if (tn === '惊蛰') return head + '节气值惊蛰，气候向暖而犹带微寒';
      return head + '早春犹带微寒，气候向暖（较寅月渐暖）';
    }
    if (branch === '辰') {
      return head + '节气' + (tn ? '值' + tn : '在清明、谷雨') + '，气候温和';
    }
    if (branch === '巳') {
      return head + '节气' + (tn ? '值' + tn : '在立夏、小满') + '，气候犹燠（夏仍春令，其气犹燠）';
    }
    if (branch === '午') {
      if (tn === '芒种') return head + '节气值芒种，气候向热（暑气渐盛）';
      if (tn === '夏至') return head + '节气值夏至，气候炎热（夏至之热气始得以长物）';
      return head + '气候炎热';
    }
    if (branch === '未') {
      return head + '节气' + (tn ? '值' + tn : '在小暑、大暑') + '，气候炎热';
    }
    if (branch === '申') {
      return head + '节气' + (tn ? '值' + tn : '在立秋、处暑') + '，气候仍炎热（秋仍夏令，其气犹热' +
        (tn === '立秋' ? '；初秋火气未除' : '') + '）';
    }
    if (branch === '酉') {
      if (tn === '白露') return head + '节气值白露，气候向凉（白露变气，暑退向凉）';
      if (tn === '秋分') return head + '节气值秋分，气候已凉（秋分之凉气始得以成物）';
      return head + '气候转凉';
    }
    if (branch === '戌') {
      return head + '节气' + (tn ? '值' + tn : '在寒露、霜降') + '，气候已寒（戌月向寒之时' +
        (tn === '霜降' ? '；霜降后寒气渐重' : '') + '）';
    }
    if (branch === '亥') {
      return head + '节气' + (tn ? '值' + tn : '在立冬、小雪') + '，气候犹凉（冬仍秋令，其气犹凉）';
    }
    if (branch === '子') {
      if (tn === '大雪') return head + '节气值大雪，气候向寒（大雪变气，寒气渐盛）';
      if (tn === '冬至') return head + '节气值冬至，气候寒冷（冬至之寒气始得以收物）';
      return head + '气候寒冷';
    }
    if (branch === '丑') {
      return head + '节气' + (tn ? '值' + tn : '在小寒、大寒') + '，气候严寒（天气严凝）';
    }
    return head + (tn ? '节气值' + tn + '，' : '') + '气候' + ((info && info.label) || '');
  }
  function computeClimate(meta, input, monthBranch, season) {
    var res = activeSolarTerm(meta, input);
    var termName = res && res.active ? res.active.name : '';
    var br = monthBranch || (termName && TERM_MONTH[termName]) || '';
    var se = season || SEASON_BY_BRANCH[br] || '';
    var info = (termName && TERM_CLIMATE[termName]) || MONTH_CLIMATE[br];
    if (!info) return null;
    var contrast = climateContrast(br, se, termName, info);
    var termTime = res && res.active ? res.active.time : '';
    var nextName = res && res.next ? res.next.name : '';
    var nextTime = res && res.next ? res.next.time : '';
    var baseCat = SEASON_CLIMATE_CAT[se];
    var mismatch = !!(baseCat && baseCat !== info.cat);
    var layerNote = mismatch
      ? '本盘' + br + '月属' + se + '令而节气气候偏' + info.cat + '，论星情喜忌须与月令旺相休囚死分层合看，不可只按' + se + '季四字概断。'
      : '气候与月令常候相应，仍须与星体旺衰、昼夜向明背曜合看。';
    var head = termName
      ? '节气值' + termName + (termTime ? '（' + termTime + '）' : '')
      : '节气表未载，按月支气候';
    var text = head + (nextName ? '，下一节气' + nextName + (nextTime ? '（' + nextTime + '）' : '') : '') +
      '；' + contrast + '。寒暖以节气为凭（' + info.note + '）；' + layerNote;
    return {
      term: termName, termTime: termTime, next: nextName, nextTime: nextTime,
      monthBranch: br, season: se, label: info.label, cat: info.cat, note: info.note,
      contrast: contrast, layerNote: layerNote, mismatch: mismatch, text: text
    };
  }

  // 星情：月令四时 → 旺相休囚死；节气 → 寒暖；昼夜 → 向明/背曜；十一曜各依本五行落盘
  function starMood(ctx) {
    if (!ctx) return null;
    var monthElem = ctx.isEarthMonth ? '土' : ctx.seasonElem;
    var states = {};
    if (monthElem) {
      states[monthElem] = '旺';
      if (GEN[monthElem]) states[GEN[monthElem]] = '相';
      Object.keys(GEN).forEach(function (e) {
        if (GEN[e] === monthElem) states[e] = '休';
        if (KE[e] === monthElem) states[e] = '囚';
      });
      if (KE[monthElem]) states[KE[monthElem]] = '死';
    }
    var xiangNames = ctx.isDay ? XIANG_DAY : XIANG_NIGHT;
    var beiNames = ctx.isDay ? XIANG_NIGHT : XIANG_DAY;
    var stars = [];
    STAR_ORDER.forEach(function (name) {
      var p = getStar(ctx, name);
      if (!p) return;
      var elem = STAR_MOOD_ELEM[name] || '';
      stars.push({
        name: name, elem: elem, state: states[elem] || '',
        xiang: xiangNames.indexOf(name) >= 0, bei: beiNames.indexOf(name) >= 0,
        branch: p.house ? p.house.branch : p.branch, house: p.house ? p.house.name : '',
        xiu: p.xiu || '', pstate: p.state || ''
      });
    });
    return {
      monthBranch: ctx.monthBranch || '', season: ctx.season || '',
      seasonElem: ctx.seasonElem || '', monthElem: monthElem,
      isEarthMonth: !!ctx.isEarthMonth, states: states, stars: stars,
      xiang: xiangNames, bei: beiNames,
      climate: ctx.climate || computeClimate(ctx.meta || {}, ctx.input || {}, ctx.monthBranch, ctx.season)
    };
  }

  // 强弱分层：宫位强弱、星体得时/入垣/升殿、虚实、同宫生克、吉凶神煞
  function shenshaMatches(h, names) {
    var out = [];
    if (!h) return out;
    var list = (h.shensha || []).slice();
    if (h.stage) list.push(h.stage);
    for (var i = 0; i < names.length; i++) {
      if (list.indexOf(names[i]) >= 0 && out.indexOf(names[i]) < 0) out.push(names[i]);
    }
    return out;
  }
  function starStrengthProfile(ctx, name) {
    var p = getStar(ctx, name);
    if (!p || !p.house) return null;
    var h = p.house;
    var x = parseXiuSeg(p.xiu);
    var seven = !!STAR_HOME_BRANCH[name];
    var home = !!(seven && STAR_HOME_BRANCH[name].indexOf(h.branch) >= 0);
    var dian = !!(seven && x.element && STAR_XIU_ELEM[name] === x.element);
    var mood = '';
    var sm = starMood(ctx);
    if (sm) {
      for (var i = 0; i < sm.stars.length; i++) {
        if (sm.stars[i].name === name) { mood = sm.stars[i].state || ''; break; }
      }
    }
    var myElem = STAR_MOOD_ELEM[name] || starElement(name);
    var degElem = xiuEffectiveElem(x.element);
    var degSame = !!(myElem && degElem && myElem === degElem);
    var degGen = !!(myElem && degElem && GEN[degElem] === myElem);
    var degDrain = !!(myElem && degElem && GEN[myElem] === degElem);
    var degControl = !!(myElem && degElem && KE[degElem] === myElem);
    var helpers = [], attackers = [];
    (ctx.planetList || []).forEach(function (o) {
      if (!o || o.name === name || !o.house || o.house.branch !== h.branch) return;
      var oe = STAR_MOOD_ELEM[o.name] || starElement(o.name);
      if (!oe || !myElem) return;
      if (GEN[oe] === myElem && helpers.indexOf(o.name) < 0) helpers.push(o.name);
      if (KE[oe] === myElem && attackers.indexOf(o.name) < 0) attackers.push(o.name);
    });
    var emptyShensha = (h.shensha || []).indexOf('空亡') >= 0;
    var empty = h.state === '虚' || emptyShensha;
    var ji = shenshaMatches(h, NU_JI_NAMES);
    var xiong = shenshaMatches(h, NU_XIONG_NAMES);
    var strongSignals = [], weakSignals = [];
    if (home) strongSignals.push('入垣（' + h.branch + '为本垣）');
    if (dian) strongSignals.push('升殿（躔' + fmtXiu(x) + '本度）');
    else if (degSame) {
      var qiNote = (name === '日' || x.element === '日') ? '，日火同气' : ((name === '月' || x.element === '月') ? '，月水同气' : '');
      strongSignals.push('宿度同气（躔' + fmtXiu(x) + qiNote + '）');
    }
    if (degGen) strongSignals.push('得度（度生星，躔' + fmtXiu(x) + '）');
    if (degDrain) weakSignals.push('泄气（星生度，躔' + fmtXiu(x) + '）');
    if (degControl) weakSignals.push('受制（度克星，躔' + fmtXiu(x) + '）');
    if (mood === '旺') strongSignals.push('得时（旺）');
    else if (mood === '相') strongSignals.push('得时（相）');
    else if (mood === '休') weakSignals.push('失时（休）');
    else if (mood === '囚') weakSignals.push('失时（囚）');
    else if (mood === '死') weakSignals.push('失时（死）');
    if (h.strength === '强') strongSignals.push('居强宫');
    if (h.strength === '弱') weakSignals.push('居弱宫');
    if (h.state === '实') strongSignals.push('坐实');
    if (h.state === '虚') weakSignals.push('落虚宫');
    if (emptyShensha) weakSignals.push('见空亡');
    if (ji.length) strongSignals.push(shenshaStrengthLabel('吉神', ji));
    if (xiong.length) weakSignals.push(shenshaStrengthLabel('凶煞', xiong));
    if (helpers.length) strongSignals.push('同宫得生（' + helpers.join('、') + '）');
    if (attackers.length) {
      if (helpers.length) weakSignals.push('同宫受克有救（' + attackers.join('、') + '克，' + helpers.join('、') + '生）');
      else weakSignals.push('同宫受克无援（' + attackers.join('、') + '克）');
    }
    var score = 0;
    if (home) score += 2;
    if (dian) score += 1;
    else if (degSame) score += 1;
    if (degGen) score += 1;
    if (degDrain) score -= 1;
    if (degControl) score -= 2;
    if (mood === '旺') score += 2;
    else if (mood === '相') score += 1;
    else if (mood === '休') score -= 1;
    else if (mood === '囚') score -= 2;
    else if (mood === '死') score -= 3;
    if (h.strength === '强') score += 1;
    else if (h.strength === '弱') score -= 1;
    if (h.state === '实') score += 1;
    else if (empty) score -= 1;
    if (ji.length) score += 1;
    if (xiong.length) score -= 1;
    if (helpers.length) score += 1;
    if (attackers.length) score -= (helpers.length ? 1 : 2);
    var tendency = score >= 2 ? '偏强' : (score <= -2 ? '偏弱' : '强弱相兼');
    return {
      name: name, star: p, house: h, branch: h.branch, houseName: h.name,
      xiu: p.xiu || '', xiuName: x.name, xiuElem: x.element || '', degElem: degElem,
      houseStrength: h.strength || '', houseState: h.state || '',
      empty: empty, emptyShensha: emptyShensha, home: home, dian: dian, seven: seven,
      degSame: degSame, degGen: degGen, degDrain: degDrain, degControl: degControl,
      mood: mood, ji: ji, xiong: xiong, helpers: helpers, attackers: attackers,
      strongSignals: strongSignals, weakSignals: weakSignals,
      score: score, tendency: tendency
    };
  }
  function shenshaStrengthLabel(prefix, names) {
    var stages = [], others = [];
    (names || []).forEach(function (n) {
      if (STAGE_NAMES.indexOf(n) >= 0) stages.push(n);
      else others.push(n);
    });
    var out = [];
    if (others.length) out.push(prefix + '（' + others.join('、') + '）');
    if (stages.length) out.push((prefix === '吉神' ? '生旺（' : '衰绝（') + stages.join('、') + '）');
    return out.join('、');
  }
  function strengthProfileText(pr, compact) {
    if (!pr) return '—';
    var tags = [];
    if (pr.home) tags.push('入垣');
    if (pr.dian) tags.push('升殿');
    else if (pr.degSame) tags.push('同气');
    if (pr.degGen) tags.push('得度');
    if (pr.degDrain) tags.push('泄气');
    if (pr.degControl) tags.push('受制');
    if (pr.mood) tags.push(pr.mood);
    if (pr.houseStrength) tags.push(pr.houseStrength + '宫');
    if (pr.houseState === '实') tags.push('实');
    if (pr.houseState === '虚') tags.push('虚');
    if (pr.emptyShensha) tags.push('空亡');
    if (pr.attackers.length) tags.push(pr.helpers.length ? '受克有救' : '受克无援');
    else if (pr.helpers.length) tags.push('得生');
    if (pr.ji.length) {
      var jiSt = pr.ji.some(function (n) { return STAGE_NAMES.indexOf(n) >= 0; });
      var jiSh = pr.ji.some(function (n) { return STAGE_NAMES.indexOf(n) < 0; });
      tags.push(jiSh && jiSt ? '吉神/生旺' : (jiSt ? '生旺' : '吉神'));
    }
    if (pr.xiong.length) {
      var xiSt = pr.xiong.some(function (n) { return STAGE_NAMES.indexOf(n) >= 0; });
      var xiSh = pr.xiong.some(function (n) { return STAGE_NAMES.indexOf(n) < 0; });
      tags.push(xiSh && xiSt ? '凶煞/衰绝' : (xiSt ? '衰绝' : '凶煞'));
    }
    var head = pr.name + '落' + pr.branch + '·' + pr.houseName + '（' + (tags.join('，') || '无特殊标记') + '）';
    if (compact) return head + '→' + pr.tendency;
    var sig = [];
    if (pr.strongSignals.length) sig.push('强象：' + pr.strongSignals.join('、'));
    if (pr.weakSignals.length) sig.push('弱象：' + pr.weakSignals.join('、'));
    return head + '；' + (sig.join('；') || '未见显著强弱标记') + '；综合倾向：' + pr.tendency + '（仅按盘面信号相权，须合全盘）';
  }
  function strengthSummaryText(ctx) {
    var parts = [];
    STAR_ORDER.forEach(function (n) {
      var pr = starStrengthProfile(ctx, n);
      if (pr) parts.push(strengthProfileText(pr, true));
    });
    return parts.join('；');
  }

  function tianGuanBafa(ctx) {
    var tg = ctx.tianGuanStar;
    if (!tg) return null;
    var b = tg.house ? tg.house.branch : '';
    var tgXiu = parseXiuSeg(tg.xiu);
    var lifeXiu = ctx.lifeXiu || parseXiuSeg(ctx.lifeXiu);
    var degStar = ctx.lifeDegreeStar;
    var degStarXiu = degStar ? parseXiuSeg(degStar.xiu) : null;
    var chong = !!b && opp(ctx.lifeBranch) === b;
    var diff180 = lonDiff180(tg.lon, ctx.lifeLon);
    var sameXiuDeg = !!(b && b === ctx.lifeBranch && sameXiuDegree(tgXiu, lifeXiu));
    return {
      star: tg.name,
      branch: b,
      house: tg.house,
      xiu: tgXiu,
      lifeXiu: lifeXiu,
      degStarXiu: degStarXiu,
      shou: !!b && b === ctx.lifeBranch,
      chong: chong,
      chongDeg: !!(chong && diff180 != null && diff180 <= 1),
      chongDiff: diff180,
      diao: sanhe(ctx.lifeBranch, b),
      tian: !!b && inList(ctx.pillarBranches, b),
      jing: sameXiuElement(tgXiu, lifeXiu),
      guan: !!(degStar && (degStar.name === tg.name || sameXiuElement(tgXiu, degStarXiu))),
      tongXiu: sameXiu(tgXiu, lifeXiu),
      chuan: sameXiuDeg,
      luo: null,
      mingzhuHuaGuan: !!(degStar && tg.name === degStar.name),
      strong: !!(tg.house && tg.house.strength === '强'),
      solid: !!(tg.house && tg.house.state === '实')
    };
  }

  function starWuXing(name) {
    return STAR_MOOD_ELEM[name] || starElement(name);
  }
  function elemRelation(selfElem, otherElem) {
    if (!selfElem || !otherElem) return '';
    if (selfElem === otherElem) return '比和';
    if (KE[otherElem] === selfElem) return '克我（官杀）';
    if (KE[selfElem] === otherElem) return '我克（财）';
    if (GEN[otherElem] === selfElem) return '生我（印）';
    if (GEN[selfElem] === otherElem) return '我生（食伤）';
    return '';
  }
  function lonGapDeg(a, b) {
    if (a == null || b == null) return null;
    var d = Math.abs(a - b) % 360;
    return d > 180 ? 360 - d : d;
  }
  function spherePos(centerBranch, branch) {
    if (!centerBranch || !branch) return '';
    if (branch === centerBranch) return '本宫';
    if (opp(centerBranch) === branch) return '对宫';
    if (sanhe(centerBranch, branch)) return '三合';
    return '';
  }
  function buildLimitCtx(ctx, data) {
    var meta = data.meta || {};
    var nowDate = meta.nowDate || (data.input && data.input.now) || '';
    var dxList = meta.daXian || [];
    var cur = null;
    for (var i = 0; i < dxList.length; i++) {
      var d = dxList[i];
      if (nowDate && d.startDate && d.endDate && nowDate >= d.startDate && nowDate < d.endDate) { cur = d; break; }
    }
    if (!cur && meta.nowAge != null) {
      for (var j = 0; j < dxList.length; j++) {
        var d2 = dxList[j];
        if (meta.nowAge >= d2.startAge && meta.nowAge <= d2.endAge) { cur = d2; break; }
      }
    }
    if (!cur && dxList.length) cur = dxList[0];
    var house = cur ? ctx.housesByBranch[cur.branch] : null;
    var limitNow = meta.limitNow || {};
    var limitXiuElem = limitNow.xiu ? (XIU_ELEM[limitNow.xiu] || '') : '';
    var taiSui = meta.taiSui || '';
    var taiBranch = taiSui ? taiSui.charAt(taiSui.length - 1) : '';
    var taiRel = '';
    if (cur && taiBranch) {
      if (taiBranch === cur.branch) taiRel = '填';
      else if (opp(cur.branch) === taiBranch) taiRel = '冲';
      else if (sanhe(cur.branch, taiBranch)) taiRel = '钓';
    }
    var taiLifeRel = '';
    if (ctx.lifeBranch && taiBranch) {
      if (taiBranch === ctx.lifeBranch) taiLifeRel = '填';
      else if (opp(ctx.lifeBranch) === taiBranch) taiLifeRel = '冲';
      else if (sanhe(ctx.lifeBranch, taiBranch)) taiLifeRel = '钓';
    }
    var xx = meta.xiaoXian || {};
    var yx = meta.yueXian || {};
    var xxBranch = xx.branch || '';
    var xxHouse = ctx.housesByBranch[xxBranch] || null;
    var yxHouse = ctx.housesByBranch[yx.branch] || null;
    var nowRaw = (data.nowPlanets && data.nowPlanets.length) ? data.nowPlanets : (ctx.nowPlanets || []);
    var hasNow = !!(data.hasNow || nowRaw.length || nowDate);
    var nowStarsInLimit = [];
    nowRaw.forEach(function (p) {
      var pb = p.branch || (p.house && p.house.branch) || '';
      if (cur && (pb === cur.branch || p.houseIndex === (house && house.index))) {
        nowStarsInLimit.push(p.name);
      }
    });
    var changeFirstYear = false;
    if (cur && nowDate && cur.startDate && String(cur.startDate).slice(0, 4) === String(nowDate).slice(0, 4)) {
      changeFirstYear = true;
    }

    // ---- 小限法五层流星（今人文章《看小限法在七政四余中的深入应用》） ----
    var lifeElem = starWuXing(ctx.lifeDegreeLord || ctx.lifeLord || '');
    // ---- 本年顶星（限行顶度；细目 05-5） ----
    // 本年限度自岁首逆行至岁末，经过本命星曜所躔之度即「本年顶星」；对宫对度属冲、三方属钓，不算顶星。
    var dingxing = { hasRange: false, stars: [], start: '', end: '', now: '', span: 0, progressed: null };
    var ls = meta.limitStart || {}, le = meta.limitEnd || {};
    if (typeof ls.lon === 'number' && typeof le.lon === 'number') {
      var dxSpan = ((ls.lon - le.lon) % 360 + 360) % 360;
      if (dxSpan >= 0 && dxSpan < 30) {
        dingxing.hasRange = true;
        dingxing.start = ls.text || '';
        dingxing.end = le.text || '';
        dingxing.now = limitNow.text || '';
        dingxing.span = dxSpan;
        var dxProgressed = (typeof limitNow.lon === 'number') ? ((ls.lon - limitNow.lon) % 360 + 360) % 360 : null;
        dingxing.progressed = dxProgressed;
        var dxStars = [];
        (ctx.planetList || []).forEach(function (p) {
          if (p.aux || typeof p.lon !== 'number') return;
          var d = ((ls.lon - p.lon) % 360 + 360) % 360;
          if (d > dxSpan + 0.001) return;
          var pe = starWuXing(p.name);
          var passed = null, remain = null;
          if (dxProgressed != null) {
            if (dxProgressed + 0.001 >= d) passed = true;
            else { passed = false; remain = d - dxProgressed; }
          }
          dxStars.push({
            name: p.name, lon: p.lon, xiu: p.xiu || '',
            branch: p.branch || (p.house && p.house.branch) || '',
            houseName: (p.house && p.house.name) || (ctx.housesByBranch && ctx.housesByBranch[p.branch] && ctx.housesByBranch[p.branch].name) || '',
            elem: pe, relLife: elemRelation(lifeElem, pe),
            gap: (typeof limitNow.lon === 'number') ? lonGapDeg(limitNow.lon, p.lon) : null,
            passed: passed, remain: remain, d: d
          });
        });
        dxStars.sort(function (a, b) { return a.d - b.d; });
        dingxing.stars = dxStars;
      }
    }
    var xxLord = xxHouse ? (xxHouse.element || xxHouse.ruler || '') : '';
    var xxLordElem = starWuXing(xxLord);
    var xxLordNatal = xxLord ? (ctx.planetsByName[xxLord] || null) : null;
    var xxNatalOrbit = [];
    if (xxBranch) {
      (ctx.planetList || []).forEach(function (p) {
        var pos = spherePos(xxBranch, p.branch);
        if (!pos) return;
        var pe = starWuXing(p.name);
        xxNatalOrbit.push({
          name: p.name, branch: p.branch, houseName: p.house ? p.house.name : '',
          pos: pos, elem: pe, xiu: p.xiu || '', state: p.state || '',
          relLife: elemRelation(lifeElem, pe)
        });
      });
    }
    var xxLordNatalStars = [];
    if (xxLordNatal && xxLordNatal.branch) {
      (ctx.planetList || []).forEach(function (p) {
        if (p.name === xxLord) return;
        var pos = spherePos(xxLordNatal.branch, p.branch);
        if (!pos) return;
        var pe = starWuXing(p.name);
        xxLordNatalStars.push({
          name: p.name, branch: p.branch, houseName: p.house ? p.house.name : '',
          pos: pos, elem: pe, xiu: p.xiu || '',
          relLord: elemRelation(xxLordElem, pe)
        });
      });
    }
    var xxLordNatalHarm = xxLordNatalStars.filter(function (x) { return x.relLord.indexOf('克我') === 0; });
    var xxLordNatalSupport = xxLordNatalStars.filter(function (x) { return x.relLord.indexOf('生我') === 0; });

    var nowList = [];
    nowRaw.forEach(function (p) {
      var pb = p.branch || (p.house && p.house.branch) || '';
      var hn = (p.house && p.house.name) || (ctx.housesByBranch[pb] && ctx.housesByBranch[pb].name) || '';
      nowList.push({
        name: p.name, branch: pb, houseName: hn, lon: p.lon, xiu: p.xiu || '',
        elem: starWuXing(p.name), state: p.state || ''
      });
    });
    function nowHarmsOnNatal(nowStar, natalList, targetBranch, targetElement, label) {
      var out = [];
      var pe = nowStar.elem;
      if (targetElement && KE[pe] === targetElement) out.push('克' + label);
      natalList.forEach(function (n) {
        if (n.name === nowStar.name) return;
        if (KE[pe] === n.elem) out.push('克原局' + n.name + '（' + n.elem + '）');
      });
      return out;
    }
    function exactNote(nowStar, natalStar) {
      if (!natalStar) return '';
      if (nowStar.lon == null || natalStar.lon == null) return '';
      var g = lonGapDeg(nowStar.lon, natalStar.lon);
      if (g != null && g <= 1) return '精准会合';
      var od = lonDiff180(nowStar.lon, natalStar.lon);
      if (od != null && od <= 1) return '精准对冲';
      if (g != null && g <= 5) return '近距离（约' + g.toFixed(1) + '°）';
      return '';
    }
    var nowInXx = [];
    if (xxBranch) {
      nowList.forEach(function (n) {
        var pos = spherePos(xxBranch, n.branch);
        if (!pos) return;
        var harms = [];
        if (lifeElem && KE[n.elem] === lifeElem) harms.push('克命度主' + lifeElem + '（官杀）');
        xxNatalOrbit.forEach(function (nn) {
          if (nn.name === n.name) return;
          if (KE[n.elem] === nn.elem) harms.push('克原局' + nn.name + '（' + nn.elem + '）');
        });
        nowInXx.push({
          name: n.name, branch: n.branch, houseName: n.houseName, pos: pos,
          elem: n.elem, xiu: n.xiu, relLife: elemRelation(lifeElem, n.elem),
          harms: harms
        });
      });
    }
    var nowAroundXxLord = [];
    if (xxLordNatal && xxLordNatal.branch) {
      nowList.forEach(function (n) {
        var pos = spherePos(xxLordNatal.branch, n.branch);
        if (!pos) return;
        var harms = [];
        if (xxLordElem && KE[n.elem] === xxLordElem) harms.push('克本命小限主' + xxLord + '（' + xxLordElem + '）');
        xxLordNatalSupport.forEach(function (sp) {
          if (KE[n.elem] === sp.elem) harms.push('克原局印星' + sp.name + '（' + sp.elem + '）');
        });
        nowAroundXxLord.push({
          name: n.name, branch: n.branch, houseName: n.houseName, pos: pos,
          elem: n.elem, xiu: n.xiu, relLord: elemRelation(xxLordElem, n.elem),
          harms: harms, exact: exactNote(n, xxLordNatal)
        });
      });
    }
    var xxSupportBroken = [];
    if (xxLordNatal && xxLordNatal.branch) {
      nowList.forEach(function (n) {
        xxLordNatalSupport.forEach(function (sp) {
          if (KE[n.elem] === sp.elem) {
            var pos = spherePos(xxLordNatal.branch, n.branch);
            if (pos) xxSupportBroken.push(n.name + '（' + n.elem + '，' + pos + '）克原局印星' + sp.name + '（' + sp.elem + '）');
          }
        });
      });
    }
    var xxLordHarmNatalText = xxLordNatalHarm.map(function (x) {
      return x.name + '（' + x.elem + '，' + x.branch + '·' + x.houseName + '·' + x.pos + '）';
    });
    var xxLordHarmNowText = [];
    nowAroundXxLord.forEach(function (n) {
      n.harms.forEach(function (h) { xxLordHarmNowText.push(n.name + '（' + n.pos + '）' + h); });
    });

    var nowXxLord = null;
    var nowXxLordOrbit = [];
    var nowXxLordNatalOrbit = [];
    if (xxLord) {
      for (var k = 0; k < nowList.length; k++) {
        if (nowList[k].name === xxLord) { nowXxLord = nowList[k]; break; }
      }
      if (nowXxLord && nowXxLord.branch) {
        nowList.forEach(function (n) {
          if (n.name === xxLord) return;
          var pos = spherePos(nowXxLord.branch, n.branch);
          if (!pos) return;
          var harms = [];
          if (xxLordElem && KE[n.elem] === xxLordElem) harms.push('克流年小限主' + xxLord + '（' + xxLordElem + '）');
          nowXxLordOrbit.push({
            name: n.name, branch: n.branch, houseName: n.houseName, pos: pos,
            elem: n.elem, xiu: n.xiu, relLord: elemRelation(xxLordElem, n.elem),
            harms: harms, exact: exactNote(n, nowXxLord)
          });
        });
        (ctx.planetList || []).forEach(function (p) {
          if (p.name === xxLord) return;
          var pos = spherePos(nowXxLord.branch, p.branch);
          if (!pos) return;
          var pe = starWuXing(p.name);
          var harms = [];
          if (xxLordElem && KE[pe] === xxLordElem) harms.push('克流年小限主' + xxLord + '（' + xxLordElem + '）');
          nowXxLordNatalOrbit.push({
            name: p.name, branch: p.branch, houseName: p.house ? p.house.name : '',
            pos: pos, elem: pe, xiu: p.xiu || '', relLord: elemRelation(xxLordElem, pe),
            harms: harms, exact: exactNote(nowXxLord, p)
          });
        });
      }
    }
    var xxNowHarm = nowInXx.some(function (n) { return n.harms.length > 0; });
    var xxLordHarmFlag = !!(xxLordNatalHarm.length || xxLordHarmNowText.length || xxSupportBroken.length);
    var nowXxLordHarmFlag = false;
    nowXxLordOrbit.forEach(function (n) { if (n.harms.length) nowXxLordHarmFlag = true; });
    nowXxLordNatalOrbit.forEach(function (n) { if (n.harms.length) nowXxLordHarmFlag = true; });

    // ---- 郑氏星案限运流年取法（细目 05-1/05-4/05-5/05-7；专题笔记 note-05-05） ----
    // 原断以「限路」为体、今岁流年/流星/流煞为用；原案不说「太岁」，以流年干支取天禄/禄元/禄马。
    var nowPillars = (meta.nowPillars || []).slice();
    var nowPillar = nowPillars[0] || '';
    var nowMonthPillar = nowPillars[1] || '';
    var nowGan = nowPillar ? nowPillar.charAt(0) : '';
    var nowMonthBranch = nowMonthPillar ? nowMonthPillar.charAt(1) : '';
    var nowSeason = SEASON_BY_BRANCH[nowMonthBranch] || '';
    var luBranch = LU_BY_GAN[nowGan] || '';
    function relFillChongDiao(center, branch) {
      if (!center || !branch) return '';
      if (center === branch) return '填';
      if (opp(center) === branch) return '冲';
      if (sanhe(center, branch)) return '钓';
      return '';
    }
    var luRelLimit = relFillChongDiao(cur && cur.branch, luBranch);
    var luRelLife = relFillChongDiao(ctx.lifeBranch, luBranch);
    var luInLimit = luRelLimit === '填';
    var luInLife = luRelLife === '填';
    var NS_BRANCH_ORDER = ['子', '丑', '寅', '卯', '辰', '巳', '午', '未', '申', '酉', '戌', '亥'];
    var nowShenshaByBranch = {};
    var nsSrc = data.nowShensha || ctx.nowShenshaByBranch || {};
    NS_BRANCH_ORDER.forEach(function (br) {
      var arr = (nsSrc[br] && nsSrc[br].length) ? nsSrc[br].slice() : [];
      if (!arr.length) {
        var hx = ctx.housesByBranch && ctx.housesByBranch[br];
        if (hx && hx.nowShensha && hx.nowShensha.length) arr = hx.nowShensha.slice();
      }
      nowShenshaByBranch[br] = arr;
    });
    var nowShenshaList = [];
    NS_BRANCH_ORDER.forEach(function (br) {
      var nh = ctx.housesByBranch ? ctx.housesByBranch[br] : null;
      (nowShenshaByBranch[br] || []).forEach(function (name) {
        nowShenshaList.push({
          name: name, branch: br,
          houseName: nh ? nh.name : '',
          relLimit: relFillChongDiao(cur && cur.branch, br),
          relLife: relFillChongDiao(ctx.lifeBranch, br),
          natalSame: !!(nh && (nh.shensha || []).indexOf(name) >= 0)
        });
      });
    });
    var nowStarObjs = [];
    nowRaw.forEach(function (p) {
      var pb = p.branch || (p.house && p.house.branch) || '';
      var hn = (p.house && p.house.name) || (ctx.housesByBranch[pb] && ctx.housesByBranch[pb].name) || '';
      var pe = starWuXing(p.name);
      nowStarObjs.push({
        name: p.name, lon: p.lon, xiu: p.xiu || '',
        branch: pb, houseName: hn, elem: pe,
        state: p.state || '', status: p.status || [],
        shensha: p.shensha || [], huayao: p.huayao || [],
        posLimit: cur ? spherePos(cur.branch, pb) : '',
        posLife: spherePos(ctx.lifeBranch, pb),
        relLife: elemRelation(lifeElem, pe),
        retro: /逆|退/.test(String(p.state || ''))
      });
    });

    return {
      nowDate: nowDate, nowAge: meta.nowAge, taiSui: taiSui, taiBranch: taiBranch,
      lifeBranch: ctx.lifeBranch || '',
      cur: cur, house: house,
      limitLord: house ? house.element : '',
      limitStars: house ? (house.planets || []) : [],
      limitNow: limitNow, limitXiuElem: limitXiuElem,
      taiRel: taiRel, taiLifeRel: taiLifeRel,
      xx: xx, xxHouse: xxHouse, yx: yx, yxHouse: yxHouse,
      nowStarsInLimit: nowStarsInLimit, changeFirstYear: changeFirstYear,
      hasNow: hasNow,
      dingxing: dingxing,
      lifeElem: lifeElem, lifeDegreeLord: ctx.lifeDegreeLord || '',
      xxBranch: xxBranch, xxNatalOrbit: xxNatalOrbit,
      xxLord: xxLord, xxLordElem: xxLordElem,
      xxLordNatal: xxLordNatal ? {
        name: xxLordNatal.name, branch: xxLordNatal.branch,
        houseName: xxLordNatal.house ? xxLordNatal.house.name : '',
        xiu: xxLordNatal.xiu || '', state: xxLordNatal.state || '',
        lon: xxLordNatal.lon
      } : null,
      xxLordNatalStars: xxLordNatalStars,
      xxLordNatalHarm: xxLordNatalHarm,
      xxLordNatalSupport: xxLordNatalSupport,
      xxLordHarmNatalText: xxLordHarmNatalText,
      xxLordHarmNowText: xxLordHarmNowText,
      xxSupportBroken: xxSupportBroken,
      xxLordHarmFlag: xxLordHarmFlag,
      xxLordSameAsLifeLord: !!(xxLord && ctx.lifeDegreeLord && xxLord === ctx.lifeDegreeLord),
      nowInXx: nowInXx, xxNowHarm: xxNowHarm,
      nowAroundXxLord: nowAroundXxLord,
      nowXxLord: nowXxLord,
      nowXxLordOrbit: nowXxLordOrbit,
      nowXxLordNatalOrbit: nowXxLordNatalOrbit,
      nowXxLordHarmFlag: nowXxLordHarmFlag,
      nowPillars: nowPillars, nowPillar: nowPillar, nowMonthPillar: nowMonthPillar,
      nowGan: nowGan, nowMonthBranch: nowMonthBranch, nowSeason: nowSeason,
      luBranch: luBranch, luRelLimit: luRelLimit, luRelLife: luRelLife,
      luInLimit: luInLimit, luInLife: luInLife,
      nowShenshaByBranch: nowShenshaByBranch,
      nowShenshaList: nowShenshaList,
      nowStarObjs: nowStarObjs
    };
  }

  // ---------- 尽三（今人课程讲义第 13～14 课；专取赤道恒星盘） ----------
  function jinsanElemGenerates(e) {
    if (!e) return '';
    var keys = Object.keys(GEN);
    for (var i = 0; i < keys.length; i++) if (GEN[keys[i]] === e) return keys[i];
    return '';
  }
  function jinsanRankHouseStars(ctx, branch) {
    var out = [];
    (ctx.planetList || []).forEach(function (p) {
      if (!p || p.aux) return;
      if (p.branch === branch) out.push(p);
    });
    // 入宫先后：同一宫内黄经大者先入（课程例：亥宫计先木后、戌宫火先气后）
    out.sort(function (a, b) { return (b.lon || 0) - (a.lon || 0); });
    return out;
  }
  function jinsanPairStatus(ctx) {
    var pairs = [];
    JINSAN_YUNU.forEach(function (pair) {
      var a = getStar(ctx, pair[0]), b = getStar(ctx, pair[1]);
      if (!a || !b) return;
      var ab = a.branch || '', bb = b.branch || '';
      var rel = '';
      if (ab && bb) {
        if (ab === bb) rel = '同宫';
        else if (opp(ab) === bb) rel = '对宫';
        else if (sanhe(ab, bb)) rel = '三方';
      }
      var gFan = !!rel;
      var gThird = [];
      if (gFan) {
        (ctx.planetList || []).forEach(function (p) {
          if (!p || p.aux || p.name === a.name || p.name === b.name) return;
          if (p.branch === ab || p.branch === bb) gThird.push(p.name + '@' + p.branch);
        });
      }
      var aElem = a.xiuElem || '', bElem = b.xiuElem || '';
      var duFan = !!(aElem && bElem && aElem === bElem);
      var duThird = [];
      if (duFan) {
        var grp = XIU_GROUPS[aElem] || [];
        (ctx.planetList || []).forEach(function (p) {
          if (!p || p.aux || p.name === a.name || p.name === b.name) return;
          if (grp.indexOf(p.xiuName) >= 0) duThird.push(p.name + '（' + (p.xiu || '—') + '）');
        });
      }
      pairs.push({
        label: pair[0] + pair[1], pair: pair,
        a: { name: a.name, branch: ab, xiu: a.xiu || '' },
        b: { name: b.name, branch: bb, xiu: b.xiu || '' },
        gong: { fan: gFan, fanSi: gFan && gThird.length === 0, rel: rel, thirds: gThird },
        du: { fan: duFan, fanSi: duFan && duThird.length === 0, thirds: duThird }
      });
    });
    return pairs;
  }
  function jinsanDegreeRows(ctx, xiuObj, excludeName, pairMap) {
    if (!xiuObj || !xiuObj.element) return { xiuObj: xiuObj, elem: '', group: [], rows: [] };
    var elem = xiuObj.element;
    var group = XIU_GROUPS[elem] || [];
    var stars = [];
    (ctx.planetList || []).forEach(function (p) {
      if (!p || p.aux) return;
      if (group.indexOf(p.xiuName) < 0) return;
      if (excludeName && p.name === excludeName) return;
      stars.push(p);
    });
    stars.sort(function (a, b) {
      var ia = group.indexOf(a.xiuName), ib = group.indexOf(b.xiuName);
      if (ia !== ib) return ia - ib;
      return (b.lon || 0) - (a.lon || 0);
    });
    return {
      xiuObj: xiuObj, elem: elem, group: group,
      rows: stars.map(function (p) {
        var fan = pairMap[p.name] ? pairMap[p.name].du : null;
        return {
          name: p.name, elem: starWuXing(p.name), branch: p.branch || '',
          houseName: p.house ? p.house.name : '', xiu: p.xiu || '',
          xiangfan: fan && fan.fan ? (fan.fanSi ? '犯死' : '犯不尽') : '',
          participates: !(fan && fan.fan && fan.fanSi)
        };
      })
    };
  }
  function computeJinsan(ctx) {
    if (!ctx || ctx.zodiacMode !== 'sidereal') return null;
    var inp = ctx.input || {};
    var isFemale = inp.sex === 'female';
    var lordName = isFemale
      ? (ctx.selfDegreeLord || (ctx.selfXiu && ctx.selfXiu.element) || '')
      : (ctx.lifeDegreeLord || (ctx.lifeXiu && ctx.lifeXiu.element) || '');
    var lordStar = lordName ? getStar(ctx, lordName) : null;
    var selfElem = lordName ? starWuXing(lordName) : '';
    var moonStar = getStar(ctx, '月');
    var mb = ctx.monthBranch || '';
    var needElem = JINSAN_MONTH_WATER.indexOf(mb) >= 0 ? '水' : '火';
    var needReason = needElem === '水' ? '辰～酉月喜水润' : '戌～卯月喜火暖';
    var pairs = jinsanPairStatus(ctx);
    var pairMap = {};
    pairs.forEach(function (p) {
      pairMap[p.a.name] = { gong: p.gong, du: p.du, label: p.label };
      pairMap[p.b.name] = { gong: p.gong, du: p.du, label: p.label };
    });

    var steps = [], flat = [], seq = 0;
    var stepDefs = [
      { no: 1, label: '命宫', branch: ctx.lifeBranch || '', selfStar: '' },
      { no: 2, label: '命主星所在宫', branch: lordStar ? (lordStar.branch || '') : '', selfStar: lordName },
      { no: 3, label: '月亮所在宫', branch: moonStar ? (moonStar.branch || '') : '', selfStar: '月' }
    ];
    stepDefs.forEach(function (def) {
      var h = ctx.housesByBranch[def.branch] || null;
      var step = {
        no: def.no, label: def.label, branch: def.branch,
        houseName: h ? h.name : '—', order: [], rows: [], ignored: []
      };
      if (def.branch) {
        var branches = [
          { branch: def.branch, pos: '本宫' },
          { branch: opp(def.branch), pos: '对宫' }
        ];
        var sh = JINSAN_SANHE[def.branch] || SANHE[def.branch] || [];
        sh.forEach(function (b, i) { branches.push({ branch: b, pos: '三方·' + (i === 0 ? '先' : '后') }); });
        step.order = branches.map(function (o) {
          var hh = ctx.housesByBranch[o.branch];
          return { branch: o.branch, pos: o.pos, houseName: hh ? hh.name : '' };
        });
        branches.forEach(function (o) {
          var hh = ctx.housesByBranch[o.branch];
          if (!hh) return;
          var stars = jinsanRankHouseStars(ctx, o.branch);
          stars.forEach(function (p) {
            if (def.selfStar && p.name === def.selfStar && o.pos === '本宫') {
              if (step.ignored.indexOf(p.name) < 0) step.ignored.push(p.name);
              return;
            }
            var fan = pairMap[p.name] ? pairMap[p.name].gong : null;
            var elem = starWuXing(p.name);
            var row = {
              stepNo: def.no, stepLabel: def.label, order: seq++,
              name: p.name, elem: elem,
              branch: o.branch, houseName: hh.name, pos: o.pos,
              xiu: p.xiu || '', rel: elemRelation(selfElem, elem),
              shensha: (p.shensha || []).slice(),
              houseShensha: (hh.shensha || []).slice(),
              xiangfan: fan && fan.fan ? (fan.fanSi ? '犯死' : '犯不尽') : '',
              xiangfanRel: fan && fan.fan ? fan.rel : '',
              xiangfanPair: fan && fan.fan ? (pairMap[p.name].label || '') : '',
              participates: !(fan && fan.fan && fan.fanSi)
            };
            step.rows.push(row);
            flat.push(row);
          });
        });
      }
      steps.push(step);
    });

    var participating = flat.filter(function (r) { return r.participates; });
    var yong = null, yongXi = true, earlierElems = [];
    participating.forEach(function (r) {
      var elem = r.elem;
      var yinElem = jinsanElemGenerates(selfElem);
      var hasYin = earlierElems.indexOf(yinElem) >= 0;
      var reasons = [], score = 0;
      if (elem === needElem) { score += 1; reasons.push('气数喜（' + needReason + '，得' + needElem + '）'); }
      else if ((needElem === '水' && elem === '火') || (needElem === '火' && elem === '水')) {
        score -= 1; reasons.push('气数忌（' + (needElem === '水' ? '火燥' : '水寒') + '）');
      } else reasons.push('气数平');
      if (GEN[elem] === selfElem) { score += 1; reasons.push('生克喜（印，生我）'); }
      else if (GEN[selfElem] === elem) { score += 1; reasons.push('生克喜（食伤，我生）'); }
      else if (KE[elem] === selfElem) {
        if (hasYin) { score += 1; reasons.push('生克喜（官，逢印看官）'); }
        else { score -= 2; reasons.push('生克忌（杀，克我无印）'); }
      } else if (KE[selfElem] === elem) {
        if (hasYin && KE[elem] === yinElem) { score -= 2; reasons.push('生克忌（财坏印，伤第一位用神）'); }
        else reasons.push('生克平（财）');
      } else if (elem === selfElem) {
        if (hasYin || yong) { score -= 1; reasons.push('生克偏忌（比劫分夺，逢印不喜再见比劫）'); }
        else reasons.push('生克平（比劫）');
      }
      if (yong) {
        var ye = yong.elem;
        if (yongXi) {
          if (GEN[elem] === ye) { score += 2; reasons.push('生用神' + ye + '（护）'); }
          else if (KE[elem] === ye) { score -= 2; reasons.push('克用神' + ye + '（伤）'); }
          else if (GEN[ye] === elem) { score -= 1; reasons.push('泄用神' + ye); }
          else if (KE[ye] === elem) { score += 1; reasons.push('受用神' + ye + '所制'); }
          else if (elem === ye) reasons.push('同用神' + ye);
        } else {
          if (KE[elem] === ye) { score += 2; reasons.push('制首星忌' + ye + '（喜）'); }
          else if (GEN[elem] === ye) { score -= 2; reasons.push('生首星忌' + ye + '（忌）'); }
          else if (GEN[ye] === elem) { score += 1; reasons.push('泄首星忌' + ye); }
          else if (KE[ye] === elem) { score -= 1; reasons.push('受首星忌' + ye + '所制'); }
          else if (elem === ye) reasons.push('同首星' + ye);
        }
      }
      r.baseScore = score;
      r.baseReasons = reasons.slice();
      r.score = score;
      r.reasons = reasons;
      r.role = score > 0 ? '喜' : (score < 0 ? '忌' : '平/杂');
      if (!yong) {
        yong = r;
        yongXi = score >= 0;
        r.isYong = true;
      }
      earlierElems.push(elem);
    });
    function refreshXiJi() {
      var xi = [], ji = [];
      participating.forEach(function (r) {
        var sc = r.isYong ? yong.score : r.score;
        if (sc > 0) xi.push(r.elem);
        else if (sc < 0) ji.push(r.elem);
      });
      return { xi: xi, ji: ji };
    }
    for (var pass = 0; pass < 4; pass++) {
      var xj = refreshXiJi();
      var changed = false;
      participating.forEach(function (r) {
        if (r.isYong) return;
        var add = 0, notes = [];
        if (xj.ji.indexOf(GEN[r.elem]) >= 0) { add -= 2; notes.push('生忌神' + GEN[r.elem]); }
        if (xj.xi.indexOf(GEN[r.elem]) >= 0) { add += 1; notes.push('护喜神' + GEN[r.elem]); }
        if (xj.ji.indexOf(KE[r.elem]) >= 0) { add += 2; notes.push('制忌神' + KE[r.elem]); }
        if (xj.xi.indexOf(KE[r.elem]) >= 0) { add -= 2; notes.push('伤喜神' + KE[r.elem]); }
        var ns = r.baseScore + add;
        var nr = ns > 0 ? '喜' : (ns < 0 ? '忌' : '平/杂');
        if (ns !== r.score || nr !== r.role) changed = true;
        r.score = ns;
        r.role = nr;
        r.reasons = r.baseReasons.concat(notes);
      });
      if (!changed) break;
    }
    if (yong) {
      yong.role = yong.score > 0 ? '喜·用神' : (yong.score < 0 ? '忌·首星' : '用神（杂）');
    }
    var finalXj = refreshXiJi();
    var xiElems = finalXj.xi, jiElems = finalXj.ji;

    var status = '用神未定（尽三无可参与生克之星）', statusDetail = '';
    if (yong) {
      var ye = yong.elem;
      if (yong.score < 0) {
        var controllers = participating.filter(function (r) {
          return r !== yong && KE[r.elem] === ye && r.score > 0;
        });
        if (controllers.length) {
          status = '成（首星为忌，后星制忌）';
          statusDetail = controllers.map(function (r) { return r.name + '（' + r.elem + '）'; }).join('、') + '制' + ye;
        } else {
          status = '败（首星为忌无制）';
          statusDetail = '首星' + yong.name + '为忌，未见制';
        }
      } else {
        var attackers = participating.filter(function (r) {
          return r !== yong && KE[r.elem] === ye && r.score < 0;
        });
        if (!attackers.length) {
          status = '成（用神无伤）';
          statusDetail = '未见克' + ye + '之忌星';
        } else {
          var atkTxt = attackers.map(function (r) { return r.name + '（' + r.elem + '）'; }).join('、');
          var prot = participating.filter(function (r) {
            if (r === yong || r.score <= 0) return false;
            if (GEN[r.elem] === ye) return true;
            return attackers.some(function (t) { return KE[r.elem] === t.elem; });
          });
          var alive = prot.filter(function (pr) {
            var counters = participating.filter(function (r) {
              return r !== pr && r !== yong && r.score < 0 && KE[r.elem] === pr.elem;
            });
            if (!counters.length) return true;
            return counters.some(function (c) {
              return participating.some(function (r) {
                return r !== c && r !== pr && r.score >= 0 && KE[r.elem] === c.elem;
              });
            });
          });
          if (alive.length) {
            status = '成（用神有护）';
            statusDetail = '忌星' + atkTxt + '克' + ye + '；护神' + alive.map(function (r) { return r.name + '（' + r.elem + '）'; }).join('、') + '（护神若受制而另有喜星制之，仍作有护）';
          } else if (prot.length) {
            status = '成中有损（护神受制）';
            statusDetail = '忌星' + atkTxt + '克' + ye + '；护神' + prot.map(function (r) { return r.name; }).join('、') + '受制';
          } else {
            status = '败（用神受克无护）';
            statusDetail = '忌星' + atkTxt + '克' + ye + '，未见护神';
          }
        }
      }
    }

    // 三度：命度、命主星所在度、身度，各看同五行四度相通
    var degDefs = [
      { label: '命度', xiuObj: ctx.lifeXiu, exclude: ctx.lifeDegreeLord || (ctx.lifeXiu && ctx.lifeXiu.element) || '', note: '命度主 ' + (ctx.lifeDegreeLord || '—') },
      { label: '命主星所在度', xiuObj: lordStar ? parseXiuSeg(lordStar.xiu) : null, exclude: lordName, note: '命主星 ' + (lordName || '—') + ' 所躔' },
      { label: '身度', xiuObj: ctx.selfXiu, exclude: '月', note: '身主月' }
    ];
    var degree = degDefs.map(function (d) {
      var dr = jinsanDegreeRows(ctx, d.xiuObj, d.exclude, pairMap);
      var hasYin = xiElems.indexOf(jinsanElemGenerates(selfElem)) >= 0 || participating.some(function (r) { return r.elem === jinsanElemGenerates(selfElem); });
      dr.rows.forEach(function (r) {
        if (!r.participates) { r.adjust = '相犯犯死（不入生克）'; r.reasons = ['同五行四度相犯犯死，不入生克，仍有气场']; r.score = 0; r.role = '相犯犯死'; return; }
        var elem = r.elem;
        var reasons = [], score = 0;
        if (elem === needElem) { score += 1; reasons.push('气数喜（' + needReason + '）'); }
        else if ((needElem === '水' && elem === '火') || (needElem === '火' && elem === '水')) { score -= 1; reasons.push('气数忌'); }
        if (GEN[elem] === selfElem) { score += 1; reasons.push('生克喜（印）'); }
        else if (GEN[selfElem] === elem) { score += 1; reasons.push('生克喜（食伤）'); }
        else if (KE[elem] === selfElem) {
          if (hasYin) { score += 1; reasons.push('官（有印）'); } else { score -= 2; reasons.push('杀（无印）'); }
        } else if (KE[selfElem] === elem) {
          if (hasYin && KE[elem] === jinsanElemGenerates(selfElem)) { score -= 2; reasons.push('财坏印'); } else reasons.push('财（平）');
        } else if (elem === selfElem) {
          if (hasYin) { score -= 1; reasons.push('比劫分夺'); } else reasons.push('比劫（平）');
        }
        if (yong) {
          var ye2 = yong.elem;
          if (yong.score >= 0) {
            if (GEN[elem] === ye2) { score += 2; reasons.push('生用神' + ye2 + '（护）'); }
            else if (KE[elem] === ye2) { score -= 2; reasons.push('克用神' + ye2 + '（伤）'); }
            else if (GEN[ye2] === elem) { score -= 1; reasons.push('泄用神' + ye2); }
            else if (KE[ye2] === elem) { score += 1; reasons.push('受用神所制'); }
          } else {
            if (KE[elem] === ye2) { score += 2; reasons.push('制首星忌'); }
            else if (GEN[elem] === ye2) { score -= 2; reasons.push('生首星忌'); }
          }
        }
        if (jiElems.indexOf(GEN[elem]) >= 0) { score -= 2; reasons.push('生忌神' + GEN[elem]); }
        if (xiElems.indexOf(GEN[elem]) >= 0) { score += 1; reasons.push('护喜神' + GEN[elem]); }
        if (jiElems.indexOf(KE[elem]) >= 0) { score += 2; reasons.push('制忌神' + KE[elem]); }
        if (xiElems.indexOf(KE[elem]) >= 0) { score -= 2; reasons.push('伤喜神' + KE[elem]); }
        r.score = score;
        r.reasons = reasons;
        r.role = score > 0 ? '喜' : (score < 0 ? '忌' : '平/杂');
        if (score > 0 && (yong && (GEN[elem] === yong.elem || jiElems.indexOf(KE[elem]) >= 0))) r.adjust = '助成';
        else if (score < 0 && (yong && (KE[elem] === yong.elem || jiElems.indexOf(GEN[elem]) >= 0))) r.adjust = '损成';
        else if (score > 0) r.adjust = '偏助';
        else if (score < 0) r.adjust = '偏损';
        else r.adjust = '平';
      });
      var adj = '无星/无明显调整';
      var hasHelp = dr.rows.some(function (r) { return r.adjust === '助成'; });
      var hasHurt = dr.rows.some(function (r) { return r.adjust === '损成' || r.adjust === '偏损'; });
      if (hasHelp && hasHurt) adj = '助成中有损';
      else if (hasHelp) adj = '助成';
      else if (hasHurt) adj = '损成';
      else if (dr.rows.length) adj = '无显著调整';
      return { label: d.label, note: d.note, xiuObj: d.xiuObj, elem: dr.elem, group: dr.group, rows: dr.rows, adjust: adj };
    });
    var hasDegHelp = degree.some(function (d) { return d.adjust.indexOf('助成') >= 0; });
    var hasDegHurt = degree.some(function (d) { return d.adjust.indexOf('损成') >= 0; });
    var degreeAdj = hasDegHelp && hasDegHurt ? '三度有成有损'
      : (hasDegHelp ? '三度助成' : (hasDegHurt ? '三度损成' : '三度无显著调整'));
    var statusFull = status;
    if (status.indexOf('败') === 0 && hasDegHelp) statusFull += '；三度有救（尽三败而三度救，亦能不错）';
    else if (status.indexOf('成（') === 0 && hasDegHurt) statusFull += '；三度有损（尽三成而三度败，多事之秋）';
    else if (status.indexOf('成中有损') === 0 && hasDegHelp) statusFull += '；三度有救';

    var allCheckStars = participating.concat(degree.reduce(function (arr, d) {
      d.rows.forEach(function (r) { if (r.role !== '相犯犯死') arr.push(r); });
      return arr;
    }, []));
    var hasFire = allCheckStars.some(function (r) { return r.elem === '火'; });
    var hasWater = allCheckStars.some(function (r) { return r.elem === '水'; });
    var extremes = [];
    if (needElem === '火' && !hasFire) extremes.push('偏寒（尽三与三度无火暖）');
    if (needElem === '水' && !hasWater) extremes.push('偏燥（尽三与三度无水润）');

    // 神煞：以用神宫位吉凶神煞为要（神煞为五行延伸，以尽三喜忌为主）
    var yongHouse = yong && yong.branch ? ctx.housesByBranch[yong.branch] : null;
    var keyJi = yongHouse ? shenshaMatches(yongHouse, NU_JI_NAMES) : [];
    var keyXiong = yongHouse ? shenshaMatches(yongHouse, NU_XIONG_NAMES) : [];
    if (yong) {
      (yong.shensha || []).forEach(function (n) {
        if (NU_JI_NAMES.indexOf(n) >= 0 && keyJi.indexOf(n) < 0) keyJi.push(n);
        if (NU_XIONG_NAMES.indexOf(n) >= 0 && keyXiong.indexOf(n) < 0) keyXiong.push(n);
      });
    }
    var shenshaSteps = [];
    steps.forEach(function (st) {
      var bits = [];
      st.order.forEach(function (o) {
        var hh = ctx.housesByBranch[o.branch];
        if (!hh) return;
        var ss = (hh.shensha || []).slice(0, 8);
        if (ss.length) bits.push(o.pos + o.branch + hh.name + '：' + ss.join('/'));
      });
      if (bits.length) shenshaSteps.push('第' + st.no + '步（' + st.label + '）' + bits.join('；'));
    });

    var lvl = 0;
    if (yong) lvl += yong.score > 0 ? 2 : (yong.score < 0 ? -1 : 0);
    if (status.indexOf('成（') === 0) lvl += 2;
    else if (status.indexOf('成中有损') === 0) lvl += 1;
    else if (status.indexOf('败') === 0) lvl -= 2;
    lvl += participating.some(function (r) { return r.elem === needElem; }) ? 1 : -1;
    if (degreeAdj === '三度助成') lvl += 1;
    else if (degreeAdj === '三度损成') lvl -= 1;
    if (keyJi.length) lvl += 1;
    if (keyXiong.length) lvl -= 1;
    if (extremes.length) lvl -= 1;
    var level = lvl >= 5 ? '偏上' : (lvl >= 3 ? '中上' : (lvl >= 1 ? '中等' : (lvl >= -1 ? '中下' : '偏下')));
    if (level !== '偏上' && level !== '中上' && level !== '中等') level += '（须合全盘与运势）';

    return {
      zodiacMode: 'sidereal', isFemale: isFemale,
      lordName: lordName, lordStar: lordStar ? { name: lordStar.name, branch: lordStar.branch, xiu: lordStar.xiu || '', houseName: lordStar.house ? lordStar.house.name : '' } : null,
      selfElem: selfElem, needElem: needElem, needReason: needReason,
      steps: steps, flat: flat, participating: participating,
      yong: yong, status: status, statusDetail: statusDetail,
      statusFull: statusFull, degree: degree, degreeAdj: degreeAdj,
      pairs: pairs, xiElems: xiElems, jiElems: jiElems,
      extremes: extremes, keyJi: keyJi, keyXiong: keyXiong,
      shenshaSteps: shenshaSteps, level: level, levelScore: lvl,
      climate: ctx.climate || null, monthBranch: mb
    };
  }
  function jinsanRoleOfElem(js, elem) {
    if (!js || !elem) return '';
    var roles = [];
    (js.participating || []).forEach(function (r) {
      if (r.elem !== elem) return;
      if (r.score > 0) roles.push('喜');
      else if (r.score < 0) roles.push('忌');
      else roles.push('平');
    });
    if (js.yong && js.yong.elem === elem && js.yong.score > 0) return '用神';
    if (roles.indexOf('喜') >= 0 && roles.indexOf('忌') >= 0) return '喜忌相参';
    if (roles.indexOf('喜') >= 0) return '喜';
    if (roles.indexOf('忌') >= 0) return '忌';
    return '平';
  }
  function jinsanRoleOfStar(js, starName) {
    return jinsanRoleOfElem(js, starWuXing(starName));
  }
  function jinsanSummaryText(js) {
    if (!js) return '';
    var xi = [], ji = [];
    (js.participating || []).forEach(function (r) {
      var t = r.name + '（' + r.elem + '）';
      if (r.score > 0 && xi.indexOf(t) < 0) xi.push(t);
      if (r.score < 0 && ji.indexOf(t) < 0) ji.push(t);
    });
    return '命主' + (js.lordName || '—') + '（' + (js.selfElem || '—') + '，' + (js.isFemale ? '女命取身度主' : '男命取命度主') + '）' +
      '；气数' + (js.needReason || '—') +
      '；用神' + (js.yong ? (js.yong.name + '（' + js.yong.elem + '，' + js.yong.branch + '·' + js.yong.houseName + '）') : '未定') +
      '；喜：' + (xi.join('、') || '无') + '；忌：' + (ji.join('、') || '无') +
      '；' + js.status + (js.statusDetail ? '（' + js.statusDetail + '）' : '') +
      '；' + js.degreeAdj + '；层次初判' + js.level +
      (js.extremes.length ? '；' + js.extremes.join('、') : '');
  }
  function fmtJinsanStar(r) {
    var bits = [r.name + '（' + r.elem, r.branch + '·' + r.houseName + '·' + r.pos];
    if (r.xiu) bits.push('躔' + r.xiu);
    if (r.rel) bits.push(r.rel);
    var note = r.role + '：' + (r.reasons || []).join('，');
    if (r.score != null && r.role !== '相犯犯死') note += '（' + (r.score > 0 ? '+' : '') + r.score + '）';
    bits.push(note);
    if (r.xiangfan) bits.push(r.xiangfan + (r.participates ? '·仍参与生克' : '·不入生克'));
    return bits.join('，') + '）';
  }
  function fmtJinsanDeg(r) {
    var bits = [r.name + '（' + r.elem, r.branch + (r.houseName ? '·' + r.houseName : ''), r.xiu ? '躔' + r.xiu : ''];
    if (r.role && r.role !== '相犯犯死') bits.push(r.role + '：' + (r.reasons || []).join('，'));
    if (r.xiangfan) bits.push(r.xiangfan);
    if (r.adjust) bits.push('【' + r.adjust + '】');
    return bits.filter(Boolean).join('，') + '）';
  }
  function fmtJinsanPair(p) {
    var g = p.gong.fan
      ? (p.gong.rel + '相犯，' + (p.gong.fanSi ? '犯死（无第三者在场，不入尽三生克）' : '犯不尽（在场：' + p.gong.thirds.join('、') + '，仍参与生克）'))
      : '不论宫相犯';
    var d = p.du.fan
      ? ('同五行四度相犯，' + (p.du.fanSi ? '犯死（四度无他星）' : '犯不尽（在场：' + p.du.thirds.join('、') + '）'))
      : '不论度相犯';
    return p.label + '（' + p.a.name + '@' + (p.a.branch || '—') + ' / ' + p.b.name + '@' + (p.b.branch || '—') + '）：宫—' + g + '；度—' + d;
  }
  function jinsanFacts(ctx) {
    if (!ctx || ctx.zodiacMode !== 'sidereal') return [];
    var js = computeJinsan(ctx);
    if (!js) return [];
    var facts = [];
    facts.push({
      k: '取盘与命主',
      v: '尽三专取赤道恒星盘（黄道今宿盘不取；今人课程讲义《木马七政四余课程》第13～14课，非古籍）。' +
        (js.isFemale ? '女命取身度主' : '男命取命度主') + '：' + (js.lordName || '—') + '（本命五行' + (js.selfElem || '—') + '）' +
        (js.lordName === '日' || js.lordName === '月' ? '；日月命按日月本性/天气象意取象，仍论气数' : '') +
        '；月支' + (js.monthBranch || '—') + '，气数' + js.needReason +
        (js.climate && js.climate.label ? '（节气气候：' + js.climate.label + '）' : '')
    });
    js.steps.forEach(function (st) {
      var parts = [];
      st.order.forEach(function (o) {
        var rows = st.rows.filter(function (r) { return r.branch === o.branch; });
        var tag = o.pos;
        if (o.pos === '本宫' && st.ignored.length) tag += '（自星' + st.ignored.join('、') + '先忽视）';
        parts.push(tag + o.branch + (o.houseName ? '·' + o.houseName : '') + '：' + (rows.length ? rows.map(fmtJinsanStar).join('；') : '无星'));
      });
      facts.push({
        k: '第' + st.no + '步·' + st.label,
        v: '中心 ' + (st.branch || '—') + (st.houseName && st.houseName !== '—' ? '·' + st.houseName : '') +
          '（先本宫、次对宫、再三方）' + (parts.length ? '；' + parts.join('；') : '；中心宫未载')
      });
    });
    var yong = js.yong;
    var yongTxt = yong
      ? (yong.name + '（' + yong.elem + '，' + yong.branch + '·' + yong.houseName + '·第' + yong.stepNo + '步）→ ' + yong.role + '；' + (yong.reasons || []).join('，'))
      : '尽三无参与生克之星，用神未定（多因无星或相犯犯死）';
    var xiList = [], jiList = [];
    js.participating.forEach(function (r) {
      if (r.score > 0) xiList.push(r.name + '（' + r.elem + '，第' + r.stepNo + '步·' + r.branch + r.houseName + '）');
      if (r.score < 0) jiList.push(r.name + '（' + r.elem + '，第' + r.stepNo + '步·' + r.branch + r.houseName + '）');
    });
    facts.push({
      k: '尽三定喜忌 / 用神',
      v: '先气数后生克：首星定用神基调，后步围绕第一位星护喜制忌。用神 ' + yongTxt +
        '；喜星：' + (xiList.join('、') || '无') + '；忌星：' + (jiList.join('、') || '无') +
        '。喜忌只在尽三定，月令是所有五行力量的基础；同一星可兼喜忌者已在上列来由分注。'
    });
    facts.push({
      k: '尽三成败初判',
      v: js.status + (js.statusDetail ? '（' + js.statusDetail + '）' : '') +
        '；' + js.degreeAdj + (js.extremes.length ? '；' + js.extremes.join('、') : '') +
        '。属离线规则初判，须心断并合全盘、运势。'
    });
    var degParts = js.degree.map(function (d) {
      var xiuTxt = d.xiuObj && d.xiuObj.name ? fmtXiu(d.xiuObj) : '—';
      var grp = d.group && d.group.length ? d.group.join('') : '—';
      var rowsTxt = d.rows.length ? d.rows.map(fmtJinsanDeg).join('；') : '无他星';
      return d.label + '（' + xiuTxt + '，同五行四度：' + grp + '；' + d.note + '）→ ' + rowsTxt + '【' + d.adjust + '】';
    });
    facts.push({
      k: '三度调整（论度）',
      v: '命度、命主星所在度、身度，三度各取同五行四度相通之星；论宫当论宫、论度当论度，不可混合。' +
        (degParts.length ? degParts.join('；') : '三度未载') + '。三度之星只调整尽三结论，不改尽三定出的喜忌。'
    });
    facts.push({
      k: '余奴相犯（独立原则）',
      v: (js.pairs.length ? js.pairs.map(fmtJinsanPair).join('；') : '本盘四组正余星不全，未见余奴相犯') +
        '。余奴相犯为独立原则：论宫三方四正见即犯、论度同五行四度见即犯；犯死须无第三者在场（含日月），犯死不参与尽三生克但仍有气场、影响落位与层次；犯不尽仍参与生克。先见杀则余奴抗杀为喜，先见余奴则余奴为忌。'
    });
    facts.push({
      k: '神煞（以尽三喜忌为主）',
      v: (js.shenshaSteps.length ? js.shenshaSteps.join('；') : '三步宫位神煞未载') +
        '；用神宫位吉神：' + (js.keyJi.join('、') || '无') + '；凶煞：' + (js.keyXiong.join('、') || '无') +
        '。神煞是五行延伸，以尽三喜忌为主，不可见煞即凶。'
    });
    facts.push({
      k: '层次初判（尽三参与定层次）',
      v: js.level + '（积分 ' + js.levelScore + '：用神/成败、气数得令、三度调整、用神宫神煞、偏寒偏燥合权；犯死之星仍有气场影响层次；须合全盘与运势，不作确定性断言）'
    });
    facts.push({
      k: '后续合参（定层次·余奴·神煞·行限·流年）',
      v: '尽三喜忌已作为离线占断后续主轴：定层次（用神有无护、三度调整、余奴相犯犯死气场、神煞吉凶分「喜神宫带吉/忌神宫带凶」、气数偏枯）；余奴相犯（独立判宫/度犯死与犯不尽，犯死不参与尽三生克；余奴犯限主为挫折）；行限流年（限宫主/限宫主/小限主/流年星对尽三喜忌之生克，见「行限流年」栏「尽三喜忌」条）；神煞取舍以尽三喜忌为主。'
    });
    return facts;
  }

  // ---------- 星情规则（四时月令 · 旺相休囚死 · 昼夜向明/背曜 · 七政四时喜忌） ----------
  function starmoodDetail(ctx) {
    var m = starMood(ctx);
    if (!m) return '';
    var order = ['旺', '相', '休', '囚', '死'];
    var st = order.map(function (k) {
      var elems = Object.keys(m.states).filter(function (e) { return m.states[e] === k; });
      return k + ' ' + (elems.join('、') || '—');
    }).join('，');
    var stars = m.stars.map(function (x) {
      return x.name + (x.elem && x.elem !== x.name ? '（' + x.elem + '）' : '') + (x.state || '—') +
        '·' + (x.branch || '—') + (x.house || '') + (x.xiang ? '·向明' : (x.bei ? '·背曜' : ''));
    }).join('、');
    return '月支' + (m.monthBranch || '—') + (m.season ? '·' + m.season + '令' : '') +
      (m.isEarthMonth ? '（四季土月，土旺）' : (m.monthElem ? '（' + m.monthElem + '旺）' : '')) +
      '；旺相休囚死：' + (st || '—') + '；' + (ctx.dayNight || '') +
      '·向明 ' + m.xiang.join('、') + '·背曜 ' + m.bei.join('、') +
      '；节气气候：' + (m.climate ? m.climate.contrast + '（' + m.climate.label + '；' + m.climate.text + '）' : '资料未载') +
      '；十一曜落盘：' + (stars || '—') +
      '。本条列四时月令、节气寒暖与盘面星情，供按原文喜忌分层权衡，不作确定性吉凶。';
  }
  function starmoodRules() {
    var RAW02 = 'raw-02-张果星宗-精校本-v2-0-纯文字版';
    var RAW03 = 'raw-03-天官五星-和谐版-';
    var RAW07 = 'raw-07-阳宅大成选时造命';
    var seasons = ['春', '夏', '秋', '冬'];
    var slugs = ['spring', 'summer', 'autumn', 'winter'];
    var raw02Quotes = {
      '春': [
        '春令之木，渐有生长之象，孟春之时犹有微寒未退',
        '春令之火，正二月之时，寒气未消，最喜火罗木炁互度',
        '春令之土，昼生与太阳交会，盖是阳和一点，天地皆春',
        '春令之金，不怕火罗。借火罗以温助，谓之「炼金成器」',
        '春令之水，斯时冰霜冻冷，借木炁火罗温之，自能变化。',
        '春天之日，秀丽万物，得宜最妙，三台引护，水金佐之',
        '春天之月，照耀山林，虽花雨风流，而晦月亦当不美。'
      ],
      '夏': [
        '夏令之木，根燥叶干，盘而且直，屈而已伸，喜水孛济润而无枯槁',
        '春末夏初之际，火入水宫，水入火地，名为「桃花滚浪」',
        '夏令之土最喜水孛，若得同宫以润土之精神',
        '夏令之金，不宜生水，就赖水以制其刚，烁石逢源，主利名显达。',
        '夏令之水，及洪水滔天，得土堤防最为奇妙。',
        '夏令之日，火烈阳刚，人皆可畏。',
        '夏天之月，扬辉布暖，春风和气，温悕可人。'
      ],
      '秋': [
        '夏末秋初之木，斯时气脉虚矣，昼生忌躔四火之度',
        '夏末秋初之火，斯时秋阳杲杲，借水以济其盛，乃刚柔变化。',
        '夏末初秋之土，不宜与罗火交会，谓之「火燥土烈」',
        '秋令之金乃白帝司权，金神用事，不怕火罗而克，不喜土计而生',
        '秋令之水，七八月间，既济万物，不宜受克。',
        '秋天之日，方而不圆，六亲早离，最喜金水辅日而行',
        '秋天之月，光辉朗耀，普照乾坤，出人头地。'
      ],
      '冬': [
        '冬令之木，斯时万物萧疏，如昼生与太阳交光，谓之「日边红杏」',
        '冬令之火，斯时黑帝司权，水德用事而火失时，最喜木炁相扶。',
        '冬令之土最喜日温，自能变化。',
        '冬令之金，斯时寒凝冻结，昼喜日光而温之，夜喜火罗而照之',
        '冬令之水，秉令行权，虽曰水神用事，能非令也。',
        '冬天之日，温暖熙熙，人皆可爱，午时为福之大也。',
        '冬天之月，严凝可畏，发辉旦旦，孤洁有余'
      ]
    };
    var raw03Quotes = {
      '春': [
        '春日秀丽，万物得宜，最妙三合引辅，金水佐之，谓之向阳花木，不合计孛与日交会。',
        '春月辉照山林，最宜太阳逢时，阳辉布暖，夜见木则为物青，夜月见火为月交辉',
        '春木渐有生意，借火罗以暖其枝。',
        '春火正月之令，寒气未散，喜木炁罗交互，见太阳夜生光辉，主富贵。',
        '春土昼生与太阳交会，阳火一点，天地皆春，若有官，会禄爵印魁佐之，主守成富贵。',
        '春金借火日而助温，谓之火炼寒金',
        '春水冰霜冻冷，借木炁火罗温之，昼生喜太阳水孛同行，名光霁澄澈，操守清吉，作事整齐。'
      ],
      '夏': [
        '以烈阳明，人皆可畏，喜水孛同行。',
        '夏月阳辉布暖，水孛润之而不寒',
        '夏木根燥叶干，喜水孛济润而不枯。',
        '名为桃花浪暖，名利双美',
        '喜水孛同宫，以润土之精神',
        '夏金怕火，借水调剂，逢水主名利皆至。',
        '夏水洪滔，得土堤防，最为奇特。'
      ],
      '秋': [
        '秋日方而不圆，六亲早离，喜金水辅日而行',
        '秋月光辉朗照，出人头地，逢水相涵',
        '秋木气脉尽矣',
        '忌躔四火之度，喜水孛生之。',
        '秋火亦烈，借水以济',
        '秋土不宜与火罗相会',
        '秋金白帝司权，不怕火罗而制，不怕土计而生',
        '秋水七八月间，既济万物，不宜受克'
      ],
      '冬': [
        '冬日温暖，人皆可爱，午时为福甚大',
        '冬月严凝可畏，忌水孛，嫌土计，关照，喜金伴之',
        '冬木喜木炁火罗交互，日生遇火罗，谓之寒谷回春',
        '冬火黑帝当权，火失令，最宜木炁相扶。',
        '冬土喜日暖乃能变化',
        '冬金寒冻凝结，昼喜太阳而温之，夜喜火罗而照之',
        '冬水冷冻行权，虽曰水德用事，但斯时点水成冰，得火为上，得土次之。'
      ]
    };
    function seasonMatch(season) {
      return function (ctx) {
        if (!ctx || ctx.season !== season) return null;
        return { status: 'fact', detail: starmoodDetail(ctx) };
      };
    }
    var rules = [
      {
        id: 'starmood-zonggang', basis: 'sidereal', aspect: 'starmood', kind: 'fact', title: '星情总纲（四时·昼夜为先）',
        quotes: [
          q('善观星者，勿论生克，先明四时，须分昼夜，于斯消详，可为至矣', '02-3', RAW02),
          q('万物非时不生，观星非时不验', '02-3', RAW02),
          q('星体：得时得地为旺，失时失令为衰；旺相休囚死、升殿入垣、顺留伏逆、迟留伏逆皆影响力量。', '01-3')
        ],
        match: function (ctx) {
          return {
            status: 'fact',
            detail: '占断先明星情：' + starmoodDetail(ctx)
          };
        }
      },
      {
        id: 'starmood-wangshuai-tianguan', basis: 'tropical', aspect: 'starmood', kind: 'fact', title: '四时旺衰与喜忌（天官系）',
        quotes: [
          q('旺衰：春木、夏火、秋金、冬水、四季土为旺；春土、夏金、秋木、冬火、四季水为衰', '01-3'),
          q('四时喜忌：春金夏水变为囚，金命喜逢秋；冬寒宜火罗夹、不宜水孛夹；夏炎宜水孛夹、不宜火罗夹', '01-3')
        ],
        match: function (ctx) {
          return {
            status: 'fact',
            detail: '按月令核旺衰：' + starmoodDetail(ctx)
          };
        }
      },
      {
        id: 'starmood-wangshuai-guolao', basis: 'sidereal', aspect: 'starmood', kind: 'fact', title: '四时旺相休囚死与四余五行',
        quotes: [
          q('旺者，春木、夏火、秋金、冬水、四季土', '02-3', RAW02),
          q('衰者，春土、夏金、秋木、冬火、四季水', '02-3', RAW02),
          q('春木、夏火、秋金、冬水、季月属土', '02-3', RAW02),
          q('当时者旺（如春令木旺）', '02-3', RAW02),
          q('我生者相（如春令木旺火相）', '02-3', RAW02),
          q('生我者休，克我者囚，我克者死。', '02-3', RAW02),
          q('紫炁，木之余；月孛，水之余；罗睺，火之余；计都， 土之余。', '02-3', RAW02)
        ],
        match: function (ctx) {
          return {
            status: 'fact',
            detail: '按《张果星宗》旺相休囚死核星体：' + starmoodDetail(ctx)
          };
        }
      },
      {
        id: 'starmood-zhouye', basis: 'both', aspect: 'starmood', kind: 'fact', title: '昼夜向明与背曜',
        quotes: [
          q('明者，昼生日木土水炁计孛，夜生月火金罗，谓之「向明」', '02-3', RAW02),
          q('晦者，夜生日木土水炁计孛，昼生月火金罗，谓之「背曜」', '02-3', RAW02),
          q('昼生喜日、木、土、水、气、计、孛；夜生喜月、火、金、罗；反之「背曜」', '01-3')
        ],
        match: function (ctx) {
          var m = starMood(ctx);
          var xiang = m.xiang.map(function (n) {
            var s = getStar(ctx, n);
            return s ? n + '（' + s.house.branch + '·' + s.house.name + '）' : n;
          }).join('、');
          var bei = m.bei.map(function (n) {
            var s = getStar(ctx, n);
            return s ? n + '（' + s.house.branch + '·' + s.house.name + '）' : n;
          }).join('、');
          return {
            status: 'fact',
            detail: ctx.dayNight + '：向明 ' + xiang + '；背曜 ' + bei +
              '。依原文分昼夜所宜，只列星情与落宫，不单据一端断定。'
          };
        }
      },
      {
        id: 'starmood-qihou', basis: 'both', aspect: 'starmood', kind: 'fact',
        title: '节气气候寒暖（不以春夏秋冬四字概断）',
        quotes: [
          q('春仍冬令，其气犹寒', '02-3', RAW07),
          q('夏仍春令，其气犹燠', '02-3', RAW07),
          q('秋仍夏令，其气犹热', '02-3', RAW07),
          q('冬仍秋令，其气犹凉', '02-3', RAW07),
          q('惊蛰朔气直“甲”，而变其气为韶', '02-3', RAW07),
          q('白露朔气直“庚”，而变化其气为阴', '02-3', RAW07),
          q('既变化则春分之燠气始得以生物', '02-3', RAW07),
          q('既变化则秋分之凉气，始得以成物', '02-3', RAW07),
          q('秋月之木，气渐凄凉，形渐凋败。初秋之时，火气未除，犹喜水土以相滋。', '02-3', 'kanpan-20', '七政四余理法篇——天官派的论法（续）'),
          q('霜降后不宜水盛，水盛则木漂。寒露节水喜火炎，火炎则木实。', '02-3', 'kanpan-20', '七政四余理法篇——天官派的论法（续）'),
          q('戌月向寒之时', '02-3', 'zheng-24-notes', '九紫注')
        ],
        match: function (ctx) {
          var m = starMood(ctx);
          var c = m && m.climate;
          if (!c) return null;
          return {
            status: 'fact',
            detail: '节气气候：' + c.text +
              '按月支定旺相休囚死，按节气定寒暖喜忌；二者分层合看，不可只凭春夏秋冬四字概断。'
          };
        }
      }
    ];
    seasons.forEach(function (season, i) {
      rules.push({
        id: 'starmood-tianguan-' + slugs[i], basis: 'tropical', aspect: 'starmood', kind: 'fact',
        title: '天官五星·' + season + '令七政四时喜忌',
        quotes: raw03Quotes[season].map(function (t) { return q(t, '03-2', RAW03); }),
        match: seasonMatch(season)
      });
      rules.push({
        id: 'starmood-guolao-' + slugs[i], basis: 'sidereal', aspect: 'starmood', kind: 'fact',
        title: '张果星宗·' + season + '令七政四时喜忌',
        quotes: raw02Quotes[season].map(function (t) { return q(t, '02-3', RAW02); }),
        match: seasonMatch(season)
      });
    });
    return rules;
  }

  // ---------- rules ----------
  var RULES = starmoodRules().concat([
    // ===== 尽三（只取赤道恒星盘；今人课程讲义《木马七政四余课程》第13～14课，非古籍） =====
    {
      id: 'jinsan-method', basis: 'sidereal', aspect: 'jinsan', kind: 'fact',
      title: '尽三入手与三步论宫（赤道恒星盘·今人课程讲义）',
      quotes: [
        q('尽三，顾名思义就是为了说让生克三步而止，而不陷入无尽的生克之圈中', '02-1', DOC_MUMA, '木马七政四余课程·第13课'),
        q('第二步：看命主星所在宫和三方四正', '02-1', DOC_MUMA, '木马七政四余课程·第13课'),
        q('第三步：看月亮所在的宫和三方四正', '02-1', DOC_MUMA, '木马七政四余课程·第13课'),
        q('尽三＝让生克三步而止，不陷入无尽生克之圈', '02-1'),
        q('三步论宫（每一步各看本宫及对宫、三方四正；三方四正同组先近后远，如巳酉丑先巳后丑）', '02-1'),
        q('三度调整（论度）：看命度、命主星所在度、身度，各取同五行四度相通之星', '02-1'),
        q('论宫当论宫、论度当论度，不可混合', '02-1')
      ],
      match: function (ctx) {
        if (!ctx || ctx.zodiacMode !== 'sidereal') return null;
        var js = computeJinsan(ctx);
        if (!js) return null;
        var stTxt = js.steps.map(function (st) {
          return '第' + st.no + '步（' + st.label + '）：' + st.order.map(function (o) {
            var rows = st.rows.filter(function (r) { return r.branch === o.branch; });
            return o.pos + o.branch + (o.houseName ? '·' + o.houseName : '') +
              (o.pos === '本宫' && st.ignored.length ? '（自星' + st.ignored.join('、') + '先忽视）' : '') +
              '：' + (rows.length ? rows.map(function (r) { return r.name + '（' + r.elem + '）'; }).join('、') : '无星');
          }).join('；');
        }).join('；');
        return {
          status: 'fact',
          detail: '尽三专取赤道恒星盘（黄道今宿盘不取；今人课程讲义，非古籍）。' +
            (js.isFemale ? '女命取身度主' : '男命取命度主') + '：' + (js.lordName || '—') + '（' + (js.selfElem || '—') + '）' +
            (js.lordName === '日' || js.lordName === '月' ? '（日月命按日月本性/天气象意取象，仍论气数）' : '') +
            '；月支' + (js.monthBranch || '—') + '，' + js.needReason + '；三步依次为命宫→命主星所在宫→月亮所在宫（每步本宫→对宫→三方，先近后远）。' +
            stTxt + '；' + js.degreeAdj + '。'
        };
      }
    },
    {
      id: 'jinsan-xiji', basis: 'sidereal', aspect: 'jinsan', kind: 'fact',
      title: '尽三定喜忌与用神（气数·生克·护喜制忌）',
      quotes: [
        q('喜忌只在尽三定，月令是所有五行力量的基础', '02-3', DOC_MUMA, '木马七政四余课程·第15课'),
        q('定喜忌：以本命五行为我，先看第一步（第一个星）定基调，后步围绕第一位星「护喜、制忌」：护喜者喜、制忌者喜，伤喜者忌、生忌者忌', '02-1')
      ],
      match: function (ctx) {
        if (!ctx || ctx.zodiacMode !== 'sidereal') return null;
        var js = computeJinsan(ctx);
        if (!js) return null;
        return {
          status: 'fact',
          detail: jinsanSummaryText(js) +
            (js.statusFull && js.statusFull !== js.status ? '；' + js.statusFull : '') +
            '。首星定用神基调，后步按气数、生克与护喜/制忌/伤用/生用迭代定喜忌；用神有无护、成中有损/败、三度调整与神煞合参，属离线初判。尽三喜忌须参与定层次、余奴相犯、神煞取舍、行限与流年。'
        };
      }
    },
    {
      id: 'jinsan-yunu', basis: 'sidereal', aspect: 'jinsan', kind: 'fact',
      title: '余奴相犯（独立原则·犯死不入尽三生克）',
      quotes: [
        q('余奴相犯是独立的原则，我们先要清楚什么是余奴相犯。', '02-1', DOC_MUMA, '木马七政四余课程·第14课'),
        q('论宫的时候三方四正见到就是相见', '02-1', DOC_MUMA, '木马七政四余课程·第14课'),
        q('如果四度相通上还有其他星的话，那么就是无法犯死', '02-1', DOC_MUMA, '木马七政四余课程·第14课'),
        q('如果犯死了就不参与尽三的生克。没有犯死的就要参与尽三的生克。', '02-1', DOC_MUMA, '木马七政四余课程·第14课'),
        q('余奴犯限一般代表挫折。比如走角木度，而气在角或者气在四木之度。', '04-4', DOC_MUMA, '木马七政四余课程·第14课'),
        q('余奴相犯（独立原则）', '02-1'),
        q('犯死则不入尽三生克', '02-1'),
        q('余奴犯限主挫折（限如路，为独立整体，不喜被克被犯）', '02-1')
      ],
      match: function (ctx) {
        if (!ctx || ctx.zodiacMode !== 'sidereal') return null;
        var js = computeJinsan(ctx);
        if (!js) return null;
        return {
          status: 'fact',
          detail: (js.pairs.length ? js.pairs.map(fmtJinsanPair).join('；') : '本盘四组正余星不全，未见余奴相犯') +
            '。余奴相犯为独立原则：火罗、水孛、木气、土计四组；论宫三方四正见即犯、论度同五行四度见即犯；犯死须无第三者在场（含日月），犯死不参与尽三生克、仍有气场并影响层次，犯不尽仍参与生克；先见杀则余奴抗杀为喜，先见余奴则余奴为忌；余奴犯限主挫折（限如路，不喜被克被犯）。'
        };
      }
    },
    // ===== 占断入手必过第一篇：《星学大成》十二宫安命论（按命宫地支取本宫原文；原典） =====
    {
      id: 'anming-zi', basis: 'tropical', aspect: 'ming', kind: 'fact',
      title: '占断入手第一篇·子宫安命论（《星学大成》《星学正脉》）',
      quotes: [
        q('子乃土旺地，命坐此，土为主。', '02-1', DOC_ANMING),
        q('此宫土喜火、罗，又为官星。', '02-1', DOC_ANMING),
        q('子宫安命诚为土，其取用者卯上火。', '02-1', DOC_ANMING2),
        q('子于七政属土', '02-1', DOC_ANMING2)
      ],
      match: function (ctx) {
        if (ctx.lifeBranch !== '子') return null;
        return {
          status: 'fact',
          detail: '命宫临子：占断入手必过第一篇先读〈子宫安命论〉——子乃土旺地，以土为主；此宫土喜火、罗，又为官星；女虚二宿昼夜以土论，危度夜生从月取用（依弦望）。《星学正脉》补：子宫安命诚为土，其取用者卯上火（火为命母又为官，罗睺为次母）；子于七政属土，水土交会，不论四时皆喜火罗，木炁临之则克其本性。'
        };
      }
    },
    {
      id: 'anming-chou', basis: 'tropical', aspect: 'ming', kind: 'fact',
      title: '占断入手第一篇·丑宫安命论（《星学大成》《星学正脉》）',
      quotes: [
        q('丑与子合，故以土为主。虽主相同，然取用体局与子宫别。', '02-1', DOC_ANMING),
        q('所忌者太阳、木、气；所喜者金、火、罗。', '02-1', DOC_ANMING),
        q('丑宫亦是土之宫，取用瓶中又不同。', '02-1', DOC_ANMING2),
        q('丑于七政属土，而五行亦属土', '02-1', DOC_ANMING2)
      ],
      match: function (ctx) {
        if (ctx.lifeBranch !== '丑') return null;
        return {
          status: 'fact',
          detail: '命宫临丑：占断入手必过第一篇先读〈丑宫命〉——丑与子合，以土为主；所忌者太阳、木、气，所喜者金、火、罗。《星学正脉》补：丑宫亦是土之宫，取用与子不同——丑于七政属土、五行亦属土，其土厚实；最忌木炁、太阳，最重金，喜火罗。'
        };
      }
    },
    {
      id: 'anming-yin', basis: 'tropical', aspect: 'ming', kind: 'fact',
      title: '占断入手第一篇·寅宫安命论（《星学大成》《星学正脉》）',
      quotes: [
        q('寅宫属木，独阳不生木。', '02-1', DOC_ANMING),
        q('水为官星，昼夜有用。', '02-1', DOC_ANMING),
        q('寅宫真是临官木，纯以水星为官禄。', '02-1', DOC_ANMING2),
        q('寅为三阳交泰之地', '02-1', DOC_ANMING2)
      ],
      match: function (ctx) {
        if (ctx.lifeBranch !== '寅') return null;
        return {
          status: 'fact',
          detail: '命宫临寅：占断入手必过第一篇先读〈寅宫命〉——寅宫属木，独阳不生木；金为忌害，水为官星，昼夜有用。《星学正脉》补：寅宫真是临官木，纯以水星为官禄；寅为三阳交泰之地，时值初春，水星居之赖以滋扶，最重水星，金为忌害。'
        };
      }
    },
    {
      id: 'anming-mao', basis: 'tropical', aspect: 'ming', kind: 'fact',
      title: '占断入手第一篇·卯宫安命论（《星学大成》《星学正脉》）',
      quotes: [
        q('卯与戌合，故为火命。', '02-1', DOC_ANMING),
        q('以太阳为官主，以水为忌难。', '02-1', DOC_ANMING),
        q('卯宫乃是火根源，命母当为木气论。', '02-1', DOC_ANMING2),
        q('卯于七政属火', '02-1', DOC_ANMING2)
      ],
      match: function (ctx) {
        if (ctx.lifeBranch !== '卯') return null;
        return {
          status: 'fact',
          detail: '命宫临卯：占断入手必过第一篇先读〈卯宫命〉——卯与戌合，故为火命；以太阳为官主，以水为忌难。《星学正脉》补：卯宫乃是火根源，命母当为木气论；卯于七政属火，独有此宫无福德，官星却是太阳尊，多以木气为功用，水孛相逢为忌。'
        };
      }
    },
    {
      id: 'anming-chen', basis: 'tropical', aspect: 'ming', kind: 'fact',
      title: '占断入手第一篇·辰宫安命论（《星学大成》《星学正脉》）',
      quotes: [
        q('辰与酉合，金为主。', '02-1', DOC_ANMING),
        q('此宫立命，以太阴为官禄主，以火、土为田财主，昼生，以土、水、木为三限主。', '02-1', DOC_ANMING),
        q('唯有辰宫观日月，便将官福分明说。', '02-1', DOC_ANMING2),
        q('辰于七政属金，而于五行原属土', '02-1', DOC_ANMING2)
      ],
      match: function (ctx) {
        if (ctx.lifeBranch !== '辰') return null;
        return {
          status: 'fact',
          detail: '命宫临辰：占断入手必过第一篇先读〈辰宫命〉——辰与酉合，金为主；此宫立命，以太阴为官禄主，以火、土为田财主。《星学正脉》补：唯有辰宫观日月，便将官福分明说；辰于七政属金而五行原属土，辰与酉合、金得气而有力；土计虽然是母星，最怕单行逢水孛；火临辰位春夏则忌、秋冬反喜。'
        };
      }
    },
    {
      id: 'anming-si', basis: 'tropical', aspect: 'ming', kind: 'fact',
      title: '占断入手第一篇·巳宫安命论（《星学大成》《星学正脉》）',
      quotes: [
        q('巳宫属水，此宫安命，谓之诸不入局，亦谓之借局。', '02-1', DOC_ANMING),
        q('以火为难，以土为忌。', '02-1', DOC_ANMING),
        q('巳宫安命何处观，水为宫主水为官。', '02-1', DOC_ANMING2),
        q('巳于七政属水，但居火地', '02-1', DOC_ANMING2)
      ],
      match: function (ctx) {
        if (ctx.lifeBranch !== '巳') return null;
        return {
          status: 'fact',
          detail: '命宫临巳：占断入手必过第一篇先读〈巳宫命〉——巳宫属水，此宫安命谓之诸不入局，亦谓之借局；以火为难，以土为忌。《星学正脉》补：巳宫安命何处观，水为宫主水为官，便看太阴何处泊，最于福德有相关；巳于七政属水但居火地，三方四正喜安静、不喜冲击。'
        };
      }
    },
    {
      id: 'anming-wu', basis: 'tropical', aspect: 'ming', kind: 'fact',
      title: '占断入手第一篇·午宫安命论（《星学大成》《星学正脉》）',
      quotes: [
        q('午为离明之地，四正之宫。', '02-1', DOC_ANMING),
        q('以日为主，金、水为官福，财帛以木为难。', '02-1', DOC_ANMING),
        q('午宫偏爱逢金水，金水正是为官福。', '02-1', DOC_ANMING2),
        q('午为阳旺之方', '02-1', DOC_ANMING2)
      ],
      match: function (ctx) {
        if (ctx.lifeBranch !== '午') return null;
        return {
          status: 'fact',
          detail: '命宫临午：占断入手必过第一篇先读〈午宫命〉——午为离明之地，四正之宫；以日为主，金、水为官福，财帛以木为难。《星学正脉》补：午宫偏爱逢金水，金水正是为官福；午为阳旺之方、正南之位，体最尊贵，春夏最喜土计，秋冬亦喜火罗，金水四时皆喜。'
        };
      }
    },
    {
      id: 'anming-wei', basis: 'tropical', aspect: 'ming', kind: 'fact',
      title: '占断入手第一篇·未宫安命论（《星学大成》《星学正脉》）',
      quotes: [
        q('巨蟹属太阴，命坐于此，乃四墓之地。', '02-1', DOC_ANMING),
        q('火为官星，金为福德，太阳为财，土为难星，月为金、火，皆同功一体，夜生用之。', '02-1', DOC_ANMING),
        q('未宫端的属太阴，此宫最喜火与金。', '02-1', DOC_ANMING2),
        q('午与未合，阴阳相配，日月并悬', '02-1', DOC_ANMING2)
      ],
      match: function (ctx) {
        if (ctx.lifeBranch !== '未') return null;
        return {
          status: 'fact',
          detail: '命宫临未：占断入手必过第一篇先读〈未宫论〉——巨蟹属太阴，命坐于此，乃四墓之地；所重者太阴乃身主，火为官星，金为福德，太阳为财，土为难星。《星学正脉》补：未宫端的属太阴，此宫最喜火与金，土计凶神不可侵；午与未合，阴阳相配，日月并悬，春夏喜金水相涵、秋冬喜火罗相助。'
        };
      }
    },
    {
      id: 'anming-shen', basis: 'tropical', aspect: 'ming', kind: 'fact',
      title: '占断入手第一篇·申宫安命论（《星学大成》《星学正脉》）',
      quotes: [
        q('申乃水垣，以水为先。', '02-1', DOC_ANMING),
        q('以木为官星，以月为财帛，以水为田宅，以火为福德，以土为难。', '02-1', DOC_ANMING),
        q('申宫阴阳分水局，此宫最喜火与木。', '02-1', DOC_ANMING2),
        q('申宫之水与巳宫异', '02-1', DOC_ANMING2)
      ],
      match: function (ctx) {
        if (ctx.lifeBranch !== '申') return null;
        return {
          status: 'fact',
          detail: '命宫临申：占断入手必过第一篇先读〈申宫命〉——申乃水垣，以水为先；以木为官星，以月为财帛，以水为田宅，以火为福德，以土为难。《星学正脉》补：申宫阴阳分水局，此宫最喜火与木，土计分明是我仇；申宫之水与巳宫异，为通根长生之水，土不能胜、木不能泄。'
        };
      }
    },
    {
      id: 'anming-you', basis: 'tropical', aspect: 'ming', kind: 'fact',
      title: '占断入手第一篇·酉宫安命论（《星学大成》《星学正脉》）',
      quotes: [
        q('酉宫坐命，以反吟为体。', '02-1', DOC_ANMING),
        q('立命忌火、罗，喜土、计。', '02-1', DOC_ANMING),
        q('酉宫取号是金牛，四正相加最隐幽。', '02-1', DOC_ANMING2),
        q('酉宫居正西之位，金气大旺', '02-1', DOC_ANMING2)
      ],
      match: function (ctx) {
        if (ctx.lifeBranch !== '酉') return null;
        return {
          status: 'fact',
          detail: '命宫临酉：占断入手必过第一篇先读〈酉宫命〉——酉宫坐命，以反吟为体；立命忌火、罗，喜土、计。《星学正脉》补：酉宫取号是金牛，四正相加最隐幽；酉宫居正西之位，金气大旺，较辰宫之金更纯，土计母星好明健，水清又是田财主。'
        };
      }
    },
    {
      id: 'anming-xu', basis: 'tropical', aspect: 'ming', kind: 'fact',
      title: '占断入手第一篇·戌宫安命论（《星学大成》《星学正脉》）',
      quotes: [
        q('戍以火为主，以六合为体。', '02-1', DOC_ANMING),
        q('戌宫以日、木、土为三限，以土为官主，金、月为田、财星。', '02-1', DOC_ANMING),
        q('戌宫安命火之库，木炁母星喜相遇。', '02-1', DOC_ANMING2),
        q('戌为丙火墓库', '02-1', DOC_ANMING2)
      ],
      match: function (ctx) {
        if (ctx.lifeBranch !== '戌') return null;
        return {
          status: 'fact',
          detail: '命宫临戌：占断入手必过第一篇先读〈戌宫命〉——戍以火为主，以六合为体；以日、木、土为三限，以土为官主，金、月为田、财星。《星学正脉》补：戌宫安命火之库，木炁母星喜相遇；戌为丙火墓库，土金混杂之地，最切者土（官福俱为土），水孛临之少年夭折多灾苦。'
        };
      }
    },
    {
      id: 'anming-hai', basis: 'tropical', aspect: 'ming', kind: 'fact',
      title: '占断入手第一篇·亥宫安命论（《星学大成》《星学正脉》）',
      quotes: [
        q('亥以木为主，此宫以三合为体，故满盘上下，皆三合局。', '02-1', DOC_ANMING),
        q('以水、火为田、财，木为官禄，以金为难。', '02-1', DOC_ANMING),
        q('亥宫为木号双鱼，却于辰上默喜扶。', '02-1', DOC_ANMING2),
        q('亥为甲木长生之地', '02-1', DOC_ANMING2)
      ],
      match: function (ctx) {
        if (ctx.lifeBranch !== '亥') return null;
        return {
          status: 'fact',
          detail: '命宫临亥：占断入手必过第一篇先读〈亥宫命〉——亥以木为主，此宫以三合为体；以木为官禄，以金为难。《星学正脉》补：亥宫为木号双鱼，却于辰上默喜扶；亥为甲木长生之地，寅亥合，金居之不能克制，木到亥宫为归垣乘旺，水孛滋长。'
        };
      }
    },
    {
      id: 'ming-tu-moon-tongchan', basis: 'sidereal', aspect: 'ming', kind: 'direct', title: '土月同躔吉凶辨（今人文章，非古籍）',
      quotes: [
        q('若太阴属水，则不喜土月同躔', '02-1', DOC_ZHANGGUO),
        q('土月合照居于戌，命中相值贵儿郎', '02-1', DOC_ZHANGGUO),
        q('酉为身宫之主，得土之生为有情。与常论夜月怕土计之论有违。', '02-1', DOC_TUYUE),
        q('但相关之论也有。“四金，或辰酉为命，土月共躔尤佳”', '02-1', DOC_TUYUE),
        q('然土为八杀，迁移退行，与月有情，母子先零仃被凶人劫去，后显。然后复姓，与母同居。', '02-1', DOC_TUYUE)
      ],
      match: function (ctx) {
        var moon = getStar(ctx, '月');
        if (!moon) return null;
        var hit = ['土', '计'].filter(function (n) {
          var p = getStar(ctx, n);
          return p && p.name !== moon.name && sameHouseStar(p, moon);
        });
        if (!hit.length) return null;
        var mx = parseXiuSeg(moon.xiu);
        var sameDeg = hit.filter(function (n) {
          var p = getStar(ctx, n);
          return sameXiuDegree(mx, parseXiuSeg(p.xiu));
        });
        var mb = moon.house.branch;
        var isJin = (mb === '辰' || mb === '酉');
        var isXu = (mb === '戌');
        var isLife = (ctx.lifeBranch === mb);
        var isSelf = (ctx.selfBranch === mb);
        var shi = hit.indexOf('土') >= 0;
        return {
          status: sameDeg.length ? 'match' : 'partial',
          detail: '月落' + esc(fmtHouse(moon.house)) + '（宿度 ' + esc(moon.xiu || '—') + '），与' + esc(hit.join('、')) +
            '同宫' + (sameDeg.length ? '，且与' + esc(sameDeg.join('、')) + '同宿同度' : '，未同宿同度') + '；' +
            (ctx.isDay ? '昼生' : '夜生') + '；' +
            (isLife ? '此宫为命宫' : (isSelf ? '此宫为身宫' : '此宫非命宫亦非身宫')) + '；' +
            (isJin ? '宫支属辰酉金宫（金生水可通关）' : (isXu ? '宫支为戌（原文有土月合照居于戌之吉句）' : '宫支非辰酉戌')) + '。' +
            '今人文章《土月同躔吉？凶？之论》（非古籍，转引《张果星宗》第 71 条）辨：常论夜月怕土计、太阴属水不喜土月同躔，但须分昼夜、命身宫是否辰酉金宫（或戌）、土月有情无情、恩杀喜忌与制化救应——' +
            '如酉为身宫之主得土之生为有情、辰酉为命土月共躔尤佳、土为八杀而迁移退行与月有情、日在卯太阳门户水护阳光等，皆反例救应；' +
            (isJin || isSelf ? '本盘宫支/身宫见上述救应条件之一。' : '') +
            '故不可见土月同宫即概断凶，亦不可概断吉；' +
            (shi ? '原文命例「土为八杀，迁移退行，与月有情，母子先零仃被凶人劫去，后显。然后复姓，与母同居」只作条件式教学示例。' : '') +
            '命例仅教学示例，不作确定性宿命断言（今人文章，非古籍）。'
        };
      }
    },
    // ===== 命格总论 =====
    {
      id: 'ming-method', basis: 'sidereal', aspect: 'ming', kind: 'fact', title: '立命三主',
      quotes: [
        q('先看立命何宫、命宫何度，定命宫主与命度主；再看身主（月）落宫度', '02-1'),
        q('先观主曜（命度主也），次察身星（月泊处也），当以二十八宿为本，十一曜为用；尊莫尊乎日月，美莫美于官福；贵贱定格，贫富论财，贤愚识其高卑，寿夭究其元气。', '02-5')
      ],
      match: function (ctx) {
        var moon = getStar(ctx, '月');
        return {
          status: 'fact',
          detail: '命宫 ' + esc(fmtHouse(ctx.lifeHouse)) + '，命宫主 ' + esc(ctx.lifeLord || '—') +
            '；命度 ' + esc(fmtXiu(ctx.lifeXiu) || '—') + '，命度主 ' + esc(ctx.lifeDegreeLord || '—') +
            '；身宫 ' + esc(fmtHouse(ctx.selfHouse)) + '，身度 ' + esc(fmtXiu(ctx.selfXiu) || '—') +
            '，身度主 ' + esc(ctx.selfDegreeLord || '—') + '；身主月' + (moon ? '落' + esc(moon.house.branch + '·' + moon.house.name) : '—') + '。'
        };
      }
    },
    {
      id: 'ming-huaguan', basis: 'tropical', aspect: 'ming', kind: 'direct', title: '命主化官',
      quotes: [
        q('命主化官，位高极品', '03-4'),
        q('命主化财官印为美', '03-4')
      ],
      match: function (ctx) {
        var b = tianGuanBafa(ctx);
        if (!b || !b.mingzhuHuaGuan || !ctx.tianGuanStar) return null;
        var tg = ctx.tianGuanStar;
        return {
          status: 'match',
          detail: '年干' + esc(ctx.yearGan) + '，正官所化为' + esc(tg.name) + '（天官）；命度主亦为' +
            esc(ctx.lifeDegreeLord) + '，故为“命主化官”。天官落' + esc(fmtHouse(tg.house)) +
            '。原文尚以“天官最喜居强坐实”为喜（见盘面核对），须两存并观。'
        };
      }
    },
    {
      id: 'ming-tianguan-place', basis: 'tropical', aspect: 'ming', kind: 'fact', title: '天官位置与喜忌',
      quotes: [
        q('天官最喜居强坐实，回合命主身主，及官禄、福德、太阳诸星，喜逢生官，怕见伤官', '03-4'),
        q('天官秉令，身居九鼎；天官贯日，食禄丰隆；官命互躔，魁元早夺', '03-1')
      ],
      match: function (ctx) {
        var tg = ctx.tianGuanStar;
        if (!tg) return null;
        var strongSolid = tg.house && tg.house.strength === '强' && tg.house.state === '实';
        return {
          status: 'fact',
          detail: '天官为' + esc(tg.name) + '，' + esc(fmtPlanet(tg)) + '，宫神煞：' +
            esc(shenshaText(tg.house, 8)) + '。是否“居强坐实”：' + (strongSolid ? '是' : '否') +
            '（本盘' + esc(fmtHouse(tg.house)) + '）。此条只列原文所喜与盘面位置，不作吉凶断定。'
        };
      }
    },
    {
      id: 'ming-bafa', basis: 'tropical', aspect: 'ming', kind: 'fact', title: '天官八法核对',
      quotes: [
        q('守于命宫（如命立寅宫，天官亦在寅）', '03-3'),
        q('天官与命主对宫对度', '03-3'),
        q('三方吊照（如命立午宫，天官在寅戌）', '03-3'),
        q('天官泊在四柱是位（八字地支填实，或流年大运泊此则应）', '03-3'),
        q('命主与天官通在一经（同经）', '03-3')
      ],
      match: function (ctx) {
        var b = tianGuanBafa(ctx);
        if (!b) return null;
        return {
          status: 'fact',
          detail: '守：' + (b.shou ? '是' : '否') + '（天官在' + (b.branch || '—') + '，命宫在' + (ctx.lifeBranch || '—') + '）；' +
            '冲（对宫对度）：' + (b.chong ? '是' : '否') +
            (b.chong ? '（' + (b.chongDeg ? '对宫对度' : '对宫未对度') + '，黄经差 ' +
              (b.chongDiff != null ? b.chongDiff.toFixed(2) + '°' : '—') + '）' : '') +
            '；钓（三方）：' + (b.diao ? '是' : '否') + '；填（四柱地支）：' + (b.tian ? '是' : '否') +
            '（四柱地支 ' + ctx.pillarBranches.join('') + '）' +
            '；经（命度宿与天官宿五行同）：' + (b.jing ? '是' : '否') +
            '（命度 ' + (fmtXiu(ctx.lifeXiu) || '—') + '，天官所躔 ' + (fmtXiu(b.xiu) || '—') + '）' +
            '；贯（命度主星与天官同经）：' + (b.guan ? '是' : '否') +
            '（命度主' + (ctx.lifeDegreeStar ? ctx.lifeDegreeStar.name : '—') + '所躔 ' +
            (fmtXiu(b.degStarXiu) || '—') + '，天官所躔 ' + (fmtXiu(b.xiu) || '—') +
            (b.mingzhuHuaGuan ? '；命度主即天官，同星同经' : '') + '）' +
            '；串（同宫同宿同度）：' + (b.chuan ? '是' : '否') +
            '（天官 ' + (b.branch || '—') + '·' + (b.xiu.name || '—') +
            (b.xiu.deg != null ? b.xiu.deg + '度' : '') + '，命宫 ' + (ctx.lifeBranch || '—') +
            '·' + (ctx.lifeXiu.name || '—') + (ctx.lifeXiu.deg != null ? ctx.lifeXiu.deg + '度' : '') + '）' +
            '；同宿：' + (b.tongXiu ? '是' : '否') + '；命主化官：' + (b.mingzhuHuaGuan ? '是' : '否') +
            '。络（量天尺“每一宫一度通十二度”）盘面数据未含量天尺映射，本页标“数据未载”不推断；其余诸法均已逐项列出。'
        };
      }
    },
    {
      id: 'ming-yongxing', basis: 'sidereal', aspect: 'ming', kind: 'derived', title: '用星（命度主）受损伤',
      quotes: [
        q('用星为宫度之主而受损伤，则格破', '02-7')
      ],
      match: function (ctx) {
        var ds = ctx.lifeDegreeStar;
        if (!ds) return null;
        var pr = starStrengthProfile(ctx, ds.name);
        if (!pr) return null;
        var damage = [];
        if (pr.empty) damage.push(pr.houseState === '虚' ? '落虚宫' : '见空亡');
        if (pr.attackers.length && !pr.helpers.length) damage.push('同宫受克无援（' + pr.attackers.join('、') + '）');
        if (pr.degControl) damage.push('宿度受制（度克星）');
        else if (pr.degDrain) damage.push('宿度泄气（星生度）');
        if (pr.mood === '囚' || pr.mood === '死') damage.push('失时（' + pr.mood + '）');
        var base = '命度主' + esc(ds.name) + '为用星，' + esc(strengthProfileText(pr)) + '。';
        if (!damage.length) {
          if (pr.houseStrength === '弱' && pr.houseState === '实' && !pr.empty) {
            return {
              status: 'partial',
              detail: base + '居弱宫但坐实不空，且未见受克无援、失时；按《论强弱》“弱宫坐实，难谓之弱”，只作“用星临弱，为福不力”而减力，不即按“受损伤则格破”论。'
            };
          }
          return null;
        }
        return {
          status: (pr.empty || (pr.attackers.length && !pr.helpers.length)) ? 'match' : 'partial',
          detail: base + '见' + esc(damage.join('、')) + '。原文以“用星为宫度之主而受损伤，则格破”为言；“受损伤”未细列标准，本页按落空、受克无援、宿度受制泄气、失时等盘面信号核对，尚须合全盘。'
        };
      }
    },
    {
      id: 'ming-siyu', basis: 'sidereal', aspect: 'ming', kind: 'direct', title: '四余与三主共躔',
      quotes: [
        q('四余者，五星之奴，不宜与身主、度主及命主共躔', '02-2')
      ],
      match: function (ctx) {
        var targets = [ctx.lifeLordStar, ctx.lifeDegreeStar, ctx.bodyLordStar].filter(Boolean);
        var hit = [];
        ['计', '罗', '炁', '孛'].forEach(function (n) {
          var p = getStar(ctx, n);
          if (!p) return;
          for (var i = 0; i < targets.length; i++) {
            if (p.name !== targets[i].name && sameHouseStar(p, targets[i])) {
              hit.push(p.name + '与' + targets[i].name + '同在' + p.house.branch + '·' + p.house.name);
            }
          }
        });
        if (!hit.length) return null;
        return { status: 'match', detail: hit.join('；') + '。' };
      }
    },
    {
      id: 'ming-strong-weak', basis: 'both', aspect: 'ming', kind: 'fact', title: '强宫与弱宫（宫位层）',
      quotes: [
        q('强宫者谓，命宫、官禄、田宅、妻妾、男女、福德、财帛', '02-4', DOC_ZHANGGUO),
        q('弱宫者谓，兄弟、奴仆、疾厄、相貌、迁移', '02-4', DOC_ZHANGGUO),
        q('临弱宫者衰', '02-4', DOC_ZHANGGUO),
        q('如奴宫原是禄马、贵人、长生、帝旺、殿驾、崇勋之地，皆不可以奴仆论', '02-4', 'kanpan-05', DOC_KANPAN_NUPU),
        q('命盘十二宫以出生年、月、日、时四支填入者为实宫', '04-1')
      ],
      match: function (ctx) {
        var solid = [], weak = [];
        ctx.houseList.forEach(function (h) {
          if (h.state === '实') solid.push(h.branch + h.name);
          if (h.state === '虚') weak.push(h.branch + h.name);
        });
        var byPillar = [];
        ctx.pillarBranches.forEach(function (b) {
          var h = ctx.housesByBranch[b];
          if (h) byPillar.push(b + h.name);
        });
        var nu = getHouse(ctx, '奴仆');
        var nuTxt = '';
        if (nu) {
          var ji = shenshaMatches(nu, NU_JI_NAMES);
          var xiong = shenshaMatches(nu, NU_XIONG_NAMES);
          nuTxt = '奴仆宫' + fmtHouse(nu) + '，守星 ' + ((nu.planets || []).join('、') || '无') +
            '，宫主 ' + (nu.element || '—') + '，神煞 ' + shenshaText(nu, 8) +
            '；宫带吉神类：' + (ji.join('、') || '未见') +
            (ji.length ? '（按〈论奴仆〉“皆不可以奴仆论”）' : '') +
            (xiong.length ? '；凶煞类：' + xiong.join('、') : '') + '。';
        }
        return {
          status: 'fact',
          detail: '人事宫强弱：强宫＝命、官、田、妻、男、福、财；弱宫＝兄、奴、疾、相、迁（迁移近强）。命宫属强宫。' + nuTxt +
            '四柱地支 ' + ctx.pillarBranches.join('') + '。四柱地支所填宫位：' +
            (byPillar.join('、') || '无') + '。盘面标实：' +
            (solid.join('、') || '无') + '；标虚：' + (weak.join('、') || '无') +
            '。宫位强弱只定落宫层次，星体强弱须另看入垣、升殿、宿度同气得度、得时失令、泄气受制、虚实与同宫生克（见下条）。'
        };
      }
    },
    {
      id: 'ming-strength-layers', basis: 'both', aspect: 'ming', kind: 'fact', title: '星体强弱分层（宫位·星体·虚实·生克）',
      quotes: [
        q('宫主者谓，子丑宫土、寅亥宫木、卯戌宫火、辰酉宫金、巳申宫', '02-4', DOC_ZHANGGUO),
        q('木临寅亥是真垣，精神百倍（木居寅亥）', '02-3', DOC_ZHANGGUO),
        q('木星为岁德之首，司春令，旺于春，镇寅亥二宫', '02-3', DOC_TIANGUAN),
        q('凡得用之星喜临强宫，杀难之星，宜居弱地，用星临弱，为福不力', '02-4', 'kanpan-30', DOC_KANPAN_QIANGRUO),
        q('如强宫落空，难谓之强，弱宫坐实，难谓之弱', '02-4', 'kanpan-30', DOC_KANPAN_QIANGRUO),
        q('以经宿言之，则升殿入垣为强，失度受制为弱', '02-4', 'kanpan-30', DOC_KANPAN_QIANGRUO),
        q('以纬星言之，则逢生有救为强，受克无援为弱', '02-4', 'kanpan-30', DOC_KANPAN_QIANGRUO),
        q('房虚昴星以日火为主，心危毕张以月水为主', '06-3'),
        q('命主在生命主的度上.如火命在木度上', '02-4', 'kanpan-19', '七政四余理法篇——天官派的论法'),
        q('土躔牛宿，归垣而泄气。木躔斗宿，升殿而退行。皆得失相半。', '02-4', 'kanpan-29', '七政四余技法篇——《星盘集论》完整版'),
        q('凡恩用星，躔于受克之度者。为福为祸，俱减力量。', '02-4', 'kanpan-29', '七政四余技法篇——《星盘集论》完整版'),
        q('得时令，就是月令为主。如寅卯月，木得时令，木星最旺', '01-3', 'kanpan-30', DOC_KANPAN_QIANGRUO)
      ],
      match: function (ctx) {
        var parts = [];
        STAR_ORDER.forEach(function (n) {
          var pr = starStrengthProfile(ctx, n);
          if (pr) parts.push(strengthProfileText(pr));
        });
        var extra = '';
        var nu = getHouse(ctx, '奴仆');
        if (nu) {
          (nu.planets || []).forEach(function (n) {
            var pr = starStrengthProfile(ctx, n);
            if (!pr) return;
            if (n === '木') {
              extra += '奴宫木星：木本垣在寅亥，' + pr.branch + (pr.home ? '为木本垣（入垣真垣）' : '非木垣') + '；' +
                strengthProfileText(pr) + '。';
            }
          });
        }
        return {
          status: 'fact',
          detail: '强弱分层合看：①宫位层——强宫命官田妻男福财，弱宫兄奴疾相迁，奴仆宫属弱宫，但“强宫落空难谓之强，弱宫坐实难谓之弱”；' +
            '②星体层——得时得令、入垣（木寅亥、火卯戌、土子丑、金辰酉、水申巳、日午、月未）、升殿（躔本宿，如角斗奎井木、尾室觜翼火、房虚昴星日、心危毕张月）、宿度同气（日度作火、月度作水，如火在日度、水在月度、日火互躔）与得度（度生星，如火命在木度）为强，失时失令、泄气（星生度，如土躔牛宿）、受制（度克星）为弱；' +
            '③生克层——同宫逢生有救为强，受克无援为弱；④神煞化曜——奴宫原带禄马、贵人、长生、帝旺、殿驾、崇勋类吉神者不可以奴仆论。' +
            '本盘十一曜：' + (parts.join('；') || '—') + '。' + extra +
            '注：寅卯月木得时令是月令得时，不是寅卯宫入垣；不可混。'
        };
      }
    },
    {
      id: 'ming-ruyuan-shengdian', basis: 'both', aspect: 'ming', kind: 'derived',
      title: '经宿得强（入垣·升殿·宿度同气·得度）',
      quotes: [
        q('以经宿言之，则升殿入垣为强，失度受制为弱', '02-4', 'kanpan-30', DOC_KANPAN_QIANGRUO),
        q('房虚昴星以日火为主，心危毕张以月水为主', '06-3'),
        q('命主在生命主的度上.如火命在木度上', '02-4', 'kanpan-19', '七政四余理法篇——天官派的论法'),
        q('木临寅亥是真垣，精神百倍（木居寅亥）', '02-3', DOC_ZHANGGUO),
        q('凡命中有用之星，不但主星不宜伤克，即用星之本殿本垣，俱不宜有星来克。', '02-4', 'kanpan-29', '七政四余技法篇——《星盘集论》完整版'),
        q('星辰有退而升殿入垣者，皆谓有情，反作吉论。', '02-4', 'kanpan-29', '七政四余技法篇——《星盘集论》完整版')
      ],
      match: function (ctx) {
        var hits = [];
        STAR_ORDER.forEach(function (n) {
          var pr = starStrengthProfile(ctx, n);
          if (!pr) return;
          if (!pr.home && !pr.dian && !pr.degSame && !pr.degGen) return;
          var roles = [];
          if (ctx.lifeDegreeLord === n) roles.push('命度主（用星）');
          if (ctx.lifeLord === n) roles.push('命宫主');
          if (n === '月') roles.push('身主');
          if (ctx.selfDegreeLord === n) roles.push('身度主');
          if (ctx.tianGuanStarName === n) roles.push('天官');
          hits.push({ pr: pr, roles: roles });
        });
        if (!hits.length) return null;
        var core = hits.some(function (h) { return h.roles.length > 0; });
        var rows = hits.map(function (h) {
          var pr = h.pr;
          var marks = [];
          if (pr.home) marks.push('入垣');
          if (pr.dian) marks.push('升殿');
          else if (pr.degSame) marks.push((pr.xiuElem === '日' || pr.name === '日') ? '同气（日火）' : ((pr.xiuElem === '月' || pr.name === '月') ? '同气（月水）' : '同气'));
          if (pr.degGen) marks.push('得度');
          var mark = marks.join('兼');
          return mark + '·' + strengthProfileText(pr, true) +
            (h.roles.length ? '〔' + h.roles.join('、') + '〕' : '');
        });
        return {
          status: core ? 'match' : 'partial',
          detail: '本盘经宿得强（入垣、升殿、宿度同气、得度）：' + rows.join('；') +
            '。按“升殿入垣为强”及宿度同气、度生星得度为经宿得强之象；仍须依强弱分层全项合看（落空、受克无援、得时失令、泄气受制与虚实），不可因一时得气而忽略落空受克。' +
            (core ? '命度主/命宫主/身主/身度主/天官得经宿之强，为命身用星得强之重点。' :
              '此盘经宿得强不属命身主用星，只作旁参。')
        };
      }
    },
    {
      id: 'ming-zhu-nu', basis: 'sidereal', aspect: 'ming', kind: 'derived', title: '奴宫与主弱奴强',
      quotes: [
        q('如奴宫原是禄马、贵人、长生、帝旺、殿驾、崇勋之地，皆不可以奴仆论', '02-4', 'kanpan-05', DOC_KANPAN_NUPU),
        q('本星坐于强旺之地，更加吉星生之，必主奴仆丰盛；若主星弱奴星强，反被奴欺', '02-4', 'kanpan-05', DOC_KANPAN_NUPU),
        q('主弱奴强，奴婢有侵凌之患', '02-4', DOC_ZHANGGUO),
        q('大抵以身命高强为上也', '02-4', 'kanpan-05', DOC_KANPAN_NUPU)
      ],
      match: function (ctx) {
        var nu = getHouse(ctx, '奴仆');
        if (!nu || !nu.element) return null;
        var nuStar = starStrengthProfile(ctx, nu.element);
        if (!nuStar) return null;
        var names = [];
        [ctx.lifeLord, ctx.lifeDegreeLord, '月', ctx.selfDegreeLord].forEach(function (n) {
          if (n && names.indexOf(n) < 0) names.push(n);
        });
        var mains = names.map(function (n) { return starStrengthProfile(ctx, n); }).filter(Boolean);
        if (!mains.length) return null;
        var maxMain = -99;
        mains.forEach(function (pr) { if (pr.score > maxMain) maxMain = pr.score; });
        if (!(nuStar.score > maxMain && nuStar.score >= 2)) return null;
        var ji = shenshaMatches(nu, NU_JI_NAMES);
        var detail = '奴星（奴仆宫主' + esc(nu.element) + '）' + esc(strengthProfileText(nuStar)) +
          '；命身主星：' + mains.map(function (pr) { return pr.name + '·' + pr.tendency; }).join('、') +
          '。奴星综合强于命身主星，按原文属“主弱奴强”之象' +
          (ji.length ? '；但奴宫带吉神类' + esc(ji.join('、')) + '，原文又谓“皆不可以奴仆论”，须两存不偏断' : '') +
          '。原文亦云“大抵以身命高强为上也”，本页只列盘面强弱对照，不作确定性断语。';
        return { status: ji.length ? 'partial' : 'match', detail: detail };
      }
    },

    // ===== 父母 =====
    {
      id: 'parents-fact', basis: 'sidereal', aspect: 'parents', kind: 'fact', title: '日月与田宅',
      quotes: [
        q('田宅为父母之宫，日月为父母之象，故论父母须合田宅日月而论之', '07-1'),
        q('日为父，月为母', '04-4')
      ],
      match: function (ctx) {
        var sun = getStar(ctx, '日'), moon = getStar(ctx, '月'), td = getHouse(ctx, '田宅');
        return {
          status: 'fact',
          detail: '日（父）' + esc(fmtPlanet(sun)) + '；月（母）' + esc(fmtPlanet(moon)) +
            '；田宅宫' + esc(fmtHouse(td)) + (td ? '，守星 ' + esc((td.planets || []).join('、') || '无') +
            '，宫主 ' + esc(td.element || '—') + '，神煞 ' + esc(shenshaText(td, 8)) : '') + '。'
        };
      }
    },
    {
      id: 'parents-night-moon', basis: 'sidereal', aspect: 'parents', kind: 'direct', title: '夜生月居阴',
      quotes: [
        q('夜生最喜月居阴，阳宫阳度母先亡', '04-4')
      ],
      match: function (ctx) {
        var moon = getStar(ctx, '月');
        if (ctx.isDay || !moon || !isYinBranch(moon.house.branch)) return null;
        return {
          status: 'partial',
          detail: '本盘夜生，月落' + esc(moon.house.branch) + '（阴支）。原文合言“阴宫阴度”，本页只核宫支属阴；度之阴阳未在盘面单列，故标部分合。'
        };
      }
    },
    {
      id: 'parents-moon-tu', basis: 'tropical', aspect: 'parents', kind: 'direct', title: '月为母值土计（天官五星）',
      quotes: [
        q('月为母，值土计又愁生母之不寿', '07-1')
      ],
      match: function (ctx) {
        var moon = getStar(ctx, '月');
        if (!moon) return null;
        var hit = ['土', '计'].filter(function (n) {
          var p = getStar(ctx, n);
          return p && p.name !== moon.name && sameHouseStar(p, moon);
        });
        if (!hit.length) return null;
        return {
          status: 'match',
          detail: '月与' + esc(hit.join('、')) + '同宫于' + esc(fmtHouse(moon.house)) +
            '。原文《天官五星·断父母》以“月为母，值土计又愁生母之不寿”为言，属条件句；本页不作应期与结果断定。'
        };
      }
    },
    {
      id: 'parents-moon-tu-xingxue', basis: 'sidereal', aspect: 'parents', kind: 'direct', title: '太阴与土计同宫（星学大成）',
      quotes: [
        q('太阴与土、计同宫，则断其克母。克生者必欲坐空，空不尽者则减一半，全空则妙', '07-1')
      ],
      match: function (ctx) {
        var moon = getStar(ctx, '月');
        if (!moon) return null;
        var hit = ['土', '计'].filter(function (n) {
          var p = getStar(ctx, n);
          return p && p.name !== moon.name && sameHouseStar(p, moon);
        });
        if (!hit.length) return null;
        var empty = (moon.house.shensha || []).indexOf('空亡') >= 0 || moon.house.state === '虚';
        return {
          status: 'match',
          detail: '月与' + esc(hit.join('、')) + '同宫于' + esc(fmtHouse(moon.house)) +
            '；该宫' + (empty ? '标虚或见空亡' : '未标空亡、非虚宫') + '，原文“坐空”之减解条件' +
            (empty ? '部分可见' : '未见') + '。原文属条件句，本页不作应期与结果断定。'
        };
      }
    },
    {
      id: 'parents-sun-huo', basis: 'tropical', aspect: 'parents', kind: 'direct', title: '日与火罗同宫',
      quotes: [
        q('日为父，逢火罗当愁我父之不辰', '07-1')
      ],
      match: function (ctx) {
        var sun = getStar(ctx, '日');
        if (!sun) return null;
        var hit = ['火', '罗'].filter(function (n) {
          var p = getStar(ctx, n);
          return p && sameHouseStar(p, sun);
        });
        if (!hit.length) return null;
        return { status: 'match', detail: '日与' + esc(hit.join('、')) + '同宫于' + esc(fmtHouse(sun.house)) + '。' };
      }
    },
    {
      id: 'parents-tianzhai', basis: 'sidereal', aspect: 'parents', kind: 'fact', title: '田宅受用核对',
      quotes: [
        q('田宅之位，人生受用之源', '07-1'),
        q('田宅有吉星、日月照、身命主坐田宅，主有祖业名望', '07-1')
      ],
      match: function (ctx) {
        var td = getHouse(ctx, '田宅');
        if (!td) return null;
        var sun = getStar(ctx, '日'), moon = getStar(ctx, '月');
        var inTd = [];
        if (sun && sun.house.branch === td.branch) inTd.push('日');
        if (moon && moon.house.branch === td.branch) inTd.push('月');
        [ctx.lifeLordStar, ctx.lifeDegreeStar, ctx.bodyLordStar].forEach(function (s) {
          if (s && s.house.branch === td.branch && inTd.indexOf(s.name) < 0) inTd.push(s.name);
        });
        return {
          status: 'fact',
          detail: '田宅宫' + esc(fmtHouse(td)) + '，守星 ' + esc((td.planets || []).join('、') || '无') +
            '；日、月、身命主坐田宅：' + esc(inTd.join('、') || '无') +
            '。原文所举“吉星”未固定列名，守星是否属吉星本页不臆断。'
        };
      }
    },
    {
      id: 'parents-sunmoon-ming', basis: 'sidereal', aspect: 'parents', kind: 'derived', title: '日月拱命',
      quotes: [
        q('日月照命、拱命、夹命，主父母关爱；日月掩命、克命主，主父母缘薄或管束严', '07-1')
      ],
      match: function (ctx) {
        var sun = getStar(ctx, '日'), moon = getStar(ctx, '月');
        var rel = [], neg = [];
        function one(star, label) {
          if (!star || !star.house) return;
          var b = star.house.branch;
          if (b === ctx.lifeBranch) rel.push(label + '临命宫');
          else if (opp(ctx.lifeBranch) === b) rel.push(label + '对照命宫（照命）');
          if (sanhe(ctx.lifeBranch, b)) rel.push(label + '三合命宫（拱命）');
        }
        one(sun, '日');
        one(moon, '月');
        var fl = flankBranches(ctx.lifeBranch);
        if (sun && moon && fl.length === 2) {
          var sb = sun.house.branch, mb = moon.house.branch;
          if ((sb === fl[0] && mb === fl[1]) || (sb === fl[1] && mb === fl[0])) {
            rel.push('日月夹命（' + sb + '、' + mb + '夹' + ctx.lifeBranch + '）');
          }
        }
        if (sun && (isKeStar('日', starElement(ctx.lifeDegreeLord)) || isKeStar('日', starElement(ctx.lifeLord)))) {
          neg.push('日（火）克命主');
        }
        if (moon && (isKeStar('月', starElement(ctx.lifeDegreeLord)) || isKeStar('月', starElement(ctx.lifeLord)))) {
          neg.push('月（水）克命主');
        }
        if (!rel.length && !neg.length) return null;
        return {
          status: 'derived',
          detail: (rel.length ? '见：' + rel.join('、') + '。' : '未见照命、拱命、夹命、临命。') +
            (neg.length ? '另：' + neg.join('、') + '。' : '') +
            '原文并举“日月照命、拱命、夹命，主父母关爱；日月掩命、克命主，主父母缘薄或管束严”；“掩命”盘面未单列定义，本页不推断，仅按宫位对照/三合/夹宫与五行生克核对。'
        };
      }
    },

    // ===== 婚姻 =====
    {
      id: 'marriage-fact', basis: 'sidereal', aspect: 'marriage', kind: 'fact', title: '夫妻宫与妻星',
      quotes: [
        q('妻星：以夫妻宫主为妻星；妻星所躔宫度、化曜、所会星定配偶条件', '07-2')
      ],
      match: function (ctx) {
        var g = getHouse(ctx, '夫妻');
        if (!g) return null;
        var qx = getStar(ctx, g.element);
        return {
          status: 'fact',
          detail: '夫妻宫' + esc(fmtHouse(g)) + '，守星 ' + esc((g.planets || []).join('、') || '无') +
            '，宫主（妻星）' + esc(g.element || '—') + '，神煞 ' + esc(shenshaText(g, 8)) + '。' +
            '妻星' + (qx ? '：' + esc(fmtPlanet(qx)) + '，宫位状态 ' + esc(fmtHouse(qx.house)) : '—') + '。'
        };
      }
    },
    {
      id: 'marriage-gong-ji', basis: 'sidereal', aspect: 'marriage', kind: 'direct', title: '妻宫坐死绝、带孤寡',
      quotes: [
        q('妻宫坐禄贵、长生、帝旺，主好妻、美貌多能；坐死绝、的杀、劫杀，主不得好妻；会孤寡恶宿主无妻', '07-2')
      ],
      match: function (ctx) {
        var g = getHouse(ctx, '夫妻');
        if (!g) return null;
        var hit = [];
        if (['死', '绝'].indexOf(g.stage) >= 0) hit.push('宫坐' + g.stage);
        if (houseHasShensha(g, ['的杀', '劫杀'])) hit.push('宫带' + (g.shensha || []).filter(function (x) { return x === '的杀' || x === '劫杀'; }).join('、'));
        if (houseHasShensha(g, ['孤辰', '寡宿'])) hit.push('会' + (g.shensha || []).filter(function (x) { return x === '孤辰' || x === '寡宿'; }).join('、'));
        if (!hit.length) return null;
        return {
          status: 'partial',
          detail: '夫妻宫' + fmtHouse(g) + '，' + hit.join('、') +
            '；原文所列禄贵、长生、帝旺与死绝、的杀、劫杀、孤寡等条件并非全备，本页只标已见条件，不作婚姻结果断言。'
        };
      }
    },
    {
      id: 'marriage-qixing-kong', basis: 'sidereal', aspect: 'marriage', kind: 'direct', title: '妻星居空弱地',
      quotes: [
        q('妻宫主落陷、居空弱地，有的杀、六害、白虎加其宫，必多克害', '07-2')
      ],
      match: function (ctx) {
        var g = getHouse(ctx, '夫妻');
        if (!g) return null;
        var qx = getStar(ctx, g.element);
        if (!qx || !qx.house) return null;
        var pr = starStrengthProfile(ctx, qx.name);
        if (!pr) return null;
        var empty = pr.empty;
        var weakOnly = pr.houseStrength === '弱' && !empty;
        if (!empty && !weakOnly) return null;
        var extras = houseHasShensha(qx.house, ['的杀', '六害', '白虎']);
        if (!empty) {
          return {
            status: 'partial',
            detail: '妻星' + esc(qx.name) + '落' + esc(fmtHouse(qx.house)) + '，' + esc(strengthProfileText(pr)) +
              '；仅居弱宫而未落空，按《论强弱》“弱宫坐实，难谓之弱”及入垣、升殿、宿度同气得度、得时、逢生有救诸项合看，未可即断为“居空弱地”。该宫神煞 ' +
              esc(shenshaText(qx.house, 8)) + '，' + (extras ? '见的杀/六害/白虎之一' : '未见“的杀、六害、白虎”加临') + '。'
          };
        }
        return {
          status: extras ? 'match' : 'partial',
          detail: '妻星' + esc(qx.name) + '落' + esc(fmtHouse(qx.house)) + '，' + esc(strengthProfileText(pr)) +
            '；属空弱地（' + (pr.houseState === '虚' ? '虚' : '见空亡') + '）。该宫神煞 ' + esc(shenshaText(qx.house, 8)) + '，' +
            (extras ? '见的杀/六害/白虎之一' : '未见“的杀、六害、白虎”加临') + '。'
        };
      }
    },
    {
      id: 'marriage-qixing-relation', basis: 'sidereal', aspect: 'marriage', kind: 'derived', title: '妻星与命主',
      quotes: [
        q('妻星生合命主，夫妻和睦；妻星克命主，妻强夫弱或不相让', '07-2')
      ],
      match: function (ctx) {
        var g = getHouse(ctx, '夫妻');
        if (!g) return null;
        var qx = getStar(ctx, g.element);
        if (!qx) return null;
        var rel = [], wuxing = [];
        if (ctx.lifeDegreeStar && qx.name === ctx.lifeDegreeStar.name) rel.push('妻星与命度主同星');
        if (ctx.lifeLordStar && sameHouseStar(qx, ctx.lifeLordStar)) rel.push('妻星与命宫主' + ctx.lifeLordStar.name + '同宫');
        if (ctx.bodyLordStar && sameHouseStar(qx, ctx.bodyLordStar)) rel.push('妻星与身主月同宫');
        var qe = starElement(qx.name);
        [['命度主', ctx.lifeDegreeLord], ['命宫主', ctx.lifeLord]].forEach(function (x) {
          var le = starElement(x[1]);
          if (!qe || !le) return;
          if (qe === le) wuxing.push('妻星与' + x[0] + '比和（' + qe + '）');
          else if (GEN[qe] === le) wuxing.push('妻星生' + x[0] + '（' + qe + '生' + le + '）');
          else if (GEN[le] === qe) wuxing.push(x[0] + '生妻星（' + le + '生' + qe + '）');
          else if (KE[qe] === le) wuxing.push('妻星克' + x[0] + '（' + qe + '克' + le + '）');
          else if (KE[le] === qe) wuxing.push(x[0] + '克妻星（' + le + '克' + qe + '）');
        });
        if (!rel.length && !wuxing.length) return null;
        return {
          status: 'derived',
          detail: (rel.length ? rel.join('、') + '；' : '') +
            (wuxing.length ? wuxing.join('；') : '') +
            '。妻星' + qx.name + '五行属' + (qe || '—') + '，落' + fmtHouse(qx.house) +
            '。原文“妻星生合命主，夫妻和睦；妻星克命主，妻强夫弱或不相让”，本页按同星同宫与五行生克核对，只标关系，不作婚姻结果断言。'
        };
      }
    },

    // ===== 学业 =====
    {
      id: 'study-fact', basis: 'tropical', aspect: 'study', kind: 'fact', title: '年干取天官·文星·魁星',
      quotes: [
        q('科名从年干取（甲乙木、丙丁火、庚辛金、戊己土、壬癸水）', '03-1'),
        q('文星：甲见罗、乙见计、己见气、丙见金、丁见火、戊见金、庚见木、辛见土、壬见日、癸见月', '03-1'),
        q('魁星：甲月、乙日、丙罗、丁计、戊火、己金、庚水、辛孛、壬气、癸木', '03-1')
      ],
      match: function (ctx) {
        if (!ctx.yearGan) return null;
        var wx = getStar(ctx, ctx.wenXing), kx = getStar(ctx, ctx.kuiXing);
        return {
          status: 'fact',
          detail: '年干' + esc(ctx.yearGan) + ' → 天官 ' + esc(ctx.tianGuanStarName || '—') +
            '、文星 ' + esc(ctx.wenXing || '—') + '、魁星 ' + esc(ctx.kuiXing || '—') + '。' +
            '文星' + (wx ? '：' + esc(fmtPlanet(wx)) + '，宫位 ' + esc(fmtHouse(wx.house)) : '—') + '；' +
            '魁星' + (kx ? '：' + esc(fmtPlanet(kx)) + '，宫位 ' + esc(fmtHouse(kx.house)) : '—') + '。'
        };
      }
    },
    {
      id: 'study-mingzhu-guan', basis: 'tropical', aspect: 'study', kind: 'direct', title: '命主化官与定科甲',
      quotes: [
        q('命主化官，位高极品', '03-4'),
        q('定科甲诀：看命度主星飞入何宫何度、与何星同垣，明其喜忌；化曜拱合对顶如法则擢高科', '07-3')
      ],
      match: function (ctx) {
        var b = tianGuanBafa(ctx);
        if (!b || !b.mingzhuHuaGuan || !ctx.tianGuanStar) return null;
        var tg = ctx.tianGuanStar;
        var rel = [];
        if (b.shou) rel.push('守命');
        if (b.chong) rel.push('冲');
        if (b.diao) rel.push('钓');
        if (b.tian) rel.push('填（四柱地支见' + tg.house.branch + '）');
        if (b.jing) rel.push('同经');
        return {
          status: 'match',
          detail: '命度主' + esc(ctx.lifeDegreeLord) + '即天官（命主化官）；天官落' + esc(fmtHouse(tg.house)) +
            '，与命宫' + esc(ctx.lifeBranch) + (rel.length ? '见' + esc(rel.join('、')) : '不守、不冲、不钓、不填、不同经') +
            '。原文“命中守命填冲贯钓”等科甲条件另见盘面核对。'
        };
      }
    },
    {
      id: 'study-wenkui-fact', basis: 'sidereal', aspect: 'study', kind: 'fact', title: '文星魁星与身命（星学大成）',
      quotes: [
        q('身命同文魁星，坐文昌长生实地者，须分昼夜日月……则知其人有学、有识、极聪明、多才多艺之士也', '07-3')
      ],
      match: function (ctx) {
        var wx = getStar(ctx, ctx.wenXing), kx = getStar(ctx, ctx.kuiXing), moon = getStar(ctx, '月');
        if (!wx && !kx) return null;
        var bits = [];
        if (wx) {
          bits.push('文星' + wx.name + '在' + wx.house.branch + '·' + wx.house.name + '（' + fmtHouse(wx.house) + '）' +
            (moon && moon.house.branch === wx.house.branch ? '，与身主月同宫' : ''));
        }
        if (kx) {
          var shiJi = houseHasShensha(kx.house, ['文昌', '长生']) || kx.house.state === '实';
          bits.push('魁星' + kx.name + '在' + kx.house.branch + '·' + kx.house.name + '（' + fmtHouse(kx.house) + '）' +
            '，所躔' + (kx.xiu || '—') +
            (moon && moon.house.branch === kx.house.branch ? '，与身主月同宫' : '') +
            '；坐文昌长生/实地：' + (shiJi ? '见' : '未见'));
        }
        return {
          status: 'fact',
          detail: bits.join('；') + '。原文以“身命同文魁星、坐文昌长生实地”为有学之象，须分昼夜日月；本页只列盘面位置与神煞核对，不作录取断定。'
        };
      }
    },
    {
      id: 'study-wenkui-tianguan', basis: 'tropical', aspect: 'study', kind: 'fact', title: '魁星串度·钓月贯阳（天官叠法）',
      quotes: [
        q('魁星串度，平步青云。钓月贯阳，高登科甲', '03-4'),
        q('考选行魁度并魁星顶度，主中试', '03-4')
      ],
      match: function (ctx) {
        var kx = getStar(ctx, ctx.kuiXing), moon = getStar(ctx, '月'), sun = getStar(ctx, '日');
        if (!kx) return null;
        var kxX = parseXiuSeg(kx.xiu);
        var chuan = !!(ctx.lifeBranch === kx.house.branch && sameXiuDegree(kxX, ctx.lifeXiu));
        var diaoYue = !!(moon && (sanhe(kx.house.branch, moon.house.branch) || kx.house.branch === moon.house.branch));
        var guanYang = !!(sun && (sameXiuElement(kxX, parseXiuSeg(sun.xiu)) || sameHouseStar(kx, sun)));
        var hits = [];
        if (chuan) hits.push('串度');
        if (diaoYue) hits.push('钓月');
        if (guanYang) hits.push('贯阳');
        return {
          status: 'fact',
          detail: '魁星' + kx.name + '在' + kx.house.branch + '·' + kx.house.name + '，所躔' + (kx.xiu || '—') +
            '；串度（同宫同宿同度命度）：' + (chuan ? '是' : '否') +
            '；钓月（三合或同宫身主月）：' + (diaoYue ? '是' : '否') +
            '；贯阳（同经或同宫太阳）：' + (guanYang ? '是' : '否') +
            (sun && sun.house.branch === kx.house.branch ? '；与太阳同宫' : '') +
            (sanhe(ctx.lifeBranch, kx.house.branch) ? '；为命宫三合位' : '') +
            (hits.length ? '；见' + hits.join('、') + '。' : '；三项俱未见。') +
            '原文“魁星串度，平步青云。钓月贯阳，高登科甲”“考选行魁度并魁星顶度，主中试”须合行限科期核对；本页只列本命盘面条件，不作中试断定。'
        };
      }
    },
    {
      id: 'study-tianguan-shouming', basis: 'tropical', aspect: 'study', kind: 'direct', title: '天官守命',
      quotes: [
        q('凡天官守命遇太岁填实之年必发科甲，次之冲，次之贯，又次之钓', '03-3')
      ],
      match: function (ctx) {
        var b = tianGuanBafa(ctx);
        if (!b || !b.shou) return null;
        return { status: 'match', detail: '天官' + esc(b.star) + '守命宫，原文以遇太岁填实之年为应；须合流年核对。' };
      }
    },

    // ===== 财运 =====
    {
      id: 'wealth-fact', basis: 'sidereal', aspect: 'wealth', kind: 'fact', title: '财帛田宅盘面',
      quotes: [
        q('财帛宫，人生受用之大端', '07-4'),
        q('福禄照财帛、日月照财帛、田财互垣、身命二主临财、财星逢生旺得令，皆是有财之人', '07-4')
      ],
      match: function (ctx) {
        var cb = getHouse(ctx, '财帛'), td = getHouse(ctx, '田宅');
        if (!cb) return null;
        var sun = getStar(ctx, '日'), moon = getStar(ctx, '月');
        var sunRel = sun ? (sun.house.branch === cb.branch ? '临' : (opp(cb.branch) === sun.house.branch ? '照' : (sanhe(cb.branch, sun.house.branch) ? '拱' : '无'))) : '—';
        var moonRel = moon ? (moon.house.branch === cb.branch ? '临' : (opp(cb.branch) === moon.house.branch ? '照' : (sanhe(cb.branch, moon.house.branch) ? '拱' : '无'))) : '—';
        var shenMing = [ctx.lifeLordStar, ctx.lifeDegreeStar, ctx.bodyLordStar].filter(function (s) {
          return s && s.house.branch === cb.branch;
        }).map(function (s) { return s.name; });
        var huYuan = td && td.branch === cb.branch ? '同宫' : '';
        return {
          status: 'fact',
          detail: '财帛宫' + fmtHouse(cb) + '，守星 ' + ((cb.planets || []).join('、') || '无') +
            '，宫主 ' + (cb.element || '—') + '；田宅宫' + fmtHouse(td) +
            '，守星 ' + ((td.planets || []).join('、') || '无') + '，宫主 ' + (td.element || '—') + '。' +
            '日月与财帛：日' + sunRel + '、月' + moonRel +
            '；身命二主临财：' + (shenMing.length ? '有（' + shenMing.join('、') + '）' : '无') +
            '；田财互垣：' + (huYuan || '未见同宫') +
            '。原文列“福禄照财帛、日月照财帛、田财互垣、身命二主临财、财星逢生旺得令”为有财之象，本页只逐项列盘面，不作富格断定。'
        };
      }
    },
    {
      id: 'wealth-zhengpian', basis: 'tropical', aspect: 'wealth', kind: 'fact', title: '正财与偏财',
      quotes: [
        q('正财（天贵）：生天官；须与天官有情（经、络、串、拱、冲、同、拦截）', '03-1'),
        q('天贵＝正财，天荫＝偏财；正财主俸禄、田产，偏财主意外、外财', '07-4')
      ],
      match: function (ctx) {
        var zc = null, pc = null;
        Object.keys(ctx.tenGods).forEach(function (star) {
          if (ctx.tenGods[star].god === '正财') zc = star;
          if (ctx.tenGods[star].god === '偏财') pc = star;
        });
        if (!zc && !pc) return null;
        var z = getStar(ctx, zc), p = getStar(ctx, pc), tg = ctx.tianGuanStar;
        var rel = '';
        if (z && tg) {
          var ra = starAspect(z, tg);
          var yes = [], no = [];
          (ra.jing ? yes : no).push('经');
          no.push('络（量天尺数据未载）');
          (ra.chuan ? yes : no).push('串');
          (ra.sanhe ? yes : no).push('拱');
          (ra.opp ? yes : no).push('冲' + (ra.opp ? (ra.oppDeg ? '（对宫对度）' : '（对宫未对度）') : ''));
          (ra.same ? yes : no).push('同');
          no.push('拦截（原文未载可算细则）');
          rel = '正财' + z.name + '与天官' + tg.name + '有情项核对：见 ' + (yes.join('、') || '无') +
            '；未见 ' + no.join('、') + '。正财所躔' + (z.xiu || '—') + '，天官所躔' + (tg.xiu || '—') + '。';
        }
        return {
          status: 'fact',
          detail: '正财' + (z ? '：' + fmtPlanet(z) + '（' + fmtHouse(z.house) + '）' : '—') +
            '；偏财' + (p ? '：' + fmtPlanet(p) + '（' + fmtHouse(p.house) + '）' : '—') + '。' + rel +
            '按 03-1 原文“正财（天贵）：生天官；须与天官有情（经、络、串、拱、冲、同、拦截）”；“拦截”与量天尺细则资料未载，本页不臆断。'
        };
      }
    },
    {
      id: 'wealth-siyu-caigong', basis: 'sidereal', aspect: 'wealth', kind: 'direct', title: '四余侵财宫',
      quotes: [
        q('侵财宫→赌博荡散', '04-3'),
        q('故人命常不吉，皆四余之颠倒', '04-3')
      ],
      match: function (ctx) {
        var cb = getHouse(ctx, '财帛');
        if (!cb) return null;
        var hit = (cb.planets || []).filter(function (n) { return ['计', '罗', '炁', '孛'].indexOf(n) >= 0; });
        if (!hit.length) return null;
        return {
          status: 'match',
          detail: '财帛宫' + esc(fmtHouse(cb)) + '有' + esc(hit.join('、')) + '（四余）守宫。' +
            '按《四余颠倒论》原文“侵财宫→赌博荡散”；同盘' + esc(hit.join('、')) + '另有十神化曜（见十神表），原文未列此格制化细则，两存不偏断。'
        };
      }
    },
    {
      id: 'wealth-caixing-kong', basis: 'sidereal', aspect: 'wealth', kind: 'direct', title: '财星落空弱地',
      quotes: [
        q('财主失经、刑囚暗耗照财、财星落空、劫财分夺，主财不聚', '07-4')
      ],
      match: function (ctx) {
        var zc = null, pc = null;
        Object.keys(ctx.tenGods).forEach(function (star) {
          if (ctx.tenGods[star].god === '正财') zc = star;
          if (ctx.tenGods[star].god === '偏财') pc = star;
        });
        var z = getStar(ctx, zc), p = getStar(ctx, pc);
        var weaks = [], weakOnly = false;
        [z, p].forEach(function (s) {
          if (!s || !s.house) return;
          var pr = starStrengthProfile(ctx, s.name);
          if (!pr) return;
          if (pr.empty) {
            weaks.push(s.name + '落' + pr.branch + '·' + pr.houseName +
              '（' + (pr.houseState === '虚' ? '虚' : '见空亡') + '）');
          } else if (pr.houseStrength === '弱') {
            weakOnly = true;
            weaks.push(s.name + '落' + pr.branch + '·' + pr.houseName +
              '（弱宫，' + (pr.home ? '入垣，' : '') + (pr.dian ? '升殿，' : (pr.degSame ? '同气，' : '')) + (pr.degGen ? '得度，' : '') + pr.tendency + '）');
          }
        });
        if (!weaks.length) return null;
        var jie = ctx.tenGods ? Object.keys(ctx.tenGods).filter(function (s) { return ctx.tenGods[s].god === '劫财'; })[0] : '';
        var jieStar = jie ? getStar(ctx, jie) : null;
        var jieIn = [];
        if (jieStar) {
          if (jieStar.house.name === '财帛') jieIn.push('临财帛');
          if (z && sameHouseStar(jieStar, z)) jieIn.push('与正财同宫');
          if (p && sameHouseStar(jieStar, p)) jieIn.push('与偏财同宫');
        }
        return {
          status: 'partial',
          detail: '财星居空弱地：' + esc(weaks.join('；')) + '。' +
            (weakOnly ? '其中仅居弱宫而未落空者，按《论强弱》“弱宫坐实，难谓之弱”，不即等同于“财星落空”；须合入垣、升殿、宿度同气得度、泄气受制、得时失时与同宫生克。' : '') +
            '劫财' +
            (jieStar ? esc(jieStar.name + '落' + jieStar.house.branch + '·' + jieStar.house.name) : '—') +
            (jieIn.length ? '，见' + esc(jieIn.join('、')) : '，未临财帛、未与正偏财同宫') +
            '。原文所列“失经、刑囚暗耗照财、劫财分夺”未全见，仅标部分合。'
        };
      }
    },
    {
      id: 'wealth-qicai', basis: 'both', aspect: 'wealth', kind: 'direct', title: '妻财同局',
      quotes: [
        q('妻财同局', '07-2')
      ],
      match: function (ctx) {
        var g = getHouse(ctx, '夫妻');
        if (!g) return null;
        var qx = getStar(ctx, g.element);
        if (!qx) return null;
        var hit = [];
        Object.keys(ctx.tenGods).forEach(function (star) {
          var gd = ctx.tenGods[star].god;
          if (gd !== '正财' && gd !== '偏财') return;
          var p = getStar(ctx, star);
          if (p && sameHouseStar(p, qx)) hit.push(qx.name + '与' + p.name);
        });
        if ((qx.house && (qx.house.name === '财帛' || qx.house.name === '田宅'))) hit.push(qx.name + '守' + qx.house.name);
        if (!hit.length) return null;
        return { status: 'match', detail: hit.join('；') + '。' };
      }
    },

    // ===== 事业 =====
    {
      id: 'career-fact', basis: 'sidereal', aspect: 'career', kind: 'fact', title: '官禄宫宜忌（张果星宗）',
      quotes: [
        q('官禄宫不宜财星生旺守照及天雄阳刃，亦不宜官星克命；官星只宜文魁、印星、禄神守照', '07-5')
      ],
      match: function (ctx) {
        var gl = getHouse(ctx, '官禄');
        if (!gl) return null;
        var zc = null, pc = null;
        Object.keys(ctx.tenGods).forEach(function (star) {
          if (ctx.tenGods[star].god === '正财') zc = star;
          if (ctx.tenGods[star].god === '偏财') pc = star;
        });
        var z = getStar(ctx, zc), p = getStar(ctx, pc);
        var caiShou = [], caiZhao = [];
        [z, p].forEach(function (s) {
          if (!s) return;
          if (s.house.branch === gl.branch) caiShou.push(s.name);
          else if (opp(gl.branch) === s.house.branch) caiZhao.push(s.name);
        });
        var xiong = (gl.shensha || []).filter(function (x) { return x === '天雄' || x === '阳刃' || x === '飞刃'; });
        var tg = ctx.tianGuanStar;
        var keMing = false;
        if (tg) {
          var tgE = starElement(tg.name);
          if ((ctx.lifeDegreeLord && KE[tgE] === starElement(ctx.lifeDegreeLord)) ||
              (ctx.lifeLord && KE[tgE] === starElement(ctx.lifeLord))) keMing = true;
        }
        var names = [];
        [ctx.wenXing, ctx.kuiXing].forEach(function (n) { if (n && names.indexOf(n) < 0) names.push(n); });
        Object.keys(ctx.tenGods).forEach(function (star) {
          var gd = ctx.tenGods[star].god;
          if ((gd === '正印' || gd === '偏印') && names.indexOf(star) < 0) names.push(star);
        });
        ctx.planetList.forEach(function (pl) {
          if (((pl.shensha || []).indexOf('禄神') >= 0 || (pl.shensha || []).indexOf('印星') >= 0) && names.indexOf(pl.name) < 0) names.push(pl.name);
        });
        var shou = [], zhao = [];
        names.forEach(function (n) {
          var s = getStar(ctx, n);
          if (!s) return;
          if (s.house.branch === gl.branch) shou.push(n);
          else if (opp(gl.branch) === s.house.branch) zhao.push(n);
        });
        return {
          status: 'fact',
          detail: '官禄宫' + fmtHouse(gl) + '，守星 ' + ((gl.planets || []).join('、') || '无') +
            '，宫主 ' + (gl.element || '—') + '，神煞 ' + shenshaText(gl, 8) + '。' +
            '财星守官禄：' + (caiShou.length ? '有（' + caiShou.join('、') + '）' : '无') +
            '；财星对宫照官禄：' + (caiZhao.length ? '有（' + caiZhao.join('、') + '）' : '无') +
            '；官禄宫见天雄/阳刃（或飞刃）：' + (xiong.length ? xiong.join('、') : '无') +
            '；官星' + (tg ? tg.name : '—') + '克命主：' + (keMing ? '是' : '否') +
            '；文魁印禄守官禄：' + (shou.length ? '有（' + shou.join('、') + '）' : '未见（相关星 ' + (names.join('、') || '无') + '）') +
            '，对宫照：' + (zhao.length ? '有（' + zhao.join('、') + '）' : '无') +
            '。原文以“不宜/只宜”并列，本页仅逐项核对盘面，不作吉凶断定。'
        };
      }
    },
    {
      id: 'career-guanduo', basis: 'tropical', aspect: 'career', kind: 'fact', title: '职爵二星与官品（天官五星）',
      quotes: [
        q('官秩看职爵二星；爵星、职星得地，主官品', '07-5')
      ],
      match: function (ctx) {
        return {
          status: 'fact',
          detail: '盘面带职元/爵星：' + (starNamesWithShensha(ctx, ['职元', '爵星']).join('、') || '无') +
            '。原文属《天官五星·官秩看职爵二星论》；本页只列盘面神煞，是否得地须合宫位强弱与行限，不作官品断定。'
        };
      }
    },
    {
      id: 'career-huaguan', basis: 'tropical', aspect: 'career', kind: 'direct', title: '命主化官',
      quotes: [
        q('命主化官，位高极品', '03-4'),
        q('天官最喜居强坐实，回合命主身主，及官禄、福德、太阳诸星，喜逢生官，怕见伤官', '03-4')
      ],
      match: function (ctx) {
        var b = tianGuanBafa(ctx);
        if (!b || !b.mingzhuHuaGuan || !ctx.tianGuanStar) return null;
        var tg = ctx.tianGuanStar;
        return {
          status: 'match',
          detail: '命度主' + esc(ctx.lifeDegreeLord) + '即天官（命主化官）；天官落' + esc(fmtHouse(tg.house)) +
            '，' + (b.strong && b.solid ? '居强坐实' : '不居强宫、不坐实') + '，' +
            (b.shou || b.chong || b.diao || b.tian || b.jing ? '见八法之一' : '守冲钓填经皆未见') + '。'
        };
      }
    },
    {
      id: 'career-guansha', basis: 'tropical', aspect: 'career', kind: 'derived', title: '七杀与天官同宫',
      quotes: [
        q('五星则煞不可混官', '03-1'),
        q('须食神制之、印泄之', '03-1'),
        q('官禄宫不宜受克', '03-4')
      ],
      match: function (ctx) {
        var shaStar = null;
        Object.keys(ctx.tenGods).forEach(function (star) {
          if (ctx.tenGods[star].god === '七杀') shaStar = star;
        });
        var sh = shaStar ? getStar(ctx, shaStar) : null;
        var tg = ctx.tianGuanStar;
        if (!sh || !tg) return null;
        if (!sameHouseStar(sh, tg)) return null;
        var zhi = [];
        ['食神', '正印', '偏印'].forEach(function (gd) {
          Object.keys(ctx.tenGods).forEach(function (star) {
            if (ctx.tenGods[star].god === gd) {
              var p = getStar(ctx, star);
              if (p) zhi.push(gd + '（' + p.name + '）落' + p.house.branch + '·' + p.house.name);
            }
          });
        });
        var shKeTg = isKeStar(sh.name, starElement(tg.name));
        return {
          status: 'derived',
          detail: '七杀' + sh.name + '与天官' + tg.name + '同宫于' + fmtHouse(sh.house) +
            '；' + (shKeTg ? '按五行' + starElement(sh.name) + '克' + starElement(tg.name) + '，七杀克天官。' : '按五行未见七杀克天官。') +
            (sh.house.state === '虚' ? '七杀落虚宫，未坐实。' : '') +
            (zhi.length ? '制化诸星：' + zhi.join('；') + '。' : '') +
            '原文“煞不可混官，须食神制之、印泄之”；是否成制化，原文未列细则。'
        };
      }
    },
    {
      id: 'career-limit', basis: 'both', aspect: 'career', kind: 'direct', title: '行限迁移官禄福德',
      quotes: [
        q('大限、小限行迁移、官禄、福德宫，主事业变动、升迁', '07-5')
      ],
      match: function (ctx, L) {
        if (!L.cur) return null;
        var list = ['迁移', '官禄', '福德'];
        var curIn = list.indexOf(L.cur.name) >= 0;
        var xxName = L.xxHouse ? L.xxHouse.name : '';
        var xxIn = !!xxName && list.indexOf(xxName) >= 0;
        if (!curIn && !xxIn) return null;
        return {
          status: curIn && xxIn ? 'match' : 'partial',
          detail: '当前大限行' + esc(L.cur.name) + '宫（' + esc(L.cur.branch) + '），' +
            esc(L.cur.startDate + ' 至 ' + L.cur.endDate) + '，' + esc(L.cur.startAge + '–' + L.cur.endAge + ' 岁') +
            (xxName ? '；小限在' + esc(L.xx.branch + '·' + xxName) + (xxIn ? '（亦在所列三宫）' : '（不在所列三宫）') : '') +
            '。' + (L.taiRel === '冲' ? '流年太岁' + L.taiSui + '冲大限宫。' : '') +
            (curIn && xxIn ? '' : '原文大小限并举，本盘仅一项相合，标部分合，不作升迁断定。')
        };
      }
    },
    {
      id: 'career-change', basis: 'tropical', aspect: 'career', kind: 'derived', title: '换限之交',
      quotes: [
        q('换限、换度：大限交度、小限交宫，为事业转折之期', '07-5')
      ],
      match: function (ctx, L) {
        if (!L.changeFirstYear || !L.cur) return null;
        return {
          status: 'derived',
          detail: '当前大限于' + esc(L.cur.startDate) + '交入' + esc(L.cur.name) + '宫，' +
            esc(L.nowDate) + ' 尚在换限第一年。原文并明言据文义。'
        };
      }
    },
    {
      id: 'career-guiren', basis: 'both', aspect: 'career', kind: 'fact', title: '贵人相关神煞',
      quotes: [
        q('贵人星：天乙、玉堂、天德、月德、天官、印星、禄神、魁星', '07-5')
      ],
      match: function (ctx) {
        var hs = houseNamesWithShensha(ctx, ['天乙', '玉堂', '天德', '月德']);
        var ps = starNamesWithShensha(ctx, ['印星', '禄神', '魁星', '文星', '催官', '官星', '职元', '爵星', '生官']);
        return {
          status: 'fact',
          detail: '命宫/宫位带：' + esc(hs.join('、') || '无') +
            '；星曜带：' + esc(ps.join('、') || '无') +
            '；天官为' + esc(ctx.tianGuanStarName || '—') + '。以上仅列盘面神煞，是否得时得地须合行限流年。'
        };
      }
    },

    // ===== 性格 =====
    {
      id: 'pers-fact', basis: 'sidereal', aspect: 'personality', kind: 'fact', title: '相貌宫与身主',
      quotes: [
        q('相貌宫中身主居，堂堂容貌更奇躯', '07-6'),
        q('月为身主，主内心、情绪；月所躔宿度、所会星定内在性情', '07-6')
      ],
      match: function (ctx) {
        var xs = getHouse(ctx, '相貌'), moon = getStar(ctx, '月');
        if (!xs) return null;
        return {
          status: 'fact',
          detail: '相貌宫' + esc(fmtHouse(xs)) + '，守星 ' + esc((xs.planets || []).join('、') || '无') +
            '，神煞 ' + esc(shenshaText(xs, 8)) + '；身主' + (moon ? esc(fmtPlanet(moon)) : '—') +
            (moon && moon.house.name === '相貌' ? '，身主居相貌宫' : '') + '。'
        };
      }
    },
    {
      id: 'pers-xing', basis: 'sidereal', aspect: 'personality', kind: 'derived', title: '命主星性',
      quotes: [
        q('日刚、月柔、木仁、火急、土厚、金果、水智；罗躁、计谋、孛僻、气清', '07-6')
      ],
      match: function (ctx) {
        var arr = [];
        if (ctx.lifeDegreeLord) arr.push('命度主' + ctx.lifeDegreeLord);
        if (ctx.lifeLord) arr.push('命宫主' + ctx.lifeLord);
        if (ctx.bodyLord) arr.push('身主月（月柔）');
        if (!arr.length) return null;
        return {
          status: 'derived',
          detail: arr.join('、') + '。按原文星性：木仁、水智、月柔等；本页只列对应，不推演组合细断。'
        };
      }
    },
    {
      id: 'pers-shishen', basis: 'tropical', aspect: 'personality', kind: 'derived', title: '命主化曜十神心性',
      quotes: [
        q('命主所化十神定心性，如化官主正直、化印主仁厚、化财主务实、化食神主温和、化伤官主锋芒、化七杀主刚烈', '07-6')
      ],
      match: function (ctx) {
        if (!ctx.lifeDegreeLord || !ctx.tenGods[ctx.lifeDegreeLord]) return null;
        var info = ctx.tenGods[ctx.lifeDegreeLord];
        return {
          status: 'derived',
          detail: '命度主' + esc(ctx.lifeDegreeLord) + '化' + esc(info.god) + '（' + esc(info.huayao) +
            '）。原文以“如”举例，并注明据文义；本页据此取对应一端，未及组合细断。'
        };
      }
    },
    {
      id: 'pers-fude', basis: 'sidereal', aspect: 'personality', kind: 'fact', title: '福德宫',
      quotes: [
        q('福德宫为性情之根；福德宫吉星照临，人端厚宽宏仁慈温柔；刑囚暗耗诸杀居福，刻薄凶狠、心多好杀、不仁不义', '07-6'),
        q('本宫田、财、身、命四星居之，主清闲亨用，有福之人也。的、劫飞来，有福不能享', '07-6')
      ],
      match: function (ctx) {
        var fd = getHouse(ctx, '福德');
        if (!fd) return null;
        var td = getHouse(ctx, '田宅'), cb = getHouse(ctx, '财帛');
        var extra = [];
        if (td) extra.push(getStar(ctx, td.element));
        if (cb) extra.push(getStar(ctx, cb.element));
        var inF = [];
        [ctx.lifeLordStar, ctx.lifeDegreeStar, ctx.bodyLordStar].concat(extra).forEach(function (s) {
          if (s && s.house.branch === fd.branch && inF.indexOf(s.name) < 0) inF.push(s.name);
        });
        return {
          status: 'fact',
          detail: '福德宫' + esc(fmtHouse(fd)) + '，守星 ' + esc((fd.planets || []).join('、') || '无') +
            '，宫主 ' + esc(fd.element || '—') + '，神煞 ' + esc(shenshaText(fd, 8)) +
            '；田财身命主临福德：' + esc(inF.join('、') || '无') +
            '。原文分吉星/刑囚暗耗两端，' + ((fd.planets && fd.planets.length) ? '本盘守星见上' : '本盘无守星') + '，未据神煞单判。'
        };
      }
    },
    {
      id: 'pers-yesheng', basis: 'both', aspect: 'personality', kind: 'fact', title: '昼夜喜星',
      quotes: [
        q('昼生喜日、木、土、水、气、计、孛；夜生喜月、火、金、罗；背曜则性偏', '07-6')
      ],
      match: function (ctx) {
        var names = ctx.isDay ? ['日', '木', '土', '水', '炁', '计', '孛'] : ['月', '火', '金', '罗'];
        var pos = names.map(function (n) {
          var s = getStar(ctx, n);
          return s ? n + '（' + s.house.branch + '·' + s.house.name + '）' : n;
        });
        return {
          status: 'fact',
          detail: ctx.dayNight + '；原文所列喜星落宫：' + esc(pos.join('、')) + '。原文未载逐星落宫细断。'
        };
      }
    },
    {
      id: 'pers-shun', basis: 'sidereal', aspect: 'personality', kind: 'direct', title: '命主顺逆',
      quotes: [
        q('命主顺行则为顺，留逆则迟疑反复', '07-6')
      ],
      match: function (ctx) {
        var arr = [ctx.lifeLordStar, ctx.lifeDegreeStar, ctx.bodyLordStar].filter(Boolean);
        if (!arr.length) return null;
        var bad = arr.filter(function (s) { return s.state === '逆' || s.state === '留'; });
        if (bad.length) {
          return {
            status: 'partial',
            detail: arr.map(function (s) { return s.name + '（' + s.state + '）'; }).join('、') + '；见留逆。'
          };
        }
        return {
          status: 'match',
          detail: arr.map(function (s) { return s.name + '（' + (s.state || '—') + '）'; }).join('、') + '，均非留逆。'
        };
      }
    },

    // ===== 健康 =====
    {
      id: 'health-fact', basis: 'sidereal', aspect: 'health', kind: 'fact', title: '三主与脏腑对应',
      quotes: [
        q('五行配五脏：木肝胆、火心小肠、土脾胃、金肺大肠、水肾膀胱', '07-7'),
        q('星曜配脏腑：日主心、月主肾/血、木主肝、火主心/小肠、土主脾胃、金主肺、水主肾/膀胱', '07-7')
      ],
      match: function (ctx) {
        var map = {
          '日': '心', '月': '肾/血', '木': '肝', '火': '心/小肠',
          '土': '脾胃', '金': '肺', '水': '肾/膀胱'
        };
        var items = [
          ['命度主', ctx.lifeDegreeLord], ['命宫主', ctx.lifeLord],
          ['身主', '月'], ['身度主', ctx.selfDegreeLord]
        ].map(function (x) {
          return x[0] + esc(x[1] || '—') + (map[x[1]] ? '（' + map[x[1]] + '）' : '');
        });
        return {
          status: 'fact',
          detail: items.join('、') + '。按原文对应（日主心、月主肾/血、木主肝、火主心/小肠、土主脾胃、金主肺、水主肾/膀胱；五行配五脏木肝胆、火心小肠、土脾胃、金肺大肠、水肾膀胱）；仅列对应，不作病名诊断。'
        };
      }
    },
    {
      id: 'health-jie', basis: 'sidereal', aspect: 'health', kind: 'fact', title: '疾厄宫盘面',
      quotes: [
        q('疾厄宫（第八宫）：看命度、身度受克否，起处坐杀否，疾厄宫有何星；火罗计孛、刑囚暗耗诸凶并会，皆主重疾；无星而三方对照有凶星，主带疾', '07-7'),
        q('八煞之宫非特主人疾厄，亦主人一生操权', '07-7')
      ],
      match: function (ctx) {
        var je = getHouse(ctx, '疾厄');
        if (!je) return null;
        var xiong = ['火', '罗', '计', '孛'];
        var inHouse = (je.planets || []).filter(function (n) { return xiong.indexOf(n) >= 0; });
        var facing = [];
        ctx.planetList.forEach(function (p) {
          if (xiong.indexOf(p.name) < 0) return;
          var b = p.house.branch;
          if (opp(je.branch) === b) facing.push(p.name + '（对宫）');
          else if (sanhe(je.branch, b)) facing.push(p.name + '（三合）');
        });
        var inJe = [ctx.lifeDegreeStar, ctx.lifeLordStar, ctx.bodyLordStar, ctx.selfDegreeStar].filter(function (s) {
          return s && s.house.branch === je.branch;
        }).map(function (s) { return s.name; });
        return {
          status: 'fact',
          detail: '疾厄宫' + fmtHouse(je) + '，守星 ' + ((je.planets || []).join('、') || '无') +
            '，宫主 ' + (je.element || '—') + '，神煞 ' + shenshaText(je, 8) +
            '；命度主/命宫主/身主/身度主在疾厄：' + (inJe.join('、') || '无') +
            '；疾厄宫见火罗计孛：' + (inHouse.length ? inHouse.join('、') : '无') +
            '；三方（对宫/三合）火罗计孛：' + (facing.length ? facing.join('、') : '无') +
            '。原文以“火罗计孛、刑囚暗耗诸凶并会，皆主重疾；无星而三方对照有凶星，主带疾”为条件，本页仅列盘面，不作重疾断定。'
        };
      }
    },
    {
      id: 'health-shouke', basis: 'sidereal', aspect: 'health', kind: 'derived', title: '命度主受克',
      quotes: [
        q('命度主、身主受克，对应脏腑病', '07-7'),
        q('看带疾，先看命度、身度受克与不受克，及起处坐煞与不坐煞，更看疾厄宫中何星坐其上……皆主重疾；如疾厄宫无星，而三方对照有凶恶之星夹照者，主带疾', '07-7'),
        q('生我之星喜坐实地，克我之星坐实忌之', '04-1')
      ],
      match: function (ctx) {
        var ds = ctx.lifeDegreeStar;
        if (!ds) return null;
        var hit = [];
        ctx.planetList.forEach(function (p) {
          if (p.name === ds.name) return;
          if (isKeStar(p.name, ctx.lifeDegreeLord) && sameHouseStar(p, ds)) {
            hit.push(p.name + '（' + (ctx.tenGods[p.name] ? ctx.tenGods[p.name].god : '星') + '）与' + ds.name + '同宫于' + p.house.branch + '·' + p.house.name);
          }
        });
        if (!hit.length) return null;
        return {
          status: 'derived',
          detail: hit.join('；') + '；' + esc(ctx.lifeDegreeLord) + '受克。' +
            (ds.house && ds.house.state === '虚' ? '克星落虚宫，未坐实（原文以“克我之星坐实忌之”）；' : '') +
            '本条只核命度主受克，未并核身主；不作病名与应期断定。'
        };
      }
    },
    {
      id: 'health-basha', basis: 'sidereal', aspect: 'health', kind: 'derived', title: '身命入八煞',
      quotes: [
        q('身命登八杀得令得时，贵格；八杀入命，灾殃', '07-7'),
        q('八煞之宫非特主人疾厄，亦主人一生操权', '07-7')
      ],
      match: function (ctx) {
        var je = getHouse(ctx, '疾厄');
        if (!je) return null;
        var hit = [ctx.lifeDegreeStar, ctx.bodyLordStar, ctx.lifeLordStar].filter(function (s) {
          return s && s.house.branch === je.branch;
        });
        if (!hit.length) return null;
        return {
          status: 'match',
          detail: '身命主入疾厄（八煞）：' + esc(hit.map(function (s) { return s.name; }).join('、')) + '；原文吉凶两存，须看得令得时。'
        };
      }
    }
  ]);

  // ---------- aspects ----------
  var ASPECTS = [
    {
      id: 'starmood', no: '00', name: '星情（四时·昼夜）', sub: '四时月令 · 节气寒暖 · 旺相休囚死 · 向明背曜 · 七政四时喜忌',
      facts: function (ctx) {
        var m = starMood(ctx);
        if (!m) return [];
        var order = ['旺', '相', '休', '囚', '死'];
        var st = order.map(function (k) {
          var elems = Object.keys(m.states).filter(function (e) { return m.states[e] === k; });
          return k + '：' + (elems.join('、') || '—');
        }).join('；');
        var starText = m.stars.map(function (x) {
          return x.name + (x.elem && x.elem !== x.name ? '（' + x.elem + '）' : '') + '·' + (x.state || '—') +
            '·' + (x.branch || '—') + (x.house || '') + (x.xiang ? '·向明' : (x.bei ? '·背曜' : ''));
        }).join('、');
        return [
          { k: '月令 / 四时', v: '月支' + (m.monthBranch || '—') + (m.season ? '（' + m.season + '令）' : '') +
            (m.isEarthMonth ? '·四季土月，土旺' : (m.monthElem ? '·' + m.monthElem + '旺' : '')) },
          { k: '节气 / 气候（寒暖按节气）', v: m.climate ? m.climate.text : '—' },
          { k: '旺相休囚死', v: st },
          { k: '昼夜向明 / 背曜', v: (ctx.dayNight || '—') + '：向明 ' + m.xiang.join('、') + '；背曜 ' + m.bei.join('、') },
          { k: '十一曜星情', v: starText },
          { k: '星体强弱（入垣/升殿/宿度/得时/生克/虚实）', v: strengthSummaryText(ctx) || '—' }
        ];
      },
      gaps: [
        '逐星逐度四时喜忌与升殿入垣、迟留伏逆的量化权重：资料未载完整表格（本页列四时明文与盘面星情，供占断权衡）',
        '同一节气内逐日寒暖、南北地域与当年气候偏异：资料未载（本页按出生时刻所处二十四节气与月支定寒暖，与月令旺相休囚死分层合看）'
      ]
    },
    {
      id: 'jinsan', no: '尽', name: '尽三（赤道恒星盘）', sub: '三步论宫 · 气数 · 喜忌/用神 · 三度 · 余奴相犯 · 层次初判',
      facts: function (ctx) {
        return jinsanFacts(ctx);
      },
      gaps: [
        '尽三只取赤道恒星盘；黄道今宿盘不参与尽三（今人课程讲义《木马七政四余课程》第13～14课口径，非古籍）',
        '本页尽三为离线规则初判（三步、三度、余奴相犯、喜忌/用神、层次积分），须心断并合全盘与运势，不作确定性宿命断言',
        '课程讲义中逐格心断细则与个别命例的临机取象：资料未载可直接套用的完整条件表（本页只依明列原则与盘面推演）'
      ]
    },
    {
      id: 'ming', no: '01', name: '命格总论', sub: '命宫 · 命度 · 身主 · 天官',
      facts: function (ctx) {
        return [
          { k: '四柱', v: (ctx.pillars || []).map(function (p) { return p.ganzhi; }).join(' ') },
          { k: '昼夜', v: ctx.dayNight },
          { k: '命宫', v: fmtHouse(ctx.lifeHouse) + '，宫主 ' + (ctx.lifeLord || '—') },
          { k: '命度', v: fmtXiu(ctx.lifeXiu) + '，命度主 ' + (ctx.lifeDegreeLord || '—') },
          { k: '身宫', v: fmtHouse(ctx.selfHouse) + '，身主月' },
          { k: '身度', v: fmtXiu(ctx.selfXiu) + '，身度主 ' + (ctx.selfDegreeLord || '—') },
          { k: '天官', v: (ctx.tianGuanStarName || '—') + '（年干' + (ctx.yearGan || '—') + '正官所化）' },
          { k: '文星 / 魁星', v: (ctx.wenXing || '—') + ' / ' + (ctx.kuiXing || '—') },
          { k: '奴仆宫', v: (function () {
            var nu = getHouse(ctx, '奴仆');
            if (!nu) return '—';
            var ji = shenshaMatches(nu, NU_JI_NAMES);
            return fmtHouse(nu) + '，守星 ' + ((nu.planets || []).join('、') || '无') +
              '，宫主 ' + (nu.element || '—') + '，神煞 ' + shenshaText(nu, 8) +
              (ji.length ? '（吉神类：' + ji.join('、') + '，按原文不可以奴仆论）' : '');
          })() }
        ];
      },
      gaps: [
        '贫富贵贱寿夭贤愚逐格细断：资料未载可直接套用的完整条件表',
        '命宫/命度/身主与七政四余逐星组合的细断：资料未载完整规则表（本页只列盘面核对与明列条文）'
      ]
    },
    {
      id: 'parents', no: '02', name: '父母', sub: '日月 · 田宅',
      facts: function (ctx) {
        var sun = getStar(ctx, '日'), moon = getStar(ctx, '月'), td = getHouse(ctx, '田宅');
        return [
          { k: '日（父）', v: fmtPlanet(sun) },
          { k: '月（母）', v: fmtPlanet(moon) },
          { k: '田宅宫', v: td ? fmtHouse(td) + '，守星 ' + ((td.planets || []).join('、') || '无') + '，宫主 ' + (td.element || '—') : '—' },
          { k: '命宫', v: fmtHouse(ctx.lifeHouse) }
        ];
      },
      gaps: [
        '父母性格逐星组合与亲子相处模式系统断法：资料未载专章（07-1 仅列日月/田宅原则）',
        '父母寿元应期：资料未载逐条应期法'
      ]
    },
    {
      id: 'marriage', no: '03', name: '婚姻', sub: '夫妻宫 · 妻星 · 妻财',
      facts: function (ctx) {
        var g = getHouse(ctx, '夫妻');
        var qx = g ? getStar(ctx, g.element) : null;
        return [
          { k: '夫妻宫', v: g ? fmtHouse(g) + '，守星 ' + ((g.planets || []).join('、') || '无') + '，宫主 ' + (g.element || '—') : '—' },
          { k: '妻星', v: qx ? fmtPlanet(qx) : '—' },
          { k: '夫妻宫神煞', v: g ? shenshaText(g, 8) : '—' },
          { k: '婚期 / 婚变应期', v: '资料未载逐条应期法' }
        ];
      },
      gaps: [
        '婚期推算逐条应期法：资料未载（现有材料只有行限/太岁/红鸾天喜原则）',
        '感情危机与婚变年份的具体应期法：资料未载',
        '合盘（婚恋合盘）：知识库 07-8 ○（已有课程占盘/合盘等零散课堂经验法，尚未成系统），系统合盘法资料未载；本页不据单盘法冒充合盘'
      ]
    },
    {
      id: 'study', no: '04', name: '学业', sub: '天官 · 文星 · 魁星 · 科甲',
      facts: function (ctx) {
        var wx = getStar(ctx, ctx.wenXing), kx = getStar(ctx, ctx.kuiXing);
        return [
          { k: '年干', v: (ctx.yearGan || '—') + ' → 天官 ' + (ctx.tianGuanStarName || '—') + ' / 文星 ' + (ctx.wenXing || '—') + ' / 魁星 ' + (ctx.kuiXing || '—') },
          { k: '文星', v: wx ? fmtPlanet(wx) + '（' + fmtHouse(wx.house) + '）' : '—' },
          { k: '魁星', v: kx ? fmtPlanet(kx) + '（' + fmtHouse(kx.house) + '）' : '—' },
          { k: '命度主', v: (ctx.lifeDegreeLord || '—') + (ctx.tianGuanStarName === ctx.lifeDegreeLord ? '（即天官）' : '') }
        ];
      },
      gaps: [
        '学历层次（科甲四造）逐格判定与考等第/补廪细则：资料未载可直接套用的完整条件表',
        '考学流年逐条应期（某年入学/中试）：资料未载系统表',
        '专业方向逐条匹配表：资料未载（07-3 仅列五行行业散条，未逐条匹配本盘）'
      ]
    },
    {
      id: 'wealth', no: '05', name: '财运', sub: '财帛 · 田宅 · 正偏财',
      facts: function (ctx) {
        var cb = getHouse(ctx, '财帛'), td = getHouse(ctx, '田宅');
        var zc = '', pc = '';
        Object.keys(ctx.tenGods).forEach(function (s) {
          if (ctx.tenGods[s].god === '正财') zc = s;
          if (ctx.tenGods[s].god === '偏财') pc = s;
        });
        var z = getStar(ctx, zc), p = getStar(ctx, pc);
        return [
          { k: '财帛宫', v: cb ? fmtHouse(cb) + '，守星 ' + ((cb.planets || []).join('、') || '无') + '，宫主 ' + (cb.element || '—') : '—' },
          { k: '田宅宫', v: td ? fmtHouse(td) + '，守星 ' + ((td.planets || []).join('、') || '无') + '，宫主 ' + (td.element || '—') : '—' },
          { k: '正财（天贵）', v: z ? fmtPlanet(z) : '—' },
          { k: '偏财（天荫）', v: p ? fmtPlanet(p) : '—' }
        ];
      },
      gaps: [
        '得财年份逐条应期：资料未载（现有材料只有原则）',
        '投资方向逐条匹配（行业大运）：资料未载专章',
        '财富层次（富格等）完整判定：资料未载可直接套用的条件表'
      ]
    },
    {
      id: 'career', no: '06', name: '事业', sub: '官禄 · 天官 · 行限',
      facts: function (ctx, L) {
        var gl = getHouse(ctx, '官禄');
        return [
          { k: '官禄宫', v: gl ? fmtHouse(gl) + '，守星 ' + ((gl.planets || []).join('、') || '无') + '，宫主 ' + (gl.element || '—') : '—' },
          { k: '天官', v: ctx.tianGuanStar ? fmtPlanet(ctx.tianGuanStar) : '—' },
          { k: '当前大限', v: L.cur ? L.cur.name + '（' + L.cur.branch + '）' + L.cur.startAge + '–' + L.cur.endAge + '岁' : '未载' },
          { k: '职元 / 爵星', v: starNamesWithShensha(ctx, ['职元', '爵星']).join('、') || '无' }
        ];
      },
      gaps: [
        '事业转型节点逐条应期：资料未载',
        '升职年份逐条应期：资料未载系统表',
        '官品职爵完整判定：资料未载完整条件表'
      ]
    },
    {
      id: 'personality', no: '07', name: '性格', sub: '相貌 · 福德 · 命主星性',
      facts: function (ctx) {
        var xs = getHouse(ctx, '相貌'), fd = getHouse(ctx, '福德'), moon = getStar(ctx, '月');
        return [
          { k: '命宫主 / 命度主', v: (ctx.lifeLord || '—') + ' / ' + (ctx.lifeDegreeLord || '—') },
          { k: '身主月', v: moon ? fmtPlanet(moon) : '—' },
          { k: '相貌宫', v: xs ? fmtHouse(xs) + '，守星 ' + ((xs.planets || []).join('、') || '无') : '—' },
          { k: '福德宫', v: fd ? fmtHouse(fd) + '，守星 ' + ((fd.planets || []).join('、') || '无') : '—' }
        ];
      },
      gaps: [
        '内在/外在性格组合细断：资料未载（现有材料只有星性与宫位散条）',
        '个人优势逐条匹配：资料未载完整表'
      ]
    },
    {
      id: 'health', no: '08', name: '健康', sub: '疾厄 · 脏腑 · 受克',
      facts: function (ctx) {
        var je = getHouse(ctx, '疾厄');
        return [
          { k: '疾厄宫', v: je ? fmtHouse(je) + '，守星 ' + ((je.planets || []).join('、') || '无') + '，宫主 ' + (je.element || '—') : '—' },
          { k: '命度主', v: ctx.lifeDegreeStar ? fmtPlanet(ctx.lifeDegreeStar) : '—' },
          { k: '命宫主', v: ctx.lifeLordStar ? fmtPlanet(ctx.lifeLordStar) : '—' },
          { k: '身主月', v: ctx.bodyLordStar ? fmtPlanet(ctx.bodyLordStar) : '—' }
        ];
      },
      gaps: [
        '凶灾应期年份逐条断法：资料未载（现有材料只有原则与散条）',
        '疾病残疾类断语逐条细分（《张果星宗》卷九列目多，知识库仍需逐条补录）：资料未载完整表',
        '意外七条（星命说证 030–036）逐条匹配表：资料未载'
      ]
    }
  ];

  // ---------- analysis ----------
  function analyze(data, charts) {
    charts = charts || {};
    var rawT = charts.tropical || null;
    var rawS = charts.sidereal || null;
    if (!rawT && !rawS && data) {
      if (data.meta && data.meta.zodiacMode === 'sidereal') rawS = data;
      else rawT = data;
    }
    var ctxTRaw = rawT ? buildContext(rawT) : null;
    var ctxSRaw = rawS ? buildContext(rawS) : null;
    if (!ctxTRaw && !ctxSRaw) {
      return {
        ctx: null, limit: null, ctxs: null, limits: null, charts: null, dualComplete: false, aspects: [],
        jinsan: null, limitFacts: null, limitRules: null,
        counts: { direct: 0, derived: 0, fact: 0, match: 0, partial: 0, gaps: 0, rules: 0, basisT: 0, basisS: 0, basisBoth: 0 }
      };
    }
    var ctxs = { tropical: ctxTRaw || ctxSRaw, sidereal: ctxSRaw || ctxTRaw };
    var rawByChart = { tropical: rawT || rawS, sidereal: rawS || rawT };
    var limits = {
      tropical: buildLimitCtx(ctxs.tropical, rawByChart.tropical),
      sidereal: buildLimitCtx(ctxs.sidereal, rawByChart.sidereal)
    };
    var dualComplete = !!(ctxTRaw && ctxSRaw);
    var isSid = !!(data && data.meta && data.meta.zodiacMode === 'sidereal' && ctxSRaw);
    var primary = isSid ? ctxs.sidereal : ctxs.tropical;
    var primaryLimit = isSid ? limits.sidereal : limits.tropical;
    // 尽三只取赤道恒星盘（不得混用黄道今宿盘）
    var jinsan = null;
    if (ctxSRaw && ctxSRaw.zodiacMode === 'sidereal') {
      try { jinsan = computeJinsan(ctxSRaw); } catch (e) { jinsan = null; }
    }
    if (jinsan && limits.sidereal) limits.sidereal.jinsan = jinsan;

    var counts = { direct: 0, derived: 0, fact: 0, match: 0, partial: 0, gaps: 0, rules: 0, basisT: 0, basisS: 0, basisBoth: 0 };
    RULES.forEach(function (r) {
      if (r.kind === 'fact') counts.fact++;
      else if (r.kind === 'direct') { counts.direct++; counts.rules++; }
      else { counts.derived++; counts.rules++; }
      if (r.basis === 'tropical') counts.basisT++;
      else if (r.basis === 'sidereal') counts.basisS++;
      else counts.basisBoth++;
    });

    function safeMatch(r, ctx, L) {
      try { return r.match(ctx, L); } catch (e) { return null; }
    }
    function entryOf(c, e, r) {
      if (e) return { chart: c, status: e.status || (r.kind === 'fact' ? 'fact' : 'match'), detail: e.detail || '' };
      return { chart: c, status: 'none', detail: '该盘盘面未见本条所举条件。' };
    }
    function evalRule(r) {
      var basis = r.basis || 'sidereal';
      if (basis === 'tropical' || basis === 'sidereal') {
        var res = safeMatch(r, ctxs[basis], limits[basis]);
        if (!res) return null;
        var st = res.status || (r.kind === 'fact' ? 'fact' : 'match');
        return {
          rule: r, status: st, detail: res.detail || '', note: res.note || '',
          chart: basis, entries: [{ chart: basis, status: st, detail: res.detail || '' }]
        };
      }
      var eT = safeMatch(r, ctxs.tropical, limits.tropical);
      var eS = safeMatch(r, ctxs.sidereal, limits.sidereal);
      if (!eT && !eS) return null;
      var entries = [entryOf('tropical', eT, r), entryOf('sidereal', eS, r)];
      var rank = { match: 4, partial: 3, derived: 2, fact: 2, none: 0 };
      var best = 'none', bestRank = -1;
      entries.forEach(function (e) {
        var rk = rank[e.status] != null ? rank[e.status] : 1;
        if (rk > bestRank) { bestRank = rk; best = e.status; }
      });
      if (best === 'none') return null;
      return { rule: r, status: best, detail: '', note: '', chart: 'both', entries: entries };
    }

    var aspects = ASPECTS.map(function (a) {
      var list = [];
      RULES.forEach(function (r) {
        if (r.aspect !== a.id) return;
        var x = evalRule(r);
        if (!x) return;
        list.push(x);
      });
      list.forEach(function (x) {
        if (x.rule.kind !== 'fact') {
          if (x.status === 'match') counts.match++;
          else if (x.status === 'partial') counts.partial++;
        }
      });
      var facts;
      if (a.id === 'jinsan') {
        // 尽三只取赤道恒星盘：黄道列留空，不得用回退盘冒充黄道今宿盘
        facts = {
          tropical: [],
          sidereal: (ctxSRaw && a.facts) ? a.facts(ctxSRaw, limits.sidereal) : []
        };
      } else {
        facts = {
          tropical: a.facts ? a.facts(ctxs.tropical, limits.tropical) : [],
          sidereal: a.facts ? a.facts(ctxs.sidereal, limits.sidereal) : []
        };
      }
      var gaps = a.gaps || [];
      counts.gaps += gaps.length;
      var hits = list.filter(function (x) { return x.rule.kind !== 'fact'; }).length;
      return {
        def: a, facts: facts, rules: list, gaps: gaps,
        hits: hits, total: list.length
      };
    });
    return {
      ctx: primary, limit: primaryLimit, ctxs: ctxs, limits: limits,
      charts: rawByChart, dualComplete: dualComplete,
      jinsan: jinsan, aspects: aspects, counts: counts,
      limitFacts: {
        tropical: limitFactsFor(limits.tropical),
        sidereal: limitFactsFor(limits.sidereal)
      },
      limitRules: {
        tropical: limitRulesFor(limits.tropical).concat(limitStaticRules()),
        sidereal: limitRulesFor(limits.sidereal).concat(limitStaticRules())
      }
    };
  }

  // ---------- render ----------
  function kindLabel(k) {
    return k === 'direct' ? '原文条件' : (k === 'derived' ? '据文义' : '盘面核对');
  }
  function statusLabel(s) {
    return s === 'match' ? '条件合' : (s === 'partial' ? '部分合' : '盘面');
  }
  function chartLabel(c) {
    return c === 'tropical' ? '黄道今宿盘' : (c === 'sidereal' ? '赤道恒星盘' : '双盘');
  }
  function basisLabel(b) {
    if (b === 'tropical') return '取黄道今宿盘';
    if (b === 'sidereal') return '取赤道恒星盘';
    if (b === 'both') return '双盘对照';
    return '';
  }
  function chartTagHtml(c) {
    if (!c) return '';
    return '<span class="itp-chart-tag ' + (c === 'tropical' ? 'trop' : (c === 'sidereal' ? 'sid' : 'both')) + '">' +
      esc(chartLabel(c)) + '</span>';
  }
  function rawDocLabel(doc) {
    doc = String(doc || '');
    if (doc === DOC_ANMING) return '原典《星学大成》十二宫安命论';
    if (doc === DOC_ANMING2) return '原典《星学正脉》十二宫安命论';
    if (doc.indexOf('木马') >= 0) {
      return doc.indexOf('raw-') === 0
        ? '今人课程讲义《木马七政四余课程》（非古籍）'
        : '今人课程讲义·木马课程笔记（非古籍）';
    }
    if (doc.indexOf('raw-05-顶的解') === 0) return '今人整理《顶的解》（非古籍）';
    if (doc.indexOf('raw-02-土月') === 0) return '今人文章《土月同躔吉？凶？之论》（非古籍）';
    if (doc.indexOf('raw-02-果老星宗新诠') === 0) return '今人著作·李光浦《果老星宗新诠》（非古籍、非郑氏原断）';
    if (doc.indexOf('raw-02-') === 0) return '原典《张果星宗》';
    if (doc.indexOf('raw-03-天官五星') === 0) return '原典《天官五星》';
    if (doc.indexOf('raw-05-看小限法') === 0) return '今人研习文章·虚中之行（非古籍）';
    if (doc.indexOf('kanpan-') === 0) return '今人汇编《看盘入手》';
    if (doc.indexOf('raw-') === 0) return '原典·' + doc.replace(/^raw-\d+-/, '').replace(/-$/, '');
    var zm = /^zheng-(\d{2})-notes$/.exec(doc);
    if (zm) return '今人注释本·星案 ' + zm[1];
    var zr = /^zheng-(\d{2})$/.exec(doc);
    if (zr) return '星案·郑氏 ' + zr[1];
    if (doc === 'note-05-05') return '笔记·郑氏星案限运流年';
    if (doc === 'note-02-02') return '笔记·郑氏星案断法技巧';
    if (doc === 'note-02-05') return '笔记·果老星宗新诠（占断入手必看·续编）';
    return '';
  }
  function quoteHtml(qu) {
    var rawLabel = rawDocLabel(qu.doc);
    var docBtn = rawLabel
      ? '<button type="button" class="itp-src-btn" data-doc="' + esc(qu.doc) + '">' + esc(rawLabel) + '</button>'
      : '<button type="button" class="itp-src-btn" data-doc="' + esc(qu.doc) + '">详解 ' + esc(qu.doc) + '</button>';
    return '<div class="itp-quote-wrap">' +
      '<blockquote class="itp-quote">“' + esc(qu.t) + '”</blockquote>' +
      '<div class="itp-src">' +
      '<button type="button" class="itp-src-btn" data-item="' + esc(qu.item) + '">细目 ' + esc(qu.item) +
      (ITEM_TITLES[qu.item] ? ' · ' + esc(ITEM_TITLES[qu.item]) : '') + '</button>' +
      docBtn +
      '</div></div>';
  }
  function ruleHtml(x) {
    var r = x.rule;
    var cls = 'itp-rule kind-' + r.kind + ' st-' + x.status;
    var basis = r.basis || x.basis || '';
    var html = '<article class="' + cls + '" data-rule="' + esc(r.id) + '"' +
      (r.basis ? ' data-basis="' + esc(r.basis) + '"' : '') + '>' +
      '<div class="itp-rule-head">' +
      '<span class="itp-kind">' + esc(kindLabel(r.kind)) + '</span>' +
      '<span class="itp-title">' + esc(r.title) + '</span>' +
      (basis ? '<span class="itp-basis">' + esc(basisLabel(basis)) + '</span>' : '') +
      '<span class="itp-st">' + esc(statusLabel(x.status)) + '</span>' +
      '</div>';
    var entries = x.entries && x.entries.length ? x.entries
      : (x.detail ? [{ chart: x.chart || r.basis || '', status: x.status, detail: x.detail }] : []);
    if (entries.length) {
      html += '<div class="itp-entries">' + entries.map(function (e) {
        return '<div class="itp-entry' + (e.status === 'none' ? ' none' : '') + '">' +
          chartTagHtml(e.chart) +
          '<div class="itp-detail">' + esc(e.detail) + '</div></div>';
      }).join('') + '</div>';
    }
    if (r.quotes && r.quotes.length) {
      html += '<div class="itp-quotes">' + r.quotes.map(quoteHtml).join('') + '</div>';
    }
    return html + '</article>';
  }
  function factsGroupHtml(chart, facts) {
    if (!facts || !facts.length) return '';
    return '<div class="itp-facts-group"><div class="itp-facts-head">' + chartTagHtml(chart) + '</div>' +
      facts.map(function (f) {
        return '<div class="itp-fact"><span class="k">' + esc(f.k) + '</span><span class="v">' + esc(f.v) + '</span></div>';
      }).join('') + '</div>';
  }
  function aspectHtml(a) {
    var hits = a.rules.filter(function (x) { return x.rule.kind !== 'fact'; }).length;
    var facts = a.facts || {};
    var factsHtml = '<div class="itp-facts itp-facts-dual">' +
      factsGroupHtml('tropical', facts.tropical) + factsGroupHtml('sidereal', facts.sidereal) + '</div>';
    var rulesHtml = a.rules.map(ruleHtml).join('');
    var gapsHtml = a.gaps.length ? '<div class="itp-gaps"><div class="itp-gaps-title">资料未载 / 待补</div><ul>' +
      a.gaps.map(function (g) { return '<li>' + esc(g) + '</li>'; }).join('') + '</ul></div>' : '';
    var noneHtml = '';
    if (!hits && !a.rules.length) {
      noneHtml = '<div class="itp-none">双盘均未见该方面可套用的现有明文条件；资料未载者不作断语。</div>';
    }
    var quoteCount = a.rules.reduce(function (n, x) { return n + ((x.rule.quotes || []).length); }, 0);
    var countText = a.def.id === 'starmood'
      ? esc(a.def.sub) + ' · 明文条文 ' + quoteCount + ' 句'
      : esc(a.def.sub) + ' · 条文 ' + hits + ' 条';
    return '<section class="card itp-aspect" id="itp-' + a.def.id + '">' +
      '<header class="card-head itp-head">' +
      '<h3><span class="itp-no">' + esc(a.def.no) + '</span>' + esc(a.def.name) + '</h3>' +
      '<span class="itp-count">' + countText + '</span>' +
      '</header>' +
      factsHtml +
      noneHtml + '<div class="itp-rules">' + rulesHtml + '</div>' + gapsHtml +
      '</section>';
  }
  var NS_ORDER = ['子', '丑', '寅', '卯', '辰', '巳', '午', '未', '申', '酉', '戌', '亥'];
  var NS_FOCUS = [
    { key: '天雄', label: '天雄' },
    { key: '阳刃', label: '阳刃（羊刃）' },
    { key: '地雌', label: '地雌' },
    { key: '大杀', label: '大杀（飞廉同组）' }
  ];
  function nsNameLabel(name) {
    if (name === '阳刃') return '阳刃（羊刃）';
    if (name === '大杀') return '大杀（飞廉同组）';
    return name;
  }
  function nsRelBits(n) {
    var bits = [];
    if (n.relLimit) bits.push('与大限' + n.relLimit);
    if (n.relLife) bits.push('与命宫' + n.relLife);
    if (n.natalSame) bits.push('叠原局同名');
    return bits;
  }
  function nsEntryText(n) {
    var bits = nsRelBits(n);
    return nsNameLabel(n.name) + '在' + n.branch + (n.houseName ? '·' + n.houseName : '') +
      (bits.length ? '（' + bits.join('，') + '）' : '');
  }
  function nsByBranchText(L) {
    var arr = (L && L.nowShenshaList) || [];
    if (!arr.length) return '';
    var map = {};
    arr.forEach(function (n) { (map[n.branch] = map[n.branch] || []).push(n); });
    return NS_ORDER.filter(function (br) { return map[br] && map[br].length; }).map(function (br) {
      var hname = map[br][0].houseName;
      return br + (hname ? '·' + hname : '') + '：' + map[br].map(function (n) { return n.name; }).join('、');
    }).join('；');
  }
  function nsFocusText(L) {
    var arr = (L && L.nowShenshaList) || [];
    return NS_FOCUS.map(function (k) {
      var hits = arr.filter(function (n) { return n.name === k.key; });
      if (!hits.length) return k.label + '表未见';
      return k.label + '在' + hits.map(function (n) {
        return n.branch + (n.houseName ? '·' + n.houseName : '') + (nsRelBits(n).length ? '（' + nsRelBits(n).join('，') + '）' : '');
      }).join('、');
    }).join('；');
  }
  function nsRelList(L) {
    var arr = (L && L.nowShenshaList) || [];
    return arr.filter(function (n) { return n.relLimit || n.relLife || n.natalSame; });
  }
  function limitFactsFor(L) {
    var facts = [];
    if (!L) return [{ k: '当前行限', v: '资料未载' }];
    if (L.cur) {
      facts.push({ k: '当前大限', v: L.cur.name + '宫（' + L.cur.branch + '）' + L.cur.startDate + ' → ' + L.cur.endDate + '，' + L.cur.startAge + '–' + L.cur.endAge + ' 岁' });
      facts.push({ k: '限宫主 / 守星', v: (L.limitLord || '—') + ' / ' + (L.limitStars.join('、') || '无') });
      facts.push({ k: '限度', v: (L.limitNow.text || L.limitNow.xiu || '—') + '，宿度主 ' + (L.limitXiuElem || '—') });
      facts.push({ k: '换限', v: L.changeFirstYear ? '换限第一年（' + L.cur.startDate + ' 起）' : '非换限第一年' });
    } else {
      facts.push({ k: '当前大限', v: '资料未载（未启用流年或盘面缺大限）' });
    }
    if (L.jinsan) {
      var js = L.jinsan;
      var jsRoleOf = function (star, elemOverride) {
        var elem = elemOverride || starWuXing(star);
        var role = jinsanRoleOfElem(js, elem) || '—';
        var rel = '';
        if (js.yong && js.yong.elem && elem) {
          if (elem === js.yong.elem) rel = '用神本气';
          else if (GEN[elem] === js.yong.elem) rel = '生用神';
          else if (KE[elem] === js.yong.elem) rel = '克用神';
          else if (GEN[js.yong.elem] === elem) rel = '泄用神';
          else if (KE[js.yong.elem] === elem) rel = '用神所克';
        }
        return (elem ? elem + '·' : '') + role + (rel ? '（' + rel + '）' : '');
      };
      facts.push({
        k: '尽三喜忌（赤道恒星盘，参与行限流年）',
        v: jinsanSummaryText(js) + '。尽三只取赤道恒星盘，不得混用黄道今宿盘；行限与流年皆须承接此喜忌（据今人课程讲义《木马七政四余课程》第13～14课原则，离线初判）。'
      });
      var jsRoles = [];
      if (L.limitLord) jsRoles.push('限宫主 ' + L.limitLord + ' → ' + jsRoleOf(L.limitLord));
      if (L.limitXiuElem) jsRoles.push('限度主 ' + L.limitXiuElem + ' → ' + jsRoleOf(L.limitXiuElem));
      if (L.xxLord) jsRoles.push('小限主 ' + L.xxLord + ' → ' + jsRoleOf(L.xxLord));
      if (L.nowStarObjs && L.nowStarObjs.length) {
        jsRoles.push('流年星：' + L.nowStarObjs.map(function (n) {
          return n.name + ' → ' + jsRoleOf(n.name, n.elem);
        }).join('、'));
      }
      facts.push({
        k: '行限流年承接尽三喜忌',
        v: (jsRoles.join('；') || '当前限运星曜未载') +
          '。属尽三喜/用神者生助则顺，克用神者（尤忌星）须防；余奴犯限（限如路，不喜被克被犯）亦主挫折；喜忌以尽三为主，神煞、四时与全盘合参。'
      });
    }
    if (L.dingxing && L.dingxing.hasRange) {
      var dxs = L.dingxing.stars || [];
      if (dxs.length) {
        var dxFact = dxs.map(function (x) {
          var t = x.name + '（' + (x.xiu || '—') + '，' + x.branch + (x.houseName ? '·' + x.houseName : '') + '，' + x.elem +
            (x.relLife ? '，与命度主' + x.relLife : '') +
            (x.gap != null ? '，距当前限度 ' + Number(x.gap).toFixed(2) + '°' : '') +
            (x.passed === true ? '，限度已过（已顶）' : (x.passed === false && x.remain != null ? '，限度未到（约差 ' + Number(x.remain).toFixed(2) + '°）' : '')) + '）';
          return t;
        }).join('、');
        facts.push({
          k: '本年顶星（限行顶度）',
          v: '本年限度自 ' + (L.dingxing.start || '—') + ' 逆行至 ' + (L.dingxing.end || '—') + '（约 ' + Number(L.dingxing.span).toFixed(2) + '°），顶到本命 ' + dxFact
        });
      } else {
        facts.push({
          k: '本年顶星（限行顶度）',
          v: '本年限度所行范围 ' + (L.dingxing.start || '—') + ' → ' + (L.dingxing.end || '—') + ' 未见本命星曜之度（非顶星）'
        });
      }
    }
    if (L.taiSui) {
      facts.push({ k: '流年太岁', v: L.taiSui + '（' + L.taiBranch + '）' + (L.taiRel ? '，与大限宫：' + L.taiRel : '') + (L.taiLifeRel ? '；与命宫：' + L.taiLifeRel : '；与命宫无填冲钓') });
    }
    if (L.xx && L.xx.branch) {
      var xxAge = (L.xx.age != null) ? '，小限岁 ' + L.xx.age + '（生日换限；流年虚岁 ' + (L.nowAge != null ? L.nowAge : '—') + '）' : '（生日换限）';
      facts.push({ k: '小限', v: L.xx.branch + (L.xxHouse ? '·' + L.xxHouse.name : '') + xxAge });
    }
    if (L.yx && L.yx.branch) facts.push({ k: '月限', v: L.yx.branch + (L.yxHouse ? '·' + L.yxHouse.name : '') });
    if (L.nowStarsInLimit && L.nowStarsInLimit.length) facts.push({ k: '流年星入限宫', v: L.nowStarsInLimit.join('、') });
    if (L.nowPillar) {
      facts.push({
        k: '流年四柱 / 月令',
        v: (L.nowPillars || []).join(' ') + '（流年 ' + L.nowPillar + '，年干 ' + (L.nowGan || '—') +
          '；流年月支 ' + (L.nowMonthBranch || '—') + (L.nowSeason ? '·' + L.nowSeason + '令' : '') + '）'
      });
    }
    if (L.nowShenshaList && L.nowShenshaList.length) {
      var nsFactsRel = nsRelList(L);
      facts.push({
        k: '流年神煞（按支，引擎流年神煞表）',
        v: nsByBranchText(L) + '（流年' + (L.nowPillar || '—') + '干支、月支、月时神煞表所载）'
      });
      facts.push({
        k: '流年神煞加临命限与原局叠并',
        v: '重点：' + nsFocusText(L) +
          '；与大限/命宫成填冲钓或与原局同名叠并：' + (nsFactsRel.map(nsEntryText).join('、') || '无')
      });
    } else if (L.hasNow) {
      facts.push({ k: '流年神煞（按支，引擎流年神煞表）', v: '本盘未取得流年神煞表' });
    }
    if (L.luBranch) {
      facts.push({
        k: '流年天禄（郑氏星案取用）',
        v: '流年' + (L.nowPillar || '—') + '，年干' + (L.nowGan || '—') + ' → 天禄在' + L.luBranch +
          '；与大限宫' + (L.cur ? L.cur.branch : '—') + '：' + (L.luRelLimit || '无填冲钓') +
          '；与命宫' + (L.lifeBranch || '—') + '：' + (L.luRelLife || '无填冲钓') +
          (L.luRelLimit === '填' ? '（天禄正落限上；原案案02「流年天禄在限」为喜，仍须合看流年冲对与神煞，作喜中之惧）' : '') +
          '。原案以今岁干支取天禄/禄元/禄马，不说「太岁」。'
      });
    }
    if (L.nowStarObjs && L.nowStarObjs.length) {
      var nsFactText = L.nowStarObjs.map(function (n) {
        var bits = [n.name + '（' + n.branch + (n.houseName ? '·' + n.houseName : '') + '，' + (n.elem || '—')];
        if (n.xiu) bits.push('躔' + n.xiu);
        if (n.state) bits.push(n.state);
        if (n.status && n.status.length) bits.push(n.status.join('/'));
        if (n.retro) bits.push('退行/未顺');
        if (n.posLimit) bits.push('与大限' + n.posLimit);
        if (n.posLife) bits.push('与命宫' + n.posLife);
        if (n.relLife) bits.push('与命度主' + n.relLife);
        return bits.join('，') + '）';
      }).join('、');
      facts.push({ k: '流年星曜（宫宿状态及与限关系）', v: nsFactText });
    }
    if (L.xxBranch) {
      facts.push({ k: '命主属性', v: (L.lifeDegreeLord || '—') + (L.lifeElem ? '（' + L.lifeElem + '，取命度主）' : '') });
      var natalIn = [], natalAspect = [];
      (L.xxNatalOrbit || []).forEach(function (x) {
        var t = x.name + '（' + x.branch + '·' + x.houseName + '·' + x.pos + '，' + x.elem + (x.relLife ? '，' + x.relLife : '') + '）';
        if (x.pos === '本宫') natalIn.push(x.name + '（' + x.elem + '）'); else natalAspect.push(t);
      });
      facts.push({
        k: '小限宫星体（一层）',
        v: '本宫：' + (natalIn.join('、') || '无') + '；对宫/三合：' + (natalAspect.join('、') || '无')
      });
      if (L.xxLord) {
        var lordPos = L.xxLordNatal
          ? '本命在 ' + L.xxLordNatal.branch + '·' + (L.xxLordNatal.houseName || '—') + (L.xxLordNatal.xiu ? '，躔' + L.xxLordNatal.xiu : '')
          : '本命盘未见该星';
        facts.push({ k: '本命小限宫主（年主星）', v: L.xxLord + '（' + L.xxLordElem + '）' + '，' + lordPos });
        var lordStars = (L.xxLordNatalStars || []).map(function (x) {
          return x.name + '（' + x.branch + '·' + x.houseName + '·' + x.pos + '，' + x.elem + '，' + x.relLord + '）';
        });
        facts.push({
          k: '本命小限主结构（二层）',
          v: '同宫/对宫/三合：' + (lordStars.join('、') || '无') +
            '；原局克星：' + ((L.xxLordHarmNatalText || []).join('、') || '无') +
            '；印救：' + ((L.xxLordNatalSupport || []).map(function (x) { return x.name + '（' + x.elem + '）'; }).join('、') || '无') +
            (L.xxLordSameAsLifeLord ? '；小限主与命度主同星' : '')
        });
      }
      function fmtNowOrbit(arr, relKey) {
        return arr.map(function (n) {
          var bits = [n.name + '（' + n.branch + (n.houseName ? '·' + n.houseName : '') + '·' + n.pos + '，' + n.elem];
          if (n[relKey]) bits.push(n[relKey]);
          if (n.exact) bits.push(n.exact);
          if (n.harms && n.harms.length) bits.push('克应：' + n.harms.join('/'));
          return bits.join('，') + '）';
        }).join('、');
      }
      if (L.hasNow) {
        facts.push({
          k: '小限宫感应流星（三层）',
          v: (L.nowInXx && L.nowInXx.length) ? fmtNowOrbit(L.nowInXx, 'relLife') : '流年星未入小限宫本宫/对宫/三合'
        });
        facts.push({
          k: '本命小限主感应流星（四层）',
          v: (L.nowAroundXxLord && L.nowAroundXxLord.length) ? fmtNowOrbit(L.nowAroundXxLord, 'relLord') : '流年星未会本命小限主所在宫本宫/对宫/三合'
        });
        if (L.xxLord) {
          if (L.nowXxLord) {
            var nxb = L.nowXxLord;
            var o1 = fmtNowOrbit(L.nowXxLordOrbit || [], 'relLord');
            var o2 = fmtNowOrbit(L.nowXxLordNatalOrbit || [], 'relLord');
            facts.push({
              k: '流年小限主（五层）',
              v: '流年小限主' + L.xxLord + '（' + L.xxLordElem + '）在 ' + nxb.branch + (nxb.houseName ? '·' + nxb.houseName : '') +
                (nxb.xiu ? '，躔' + nxb.xiu : '') + '；流年同宫/对宫/三合：' + (o1 || '无') + '；原局同宫/对宫/三合：' + (o2 || '无')
            });
          } else {
            facts.push({ k: '流年小限主（五层）', v: '流年盘未见小限主星' + L.xxLord + '（' + L.xxLordElem + '）' });
          }
        }
        var flags = [];
        flags.push('小限宫流星' + (L.xxNowHarm ? '见克应' : '未见克应'));
        flags.push('本命小限主' + (L.xxLordHarmFlag ? '见克应' : '未见克应'));
        flags.push('流年小限主' + (L.nowXxLordHarmFlag ? '见凶星克应' : '未见凶星克应'));
        facts.push({ k: '三层判据（今人文章）', v: flags.join('；') + (L.xxLordSameAsLifeLord ? '；原文谓小限主同命度主之结构约 12 年两次，并非年年出事' : '') + '（仅作研究提示，非确定性断言）' });
      }
    }
    return facts;
  }
  function limitRulesFor(L) {
    if (!L) return [];
    var rules = [];
    if (L.jinsan) {
      var jsL = L.jinsan;
      var yTxt = jsL.yong ? (jsL.yong.name + '（' + jsL.yong.elem + '）') : '未定';
      rules.push({
        kind: 'derived', status: 'match', title: '行限流年承接尽三喜忌（赤道恒星盘）',
        detail: '尽三用神 ' + yTxt + '，' + (jsL.statusFull || jsL.status) + '；' + jsL.degreeAdj +
          '。当前大限' + (L.cur ? L.cur.name + '宫（' + L.cur.branch + '）' : '—') +
          '，限宫主 ' + (L.limitLord || '—') + '、限度主 ' + (L.limitXiuElem || '—') + '、小限主 ' + (L.xxLord || '—') +
          ' 及流年星皆按尽三喜忌衡其助/忌（生用/护喜为助，克用神尤忌星须防；见「行限流年」栏「行限流年承接尽三喜忌」）；余奴犯限为独立原则，主挫折（限如路，不喜被克被犯）。属据文义承接，非原文逐条。',
        quotes: [
          q('喜忌只在尽三定，月令是所有五行力量的基础', '02-3', DOC_MUMA, '木马七政四余课程·第15课'),
          q('余奴犯限一般代表挫折。比如走角木度，而气在角或者气在四木之度。', '05-4', DOC_MUMA, '木马七政四余课程·第14课'),
          q('余奴犯限主挫折（限如路，为独立整体，不喜被克被犯）', '02-1')
        ]
      });
    }
    if (L.taiRel === '冲') {
      rules.push({
        kind: 'direct', status: 'match', title: '太岁冲大限宫',
        detail: '流年太岁' + L.taiSui + '（' + L.taiBranch + '）冲大限宫' + (L.cur ? L.cur.branch + '·' + L.cur.name : '') + '。',
        quotes: [q('行限须防太岁冲，不能克破亦凶', '05-4')]
      });
    }
    if (L.changeFirstYear && L.cur) {
      rules.push({
        kind: 'derived', status: 'match', title: '换限之交',
        detail: '大限于' + L.cur.startDate + '交入' + L.cur.name + '宫，尚在换限第一年。原文并明言据文义。',
        quotes: [q('换限、换度：大限交度、小限交宫，为事业转折之期', '07-5')]
      });
    }
    if (L.dingxing && L.dingxing.hasRange) {
      var dxs = L.dingxing.stars || [];
      if (dxs.length) {
        var dxText = dxs.map(function (x) {
          return x.name + '（' + (x.xiu || '—') + '，' + x.branch + (x.houseName ? '·' + x.houseName : '') + '，' + x.elem +
            (x.relLife ? '，与命度主' + x.relLife : '') +
            (x.gap != null ? '，距当前限度 ' + Number(x.gap).toFixed(2) + '°' : '') +
            (x.passed === true ? '，本年限度已过其度（已顶）' : (x.passed === false && x.remain != null ? '，本年限度尚未到其度（约差 ' + Number(x.remain).toFixed(2) + '°）' : '')) + '）';
        }).join('、');
        rules.push({
          kind: 'derived', status: 'derived', title: '本年顶星（限行顶度）',
          detail: '本年限度自 ' + (L.dingxing.start || '—') + ' 逆行至 ' + (L.dingxing.end || '—') + '（约 ' + Number(L.dingxing.span).toFixed(2) + '°），经过本命星曜之度，属本年「限行顶度」（顶星）：' + dxText +
            '。顶星本义为限行顶到本命星曜所躔之度，吉凶看所顶之星星性、原守、流年、太岁之生克，不可见顶即断吉凶；对宫对度属「冲」、三方属「钓（对照）」，均不作顶星；古籍过/脱/差/离为特定语境宽差，不设统一 ±1° 扩顶。今人整理《顶的解》（非古籍）另校五种表述：限行到本命度称顶度/「明顶」；炁星不在行限中而在行限同络上称「暗顶」（同络非三方钓）；称月为天官有生官「顶度」属天官法；软件按命度五行同度标「顶」；均属解释非起例，本栏自动核对仍按狭义。',
          quotes: [
            q('凡限行顶度，看所顶之星与原守、流年、太岁之生克', '05-5'),
            q('原吉凶星顶度，又当以情之轻重分祸福之大小', '05-5'),
            q('星受克者，限行顶度处必死', '05-5'),
            q('大限行井，谓之顶度', '05-5', DOC_DINGDE),
            q('炁星虽不在行限中、但在行限的同络上，则称“暗顶”', '05-5', DOC_DINGDE)
          ]
        });
      } else {
        rules.push({
          kind: 'fact', status: 'fact', title: '本年顶星（限行顶度）',
          detail: '本年限度自 ' + (L.dingxing.start || '—') + ' 逆行至 ' + (L.dingxing.end || '—') + '（约 ' + Number(L.dingxing.span).toFixed(2) + '°），所行范围未见本命星曜之度，本年无顶星。',
          quotes: [q('凡限行顶度，看所顶之星与原守、流年、太岁之生克', '05-5')]
        });
      }
    }
    if (L.xxBranch) {
      rules.push({
        kind: 'derived', status: 'derived', title: '小限与生日换限',
        detail: '流年' + (L.nowDate || '—') + '，小限在' + L.xxBranch + (L.xxHouse ? '·' + L.xxHouse.name : '') +
          (L.xx && L.xx.age != null ? '（小限岁 ' + L.xx.age + '，按生日换限；流年虚岁 ' + (L.nowAge != null ? L.nowAge : '—') + '）' : '（按生日换限）') +
          '；自命宫起，财帛、兄弟宫依次数，逢生日始换下一宫。今人文章之说，非古籍。',
        quotes: [xq('小限宫的排法（从命宫起，财宫、兄弟宫依次数，生日换限。）', '05-7'), q('才逢生日即交过', '05-6')]
      });
      var natalIn = [], natalAspect = [];
      (L.xxNatalOrbit || []).forEach(function (x) {
        if (x.pos === '本宫') natalIn.push(x.name + '（' + x.elem + '）');
        else natalAspect.push(x.name + '（' + x.branch + '·' + x.houseName + '·' + x.pos + '，' + x.elem + '）');
      });
      if (natalIn.length || natalAspect.length) {
        rules.push({
          kind: 'derived', status: 'derived', title: '小限宫星体（第一层）',
          detail: '本命小限宫' + L.xxBranch + (L.xxHouse ? '·' + L.xxHouse.name : '') + '：本宫见 ' + (natalIn.join('、') || '无') +
            '；对宫/三合见 ' + (natalAspect.join('、') || '无') + '。',
          quotes: [xq('本命小限宫星体', '05-7')]
        });
      }
      if (L.xxLord) {
        var lordPos = L.xxLordNatal
          ? '本命在' + L.xxLordNatal.branch + '·' + (L.xxLordNatal.houseName || '—') + (L.xxLordNatal.xiu ? '，躔' + L.xxLordNatal.xiu : '')
          : '本命盘未见该星';
        var harmNatal = L.xxLordHarmNatalText || [];
        var lordDetail = '小限宫主（年主星）' + L.xxLord + '（' + L.xxLordElem + '）' + lordPos + '。';
        if (harmNatal.length) lordDetail += '原局克星：' + harmNatal.join('、') + '，属「本命小限主见凶」之象。';
        if ((L.xxLordNatalSupport || []).length) {
          lordDetail += '原局印救：' + L.xxLordNatalSupport.map(function (x) { return x.name + '（' + x.elem + '，' + x.pos + '）'; }).join('、') + '。';
        }
        if (harmNatal.length) lordDetail += '仅据五行生克列盘面征象，须合大限全盘，不作确定性断言。';
        rules.push({
          kind: 'derived', status: harmNatal.length ? 'partial' : 'derived',
          title: '本命小限宫主（年主星·第二层）',
          detail: lordDetail,
          quotes: harmNatal.length
            ? [xq('本命小限宫主结构', '05-7'), xq('西方占星称之为年主星', '05-7'), xq('本命小限主见凶', '05-7')]
            : [xq('本命小限宫主结构', '05-7'), xq('西方占星称之为年主星', '05-7')]
        });
      }
      if (L.hasNow) {
        var nowIn = L.nowInXx || [];
        if (nowIn.length) {
          var harmful = nowIn.filter(function (n) { return n.harms && n.harms.length; });
          var t1 = nowIn.map(function (n) {
            return n.name + '（' + n.branch + (n.houseName ? '·' + n.houseName : '') + '·' + n.pos + '，' + n.elem +
              (n.relLife ? '，' + n.relLife : '') + (n.harms && n.harms.length ? '，' + n.harms.join('/') : '') + '）';
          }).join('、');
          rules.push({
            kind: 'derived', status: harmful.length ? 'partial' : 'derived',
            title: '小限宫感应流星（第三层）',
            detail: '流年星入小限宫及对宫/三合：' + t1 + '。' +
              (harmful.length
                ? '其中见克命度主或克原局星之应，属文中「小限宫流星出凶」之象；仅作盘面条件提示，非确定性吉凶/死亡断言。'
                : '未见克命度主或克原局星之应。'),
            quotes: harmful.length
              ? [xq('小限宫感应的流星', '05-7'), xq('小限宫流星出凶', '05-7')]
              : [xq('小限宫感应的流星', '05-7')]
          });
        }
        var around = L.nowAroundXxLord || [];
        if (around.length) {
          var harmful2 = around.filter(function (n) { return n.harms && n.harms.length; });
          var t2 = around.map(function (n) {
            return n.name + '（' + n.branch + (n.houseName ? '·' + n.houseName : '') + '·' + n.pos + '，' + n.elem +
              (n.relLord ? '，' + n.relLord : '') + (n.exact ? '，' + n.exact : '') +
              (n.harms && n.harms.length ? '，' + n.harms.join('/') : '') + '）';
          }).join('、');
          var supportBroken = L.xxSupportBroken || [];
          rules.push({
            kind: 'derived', status: harmful2.length || supportBroken.length ? 'partial' : 'derived',
            title: '本命小限主感应流星（第四层）',
            detail: '围绕本命小限主' + L.xxLord + '所在宫（对宫/三合）之流年星：' + t2 + '。' +
              (supportBroken.length ? '另见印救受克：' + supportBroken.join('、') + '。' : '') +
              (harmful2.length || supportBroken.length
                ? '属文中「本命小限主见凶」之象；须配合大限与其他流星，不作确定性断言。'
                : '未见直接克破本命小限主或印星。'),
            quotes: harmful2.length || supportBroken.length
              ? [xq('本命小限主感应的流星', '05-7'), xq('本命小限主见凶', '05-7')]
              : [xq('本命小限主感应的流星', '05-7')]
          });
        }
        if (L.nowXxLord) {
          var orbitNow = L.nowXxLordOrbit || [];
          var orbitNatal = L.nowXxLordNatalOrbit || [];
          var combined = orbitNow.concat(orbitNatal);
          var harmful3 = combined.filter(function (n) { return n.harms && n.harms.length; });
          var tNow = orbitNow.map(function (n) {
            return n.name + '（' + n.branch + '·' + n.pos + '，' + n.elem + (n.relLord ? '，' + n.relLord : '') +
              (n.exact ? '，' + n.exact : '') + (n.harms && n.harms.length ? '，' + n.harms.join('/') : '') + '）';
          }).join('、') || '无';
          var tNatal = orbitNatal.map(function (n) {
            return n.name + '（' + n.branch + '·' + n.houseName + '·' + n.pos + '，' + n.elem + (n.relLord ? '，' + n.relLord : '') +
              (n.exact ? '，' + n.exact : '') + (n.harms && n.harms.length ? '，' + n.harms.join('/') : '') + '）';
          }).join('、') || '无';
          rules.push({
            kind: 'derived', status: harmful3.length ? 'partial' : 'derived',
            title: '流年小限主（第五层）',
            detail: '流年小限主' + L.xxLord + '（' + L.xxLordElem + '）在' + L.nowXxLord.branch + (L.nowXxLord.houseName ? '·' + L.nowXxLord.houseName : '') +
              (L.nowXxLord.xiu ? '，躔' + L.nowXxLord.xiu : '') + '；流年同宫/对宫/三合：' + tNow + '；原局同宫/对宫/三合：' + tNatal + '。' +
              (harmful3.length
                ? '见克流年小限主之星或精准合冲，属文中「流年小限主见凶星」之象；本命小限主感应与当年事件有关，流年小限主感应多与具体应期有关（今人文章，小限主为日月金水火时较成立）。仅作研究提示，不作确定性宿命/死亡断言。'
                : '未见克流年小限主之凶星。'),
            quotes: harmful3.length
              ? [xq('流年小限主感应的流星', '05-7'), xq('流年小限主见凶星', '05-7'), xq('本命小限主的相关星体感应，与当年事件有关系。而流年小限主，往往与具体事件的应期有关系。', '05-7')]
              : [xq('流年小限主感应的流星', '05-7')]
          });
        }
      }
      if (L.xxLordSameAsLifeLord) {
        rules.push({
          kind: 'derived', status: 'derived', title: '小限主与命度主同星',
          detail: '本命小限宫主' + L.xxLord + '与命度主同星。原文举三例皆同，但明言这种结构约 12 年两次，须配合大限与其他流星组合，并非年年都会出事，不可见同星即断凶。',
          quotes: [xq('这种结构，12年里也就两次', '05-7')]
        });
      }
      if (L.hasNow && L.xxNowHarm && L.xxLordHarmFlag && L.nowXxLordHarmFlag) {
        rules.push({
          kind: 'derived', status: 'partial', title: '小限三层同见克应（非确定性提示）',
          detail: '按今人文章三层判据，本盘小限宫流星、本命小限主、流年小限主三层皆见克应，属原文所谓「小限宫流星出凶、本命小限主见凶、流年小限主见凶星」之组合。原文强调须配合大限与其他流星、征象越强越易应，并非年年出事；且文章为今人研习心得，非古籍。此处仅作传统文化研究提示，不作确定性宿命或死亡断言。',
          quotes: [xq('小限宫流星出凶', '05-7'), xq('本命小限主见凶', '05-7'), xq('流年小限主见凶星', '05-7'), xq('五行生克，星体运行才是七政的真正基础', '05-7')]
        });
      }
    }
    // ---- 郑氏星案限运流年取法（原断分层；专题笔记 note-05-05） ----
    if (L.hasNow && L.luBranch) {
      var luWhere = L.luRelLimit === '填'
        ? '正落大限宫' + (L.cur ? L.cur.branch : '')
        : (L.luRelLimit ? '与大限宫' + (L.cur ? L.cur.branch : '') + '成' + L.luRelLimit : '与大限宫无填冲钓');
      var luLifeWhere = L.luRelLife === '填'
        ? '落命宫' + (L.lifeBranch || '')
        : (L.luRelLife ? '与命宫' + (L.lifeBranch || '') + '成' + L.luRelLife : '与命宫无填冲钓');
      rules.push({
        kind: 'derived', status: 'derived', title: '流年天禄（郑氏星案取用）',
        detail: '今岁' + L.nowPillar + '，年干' + L.nowGan + '，流年天禄在' + L.luBranch + '（十干禄：甲寅、乙卯、丙戊巳、丁己午、庚申、辛酉、壬亥、癸子）；' +
          luWhere + '，' + luLifeWhere + '。原案案02以「流年天禄在限」为添丁转职之喜，同时见「流土对冲」仍断「喜中之惧」；' +
          '案02又谓禄元对照可「假杀为权」。天禄只作流年取用之一，不脱离限路、流星、神煞独断。',
        quotes: [
          q('参之今岁丙辰，流年天禄在限（丙禄在巳）', '05-7', 'zheng-02'),
          q('惟流土对冲，犹未免喜中之惧也', '05-7', 'zheng-02'),
          q('过此一二载禄元对照，而假杀为权，其名愈显', '05-7', 'zheng-02')
        ]
      });
    }
    if (L.hasNow && L.nowStarObjs && L.nowStarObjs.length) {
      var relStars = L.nowStarObjs.filter(function (n) { return n.posLimit || n.retro; });
      var relText = L.nowStarObjs.map(function (n) {
        var bits = [n.name + '（' + n.branch + (n.houseName ? '·' + n.houseName : '')];
        if (n.posLimit) bits.push('与大限' + n.posLimit);
        if (n.posLife) bits.push('与命宫' + n.posLife);
        if (n.relLife) bits.push('与命度主' + n.relLife);
        if (n.state) bits.push(n.state);
        if (n.retro) bits.push('退行/未顺');
        return bits.join('，') + '）';
      }).join('、');
      rules.push({
        kind: 'derived', status: 'derived',
        title: '流年流星入限/冲钓/退行（郑氏星案取用）',
        detail: '流年星曜与限关系：' + relText + '。' +
          (relStars.length ? '其中入限/对限/三合或退行未顺者：' + relStars.map(function (n) { return n.name + (n.posLimit ? '（' + n.posLimit + '）' : '') + (n.retro ? '退行/未顺' : ''); }).join('、') + '。' : '') +
          '原案以「今岁流星」入限、对冲、流煞往来、退行未顺断逐年动静：案35今岁流星空有夏间之喜，奈天雄在限、阳刃亦同；案02流土对冲为喜中之惧；案29流上退行宜株守；案38时下流星未顺。' +
          '流年星关系只列盘面征象，吉凶仍须合限路强弱、生克与神煞；原案不用「顶星」「太岁」字样。',
        quotes: [
          q('观之今岁流星，夏间则当有喜，奈天雄在限，阳刃亦同', '05-7', 'zheng-35'),
          q('惟流土对冲，犹未免喜中之惧也', '05-7', 'zheng-02'),
          q('今岁秋冬，流上退行，犹不宜妄动，株守为上', '05-7', 'zheng-29'),
          q('但时下流星未顺', '05-7', 'zheng-38')
        ]
      });
    }
    if (L.cur) {
      rules.push({
        kind: 'derived', status: L.changeFirstYear ? 'partial' : 'derived',
        title: '郑氏限路取用（限宫/限主/限度主与交送）',
        detail: '当前限路：大限' + L.cur.name + '宫（' + L.cur.branch + '），限宫主' + (L.limitLord || '—') +
          '，限度 ' + (L.limitNow.text || L.limitNow.xiu || '—') + '（宿度主 ' + (L.limitXiuElem || '—') + '）' +
          (L.changeFirstYear ? '，本年为换限第一年（初交之际）' : '') +
          '。原案先看限宫、限主、限度主得地与生克（如限主升殿、命限俱力、限主受伤于木、限度主弱），' +
          '逢出 X 入 Y、交送、初交则断「喜中之惧」「得中之失」，须合流年流煞。',
        quotes: [
          q('四十六出翼人张，交送之际，固不可不谨', '05-1', 'zheng-02'),
          q('限于戌亥交送未定之际，况加流煞往来', '05-7', 'zheng-12'),
          q('限主升殿', '05-1', 'zheng-13'),
          q('命限俱力', '05-1', 'zheng-23')
        ]
      });
    }
    if (L.hasNow) {
      var nsRuleBy = nsByBranchText(L);
      var nsRuleRel = nsRelList(L);
      rules.push({
        kind: 'derived', status: 'derived',
        title: '流年神煞叠加与季节月令（郑氏星案取用）',
        detail: '原案流年神煞重「加临何处」（在命、在限、对照）并与原局神煞叠并看轻重（如案16「今岁天雄在限，阳刃地雌在未」、案35「天雄在限，阳刃亦同」、案32「羊刃在命，天雄在限……六月飞廉加限七月加身」）；应期以春夏秋冬或月份断（如案01「秋末冬初，谨之则吉。来岁春夏之间，亦然」）。双鱼戏水注谓「此处流年郑氏未以流月断之，而直接以四时断之」属今人注家语，非原断。' +
          (nsRuleBy
            ? '本盘流年' + (L.nowPillar || '—') + '流年神煞（引擎按流年干支、月支、月时神煞表列出）：' + nsRuleBy +
              '。重点：' + nsFocusText(L) +
              '；与大限宫' + (L.cur ? L.cur.branch : '—') + '成填冲钓、与命宫' + (L.lifeBranch || '—') +
              '成填冲钓或与原局同名叠并者：' + (nsRuleRel.map(nsEntryText).join('、') || '无') + '。'
            : '本盘未取得流年神煞表。') +
          '本盘流年季节为' + (L.nowSeason || '—') + '令（流年月支 ' + (L.nowMonthBranch || '—') + '）。' +
          '所列神煞出自引擎流年神煞表，仅依所在宫与限、命之填冲钓及原局叠并取用，不作表外增补。',
        quotes: [
          q('今岁天雄在限，阳刃地雌在未', '05-7', 'zheng-16'),
          q('观之今岁流星，夏间则当有喜，奈天雄在限，阳刃亦同', '05-7', 'zheng-35'),
          q('以流年观之，羊刃在命，天雄在限，又况罗孛守照，兼六月飞廉加限七月加身', '05-7', 'zheng-32'),
          q('秋末冬初，谨之则吉。来岁春夏之间，亦然', '05-7', 'zheng-01'),
          q('此处流年郑氏未以流月断之，而直接以四时断之', '05-7', 'zheng-04-notes', '双鱼戏水')
        ]
      });
    }
    if (L.cur) {
      rules.push({
        kind: 'derived', status: 'derived',
        title: '限年叠加与分寸（郑氏星案取用）',
        detail: '原案先限后年、吉凶合看：限强可压煞（案19「是岁流煞继至，可畏之甚，幸限木高无咎」），限弱则喜中带惧（案02 天禄在限而流土对冲）；' +
          '以「若戒谨小心，则吉无不利」作条件式劝诫，遇止数只作审慎寿元断语，不换算现代具体死期，不作确定性宿命断言。',
        quotes: [
          q('是岁流煞继至，可畏之甚，幸限木高无咎', '05-7', 'zheng-19'),
          q('若戒谨小心，则吉无不利', '05-7', 'zheng-40'),
          q('如已见之于前，反有添丁之喜', '05-1', 'zheng-27')
        ]
      });
    }
    return rules;
  }
  function limitStaticRules() {
    return [
      {
        kind: 'fact', status: 'fact', title: '顶星（顶度）取用与辨义',
        detail: '顶星（顶度）本义为星曜或行限之度直接顶在某宫度，行限语境即限行顶到本命星曜所躔之度（尤命度、限度、天官、限主），关键在「度」而非同宫泛称。对宫同度属「冲/对度」、三方同度属「钓/吊照/对照」，均不称顶星。顶星只是触发条件，吉凶看所顶之星星性与原守、流年、太岁生克，不可见顶即断。古籍「过日一二度犹应」「脱一二度贵」「顶度差二三度名曰脱煞」等皆特定语境宽差，无统一 ±1° 通则，本页不设 ±1° 扩顶。今人文章（虚中之行·踏歌独行，2026-09-09，非古籍）称「顶星存在偏差」，仅指应期可前后差一年左右，非定义扩展。今人整理《顶的解》（非古籍）另校五种表述：①大限行限到本命度（如大限行井）称顶度；②行限到本命度者称「明顶」；③炁星虽不在行限中、但在行限同络上称「暗顶」（同络非三方钓，勿混作三方吊照）；④称月为天官有生官「顶度」，天官法常用（属天官法，黄道今宿盘口径）；⑤命度是木、行限至木度，软件星图上显示「顶」（软件按命度五行同度标顶）。五种表述属解释而非起例；无统一 ±1°；本页离线自动核对仍按狭义「限行经过本命星曜所躔之度」，不据五种表述放宽。',
        quotes: [
          q('命度主与天官顶星相遇', '05-5'),
          q('冲：天官与命主对宫对度', '05-5'),
          q('钓：三方吊照', '05-5'),
          q('大限行井，谓之顶度', '05-5', DOC_DINGDE),
          q('此称为“明顶”', '05-5', DOC_DINGDE),
          q('炁星虽不在行限中、但在行限的同络上，则称“暗顶”', '05-5', DOC_DINGDE),
          q('称月为天官有生官“顶度”。天官法中常用。', '05-5', DOC_DINGDE),
          q('如命度是木，行限至木度，星图上也有显示“顶”', '05-5', DOC_DINGDE),
          q('若二星拱合对照不顶者，主贵', '05-5'),
          q('凡限行日度，在本度必应，过日一二度犹应', '05-5'),
          q('顶官魁不贵，脱一二度贵', '05-5'),
          q('若顶度差二三度名曰脱煞，又名合贵局', '05-5'),
          xq('假设一颗星体在25年顶起，那么应象的时间可以在25年，也可以是24年、26年', '05-7')
        ]
      },
      {
        kind: 'fact', status: 'fact', title: '大限看法',
        detail: '大限所行宫、限主、限度主及限宫所守星如上方盘面；限度主与限宫主“二主皆要得地”为原文原则。',
        quotes: [
          q('大限看所行宫、限主、限度主，及限宫所守星', '05-1'),
          q('有限宫之主，有限度之主，二主皆要得地，不可失于偏废，如看命宫主、命度主一样', '05-1'),
          q('限主分限宫主和限度主，类似命宫主和命度主，两者要兼看。都吉最好，一凶一吉则平。', '05-1', 'kanpan-12', DOC_KANPAN_DX),
          q('行限凶吉以原局为基础，要行到对原局来说是喜用的限上，另外限也要强才发达。', '05-1', 'kanpan-12', DOC_KANPAN_DX),
          q('由原局到限，由限到流年。流年为凶吉的最终催发。论命终究落实到流年。', '05-1', 'kanpan-14', DOC_KANPAN_ML)
        ]
      },
      {
        kind: 'fact', status: 'fact', title: '小限法五层流星（今人研习文章，非古籍）',
        detail: '今人文章《看小限法在七政四余中的深入应用》（公众号「虚中之行」·踏歌独行，2026-09-09）提出五层：本命小限宫星体、本命小限宫主结构（年主星）、小限宫感应流星、本命小限主感应流星、流年小限主感应流星。以命度主为命主属性、只用五行生克，小限自命宫起、财帛兄弟依次数、生日换限。三层判据为小限宫流星出凶、本命小限主见凶、流年小限主见凶星；文中明言须配合大限与其他流星、并非年年出事，属今人研习心得，非古籍；本页只列盘面条件，不作确定性宿命或死亡断言。',
        quotes: [
          xq('本命小限宫星体', '05-7'),
          xq('本命小限宫主结构', '05-7'),
          xq('小限宫感应的流星', '05-7'),
          xq('本命小限主感应的流星', '05-7'),
          xq('流年小限主感应的流星', '05-7'),
          xq('小限宫的排法（从命宫起，财宫、兄弟宫依次数，生日换限。）', '05-7'),
          q('论限,取原盘为体，限为用，又取大限为主，小限为辅。断流年时与太岁相配以断某年吉凶，某年所遇之事。', '05-7', 'kanpan-13', DOC_KANPAN_XX),
          q('限一年一宫，一宫约 30 度', '05-7', 'kanpan-13', DOC_KANPAN_XX)
        ]
      },
      {
        kind: 'fact', status: 'fact', title: '月限与流星',
        detail: '月限以小限宫起生月；流年星与原守相会为内会、流星自来会合为外会。逐星逐度应事表资料未载。',
        quotes: [
          q('小限宫中起生月，为月限，论月吉凶', '05-6'),
          q('流年吉凶全看内会外会：流星与原守相会，谓之内会；流星自来会合，谓之外会', '05-4'),
          q('大限（洞微大限）有 28 星宿分，将人一生分属不同的时期段， 定人一大段时期可能的所遇，小限有 12 宫分，定人某年一年可能的所遇，月限（由小限来起）定人某年某月可能的所遇。', '05-6', 'kanpan-13', DOC_KANPAN_XX)
        ]
      },
      {
        kind: 'fact', status: 'fact', title: '郑氏星案限运流年取法（40 案原断）',
        detail: '《张果星宗》卷十郑氏星案 40 案原断以「限路」为体（所行限宫、限主、限度主、出 X 入 Y 交送、限行遇星与止数、生克财官三方援救、神煞加临、顺逆未顺），以今岁流年/流星/流煞落在限上为用（流年干支天禄禄元、流星入限冲钓退行、流年神煞叠加、季节月令应期、限年叠加）；先限后年、吉凶合看（喜中之惧/得中之失）、生克定性质、分寸审慎。详见专题笔记 note-05-05 与纲目详解第 8 节；综合断法（命局星格、六亲、女命、疾病、分寸）另见专题笔记 note-02-02 与纲目详解第 9 节。',
        quotes: [
          q('必先看限路强弱与限主、限度主生克，再看流年加临；不可撇开限路单看流年', '05-1', 'note-05-05'),
          q('不以单一吉星断吉、单一凶星断凶', '05-1', 'note-05-05'),
          q('原案以四时、月令断流年之应期，并非逐月排流月', '05-7', 'note-05-05')
        ]
      },
      {
        kind: 'fact', status: 'fact', title: '郑氏星案综合断法与六亲（原断 40 案）',
        detail: '原断 40 案先立太极（命宫、命度主、命宫主、身主月、身度主），次看十一曜入垣升殿、顺逆迟留、宿度同气得度泄气受制、四时月令昼夜、生克财官援救、化曜禄马神煞，以「喜忌并陈、得失辩证」总评格局（名格带疵、退行得援、反格如案 27「木困金刚」）；再及六亲本身：宫（父母/田宅、兄弟、夫妻、男女）＋星（日父月母、月序、妻星、子星）＋度＋神煞＋年命纳音互参，数目、性别、迟婚再醮等只作古法象意。详见专题笔记 note-02-02 与纲目详解第 9 节；限运流年细目见 note-05-05，不重复。六亲与女命论述按现代中性、尊重口径，不作确定性宿命断言。',
        quotes: [
          q('命坐旺乡，身居福地。况火助月之辉，而身益力。土遏水之势，而水不横流。且土为命，水为福，火为宫，各得其宜，造化尽美又尽善矣。', '02-1', 'zheng-01'),
          q('土乃命，月乃身，身清命弱，故必滞于初年（孛近月远），通于中末，而有润祖荣宗之气象矣', '02-1', 'zheng-13'),
          q('诸星皆退（金木水火土各居），惟一火顺而居垣，于戌宫安命，是谓八煞朝天', '02-1', 'zheng-03'),
          q('木困金刚，自是一格', '02-1', 'zheng-27'),
          q('月兼身命，一孛在前，人皆谓之「太阴抱鬼」，而不知秋已残矣，夜将半，太阴不宜独居', '02-1', 'zheng-24'),
          q('土居垣而泄气，木入庙而退行，人皆以得失论之。然月到天心，命居生地，火为度复为财，且受生于奎木，水为田又为妻，得助于原金，自有荣宗气宇，又乌可以得失论也。', '02-1', 'zheng-25'),
          q('以六亲论之，父母俱存，兄弟各胞者损，妻喜迟招，否则再醮，子当先女，否则首妨。', '04-4', 'zheng-13'),
          q('然日为亲，月为序，火为妻，水为子，则其损益亦必有所加焉。', '04-4', 'zheng-19'),
          q('以六亲宫推之，父寿序疏（水高克火），妻宜年低，子当首损（炁木盛、计土伤），本身亦宜以微疾。', '04-4', 'zheng-23'),
          q('月为母，日为父，水为嗣故也', '04-4', 'zheng-17'),
          q('原断 40 案共享一套稳定的行文次序，可归纳为「五段式」', '02-1', 'note-02-02'),
          q('命宫、命度主、命宫主、身主（月）、身度主、宫主/度主同看；女命并重身宫、身度、身度主与太阴，夜生女命加重，但不废命宫命度。', '02-1', 'note-02-02')
        ]
      },
      {
        kind: 'fact', status: 'fact', title: '郑氏星案女命与断语分寸（原断＋今人注家）',
        detail: '女命原断仅案 36–40 五案，仍以命宫命度立盘，兼重身宫、身度主与太阴；九紫注谓男命重命度主、女命重身度主而命宫命度同用，李光浦新诠谓女命以身为紧、夜生尤重，并指四十星案仅五份女命。原断定语多条件式与戒谨（案 40「若戒谨小心，则吉无不利」）；注家更强调活法、象不清不可断与六亲年命取法（须宫、星、度、神煞、纳音互参，不可执月躔度硬套父母年命）。九紫注、李光浦新诠属今人注家（非郑氏原断、非古籍），须标〔注·注家·星案 XX〕；论婚姻、六亲、子女须用现代中性、尊重表达，不作确定性宿命断言。详见 note-02-02、detail-02 第 9 节。',
        quotes: [
          q('女命之看法。实与男命之同，而又不同者。吾之所谓，以男命重命度主，而女命重身度主。而命宫命命度则同用者。', '04-4', 'zheng-36-notes', '九紫注'),
          q('女命以身为紧，夜生更加要以之为命之要点。', '04-4', 'zheng-40-notes', '李光浦'),
          q('在郑氏所传四十星案之中，女命仅得五份，即案三十六到四十。', '04-4', 'zheng-36-notes', '李光浦'),
          q('如果以为执着月之躔度以定母之年命，日旁之星以看父命则谬矣！', '04-4', 'zheng-37-notes', '李光浦'),
          q('象不清楚则不可断，若胸中无真见，则言凶而虑其吉，言呈吉而疑其凶，星家不为也！', '02-1', 'zheng-39-notes', '李光浦'),
          q('郑氏用的是活法而非死法，一切在乎变通。', '02-1', 'zheng-37-notes', '李光浦'),
          q('若戒谨小心，则吉无不利', '04-4', 'zheng-40'),
          q('用条件式、或然语，凶处重在戒谨守静（谨身节用、清慎勤、忠慎勤、调血气保家人）；不把原断「某岁止」当作宿命结论。', '04-4', 'note-02-02')
        ]
      },
      {
        kind: 'fact', status: 'fact', title: '郑氏原断术语边界与注家分层',
        detail: '原断常用「限路」「交送」「流年」「流星」「流煞」「今岁」「来岁」「限主」「限度」；全文「洞微」「顶星」「顶度」「飞限」「阳九」「太岁」0 见，「小限」仅 1 见为案 25「国印临官加于大小限中」之「大小限」连称，并非小限法推算流年；李光浦新诠明言「郑氏在诠释四十星案时并没有用小限之法」。九紫注、李光浦新诠、双鱼戏水之补充与校勘（交立春为宫限之始、上关下关、慢星快星、神煞随太岁变、真吊照法、四时断流年、校勘等）均属今人注家，非郑氏原断、非古籍；引用须按注家分别标注。',
        quotes: [
          q('「小限」仅 1 见，为案 25「国印临官加于大小限中」之「大小限」连称，并非以小限法推算流年', '05-1', 'note-05-05'),
          q('郑氏在诠释四十星案时并没有用小限之法', '05-7', 'zheng-35-notes', '李光浦'),
          q('索性以流年为准，在限路上以交立春为宫限之始', '05-7', 'zheng-35-notes', '李光浦'),
          q('神煞随太岁而变，每年变化', '05-4', 'zheng-04-notes', '双鱼戏水')
        ]
      },
      {
        kind: 'fact', status: 'fact', title: '郑氏限路层技巧（原断）',
        detail: '限路层：限宫/限主/限度主并看（限主升殿、命限俱力、限主受伤、限度主弱、限木失宫）；出 X 入 Y、交送与初交为转折节点（喜中之惧、得中之失）；限行遇星、遇煞与止数；生克制化、财官与三方援救；神煞分本命/限上原有与今岁流年加临；顺逆迟速与「未顺」。止数属原案审慎寿元断语，不可脱离全盘单凭一星坐实。',
        quotes: [
          q('限主升殿', '05-1', 'zheng-13'),
          q('命限俱力', '05-1', 'zheng-23'),
          q('限主受伤于木', '05-1', 'zheng-06'),
          q('限度主弱', '05-1', 'zheng-07'),
          q('七十四角火冲止', '05-1', 'zheng-03')
        ]
      },
      {
        kind: 'fact', status: 'fact', title: '郑氏流年层技巧（原断）',
        detail: '流年层：以今岁干支取流年天禄/禄元/禄马（丙禄在巳等）；流年流星入限、冲钓、流煞、退行未顺；流年神煞（天雄、阳刃、地雌、飞廉、暗煞、流煞等）重加临何处与叠并；季节月令断应期（不逐月排流月）；限年叠加权衡轻重。原案说「今岁」「流年」「流星」「流煞」，不用「太岁」字样。',
        quotes: [
          q('参之今岁丙辰，流年天禄在限（丙禄在巳）', '05-7', 'zheng-02'),
          q('观之今岁流星，夏间则当有喜，奈天雄在限，阳刃亦同', '05-7', 'zheng-35'),
          q('今岁秋冬，流上退行，犹不宜妄动，株守为上', '05-7', 'zheng-29'),
          q('今岁天雄在限，阳刃地雌在未', '05-7', 'zheng-16'),
          q('明后岁来入禄马之乡，又升一步', '05-7', 'zheng-03')
        ]
      },
      {
        kind: 'fact', status: 'fact', title: '郑氏星案注家补充与校勘（非原断、非古籍）',
        detail: '李光浦新诠：不用小限法、以交立春为宫限之始、上关下关、吉曜未来先作吉/凶神过去始为凶、土慢木快、校勘星案 32「五十二」之「二」应作「一」与「天狗」误植「天雄」、星案 23「相品宫应始于十九岁」；双鱼戏水：慢星快星分主流年与流月、神煞随太岁而变、琴堂真吊照法、四时断流年、六亲本命五行参限。均为今人注家之说，不得称郑氏原文或古籍。',
        quotes: [
          q('送煞迎煞，劫头刃尾往往是上关、下关之地', '05-1', 'zheng-35-notes', '李光浦'),
          q('吉曜未来先作吉，凶神过去始为凶', '05-1', 'zheng-35-notes', '李光浦'),
          q('土之为害慢而缓，木则快而速', '05-1', 'zheng-35-notes', '李光浦'),
          q('批语中「五十二」之「二」应修正为「一」', '05-1', 'zheng-32-notes', '李光浦'),
          q('相品宫应始于十九岁', '05-1', 'zheng-23-notes', '李光浦'),
          q('琴堂家称此为真吊照法也', '05-4', 'zheng-04-notes', '双鱼戏水')
        ]
      },
      {
        kind: 'fact', status: 'fact', title: '果老星宗新诠续法（李光浦，今人著作，非古籍）',
        detail: '李光浦《果老星宗新诠》（今人著作，非古籍、非郑氏原断；实收 36 案，缺 6/23/24/31，案号与郑氏 40 案独立；转引《果老星宗》页码为武陵 1999 版须注转引）：先天心法「先观主曜＝以度主为是，宫主为非」（属果老一脉，非四派通例；果老重度主，天官、琴堂重宫主），度主带量度义（本命命度主与身度主兼用，运程限度用命度不用身度），三着眼（四时昼夜/命度主与四强宫关系/格局气势）；看造化不看星格；校盘（岁差郑氏每宫西移三度［李氏/近天官黄道今盘一路之见；果老恒星盘不讲岁差，天官黄道今盘自带岁差］、紫炁位置、同日同时太阴差一天、异地按当地日出时安命；罗计以盘面所排为准、不互换）；行限「但逢克限之星，便是兴灾之日」（克大限＋克行限度）、「限强宫强，名利俱实」（强含升殿入垣与受生得援）、宫限俱伤才大凶、太岁冲临大限/流星克宫限（临限与对宫直撞＝飞星破禄）/客曜临朝（临限余奴）；大象（限宫＋三方四正）为主、小象（流年神煞）斟用；小限、钩起飞来只作参考；断死五法照录但「以前有可能死的，今日未必会死」；六亲日父月母（中气上下弦看父母、日入奴宫非必奴）；女命「妇人造化在于身。不论朝昏看太阴」「女命之月要清，余奴不犯」「女命看夫子」，时移世易不得墨守三从四德；命例仅教学示例，不作确定性宿命或医疗断言。详见 note-02-05 与纲目详解第 12 节。',
        quotes: [
          q('先观主曜，次察身星，当以二十八宿为本，十一曜为用', '02-5', DOC_XINQUAN),
          q('以度主为是，宫主为非', '02-1', DOC_XINQUAN),
          q('看「造化」而非看「星格」', '02-6', DOC_XINQUAN),
          q('以最保守之态度来看，我们可以断定郑氏应将每宫西移三度才合理', '02-3', DOC_XINQUAN),
          q('但逢克限之星，便是兴灾之日', '05-1', DOC_XINQUAN),
          q('限强宫强，名利俱实；一强一弱，名利虚浮；二者俱弱，必至卑微，难有所成', '05-1', DOC_XINQUAN),
          q('宫限俱伤才是大凶，二者祇伤其一则未必', '05-1', DOC_XINQUAN),
          q('流年神煞是「小象」，但重要者还是「大象」，二者还要相互斟用', '05-4', DOC_XINQUAN),
          q('以前有可能死的，今日未必会死', '05-7', DOC_XINQUAN),
          q('富贵在天可以说得通，生死有命则未必', '02-1', DOC_XINQUAN),
          q('妇人造化在于身。不论朝昏看太阴', '04-4', DOC_XINQUAN),
          q('时移世易，看女命不能再墨守成规而停留在三从四德之观念中，故本书以女命居多', '04-4', DOC_XINQUAN)
        ]
      },
      {
        kind: 'fact', status: 'fact', title: '四派口径边界与童限十年默认可选九年（2026-12-31 订正）',
        detail: '①度主/宫主：果老重度主（「以度主为是，宫主为非」为果老一脉之见，非四派通例）；天官、琴堂重宫主（《星命说证》005 条「宫主为重、度主次之」并反果老度主说；《星学大成》卷九〈指金赋中〉注亦主命宫主为重），须依流派分别取用。②岁差：果老用恒星盘、不讲岁差；天官用黄道今盘、自带岁差；李氏岁差校盘（郑氏每宫西移三度）属今人（近天官黄道今盘一路）见解，并非各派都讲岁差。③罗计：案七按语「罗计位置应互换」本库不采纳，罗计以盘面所排为准，不互换。④童限：用虚龄，童限默认以十年为基数，10 + 命度/3 年（约 10–20 年；《看盘入手·童限》「以太阳所在宫位度数除以 3，即 3 度为一年，加十年即为出童限之年岁」）；旧例九年基数（9 + 命度/3 年，约 9–19 年）可在「设置 → 童限基数」改选，排盘默认已由 9 年订正为 10 年基数，古法异说（张果 11–20、乾元 10–20 常 15、星学大成 9 岁前/10 岁上、定童限例歌 19/20）并列保留，不强行统一。',
        quotes: []
      }
    ];
  }
  function limitHtml(a) {
    var L0 = a.limit || (a.limits && a.limits.tropical) || {};
    var chartBlocks = '';
    ['tropical', 'sidereal'].forEach(function (c) {
      var L = a.limits ? a.limits[c] : null;
      if (!L) return;
      var facts = limitFactsFor(L);
      var factsHtml = facts.map(function (f) {
        return '<div class="itp-fact"><span class="k">' + esc(f.k) + '</span><span class="v">' + esc(f.v) + '</span></div>';
      }).join('');
      var rules = limitRulesFor(L).concat(limitStaticRules()).map(function (x) {
        return ruleHtml({
          rule: { id: 'limit-' + x.title, kind: x.kind, title: x.title, quotes: x.quotes },
          status: x.status, detail: x.detail, chart: c, note: ''
        });
      }).join('');
      chartBlocks += '<div class="itp-dual-chart" data-chart="' + c + '">' +
        '<div class="itp-chart-head">' + chartTagHtml(c) +
        '<span class="itp-chart-sub">' + esc(L.nowDate || '未启用流年') +
        (L.taiSui ? ' · 太岁 ' + esc(L.taiSui) : '') + '</span></div>' +
        '<div class="itp-facts">' + factsHtml + '</div>' +
        '<div class="itp-rules">' + rules + '</div>' +
        '</div>';
    });
    var gaps = [
      '阳九限（05-2 ○）：起例、顺逆、逐年吉凶细目未明，不可据以推演。',
      '月限（05-6 ○）：逐月逐日细目资料未载；流星（05-7）已据今人研习文章（虚中之行，非古籍）补小限法五层流星，古籍逐星逐度应事表仍待补。'
    ];
    return '<section class="card itp-aspect" id="itp-limit">' +
      '<header class="card-head itp-head"><h3><span class="itp-no">限</span>当前行限与流年（双盘）</h3>' +
      '<span class="itp-count">' + esc(L0.nowDate || '未启用流年') + (L0.taiSui ? ' · 太岁 ' + esc(L0.taiSui) : '') + ' · 黄道 / 赤道双盘分别列示</span></header>' +
      '<div class="itp-dual-grid">' + chartBlocks + '</div>' +
      '<div class="itp-gaps"><div class="itp-gaps-title">资料未载 / 待补</div><ul>' +
      gaps.map(function (g) { return '<li>' + esc(g) + '</li>'; }).join('') + '</ul></div>' +
      '</section>';
  }
  function gapsCardHtml() {
    var items = [
      {
        title: '07-8 合盘与占卜（○ 部分有，未成系统）',
        text: '知识库 07-8 标 ○：现有归档已有木马课程占盘、合盘、生肖、月亮代入等课堂经验法（今人课程讲义，非古籍），但系统专法待补；不可据单盘法冒充系统合盘/占卜法。本页不提供系统合盘与占卜断语。',
        quotes: [
          q('现有古籍与今人专著没有合盘专篇', '07-8'),
          q('古籍与今人专著没有七政四余占卜盘专篇', '07-8'),
          q('全书亦无合盘、无占卜盘专篇', '07-8'),
          q('古籍与今人专著均未及系统专篇，系统法待补；不可据单盘法冒充合盘/占卜法，课程课堂法仅作参考。', '07-8')
        ]
      },
      {
        title: '08-3 十一主化曜应用（✗ 待补）',
        text: '知识库细目 08-3 标 ✗ 待补；本页只使用 03-1 已整理的十干化曜与十神，不展开 08-3。',
        quotes: []
      },
      {
        title: '08-5 星官行限（✗ 待补）',
        text: '知识库细目 08-5 标 ✗ 待补；本页不作星官行限推断。',
        quotes: []
      }
    ];
    var html = '';
    items.forEach(function (it) {
      html += '<article class="itp-rule kind-gap">' +
        '<div class="itp-rule-head"><span class="itp-kind gap">待补</span><span class="itp-title">' + esc(it.title) + '</span></div>' +
        '<div class="itp-detail">' + esc(it.text) + '</div>';
      if (it.quotes && it.quotes.length) {
        html += '<div class="itp-quotes">' + it.quotes.map(quoteHtml).join('') + '</div>';
      } else {
        var id = it.title.slice(0, 4);
        html += '<div class="itp-src"><button type="button" class="itp-src-btn" data-item="' + esc(id) + '">细目 ' + esc(id) + '</button></div>';
      }
      html += '</article>';
    });
    return '<section class="card itp-aspect" id="itp-gaps">' +
      '<header class="card-head itp-head"><h3><span class="itp-no">缺</span>资料未载与待补声明</h3>' +
      '<span class="itp-count">知识库 2 条 ✗ 细目</span></header>' +
      '<p class="itp-note">本页规则全部出自内嵌知识库明文（细目 01-3 至 07-8、08 部分、纲目详解及其所引原典与课程讲义明文），不补写、不臆断；未找到可套用明文条件者标“资料未载”。知识库 2 条 ✗ 待补细目如下（另附 07-8 ○ 未成系统说明）：</p>' +
      '<div class="itp-rules">' + html + '</div>' +
      '</section>';
  }
  function tenGodTableHtml(ctxs) {
    var order = ['炁', '水', '罗', '计', '孛', '火', '金', '木', '月', '土'];
    var ct = ctxs.tropical || ctxs.sidereal, cs = ctxs.sidereal || ctxs.tropical;
    var items = order.map(function (star) {
      var info = ct.tenGods[star] || cs.tenGods[star];
      if (!info) return '';
      var pt = getStar(ct, star), ps = getStar(cs, star);
      return '<div class="itp-ten-item"><b>' + esc(star) + '</b>' +
        '<span>' + esc(info.god) + ' · ' + esc(info.huayao === '天官' ? '天官/天印' : info.huayao) + '</span>' +
        '<em>黄道 ' + (pt ? esc(pt.house.branch + '·' + pt.house.name) : '—') +
        '<br>赤道 ' + (ps ? esc(ps.house.branch + '·' + ps.house.name) : '—') + '</em></div>';
    }).join('');
    return items;
  }
  function rawPlanetText(p) {
    var bits = [];
    if (p.lon != null) bits.push('黄经 ' + Number(p.lon).toFixed(2) + '°');
    if (p.xiu) bits.push('躔 ' + p.xiu);
    if (p.palace) bits.push('宫 ' + p.palace);
    if (p.branch) bits.push((p.branch || '') + '·' + (p.house || ''));
    if (p.state) bits.push(p.state);
    if (p.shensha && p.shensha.length) bits.push('神煞 ' + p.shensha.join('/'));
    if (p.huayao && p.huayao.length) bits.push('化曜 ' + p.huayao.join('/'));
    if (p.status && p.status.length) bits.push('状态 ' + p.status.join('/'));
    if (p.houseTags && p.houseTags.length) bits.push('宫位标签 ' + p.houseTags.join('/'));
    return bits.join(' · ');
  }
  function dualChartBlockHtml(c, raw, ctx, L) {
    if (!raw) return '';
    var m = raw.meta || {};
    var headBits = [];
    if (m.zodiac) headBits.push(m.zodiac);
    if (m.zodiacMode) headBits.push(m.zodiacMode);
    if (m.method) headBits.push(m.method);
    if (m.mode) headBits.push(m.mode);
    if (m.dayNight) headBits.push(m.dayNight);
    if (m.lunar && m.lunar.full) headBits.push(m.lunar.full);
    if (m.trueSolar) headBits.push('真太阳时 ' + m.trueSolar);
    if (m.location) {
      headBits.push((m.location.city || '') + ' ' +
        (m.location.lon != null ? Number(m.location.lon).toFixed(2) : '—') + '°, ' +
        (m.location.lat != null ? Number(m.location.lat).toFixed(2) : '—') + '°');
    }
    if (m.nowDate) headBits.push('流年 ' + m.nowDate + (m.nowAge != null ? '（' + m.nowAge + ' 岁）' : ''));
    if (m.taiSui) headBits.push('太岁 ' + m.taiSui);
    if (m.moonPhase) headBits.push('月相 ' + (m.moonPhase.name || '—') + (m.moonPhase.angle != null ? ' ' + Number(m.moonPhase.angle).toFixed(1) + '°' : ''));
    if (m.riseSet) headBits.push('出入 日 ' + (m.riseSet.sunRise || '—') + '/' + (m.riseSet.sunSet || '—') + ' 月 ' + (m.riseSet.moonRise || '—') + '/' + (m.riseSet.moonSet || '—'));
    var pillars = (m.pillars || []).map(function (x) {
      return (x.label ? x.label : '') + x.ganzhi + (x.nayin ? '[' + x.nayin + ']' : '');
    }).join(' ');
    var nowPillars = (m.nowPillars || []).join(' ');
    var life = m.life || {}, self = m.self || {};
    function stepText(x) {
      return x ? x.name + '（' + x.branch + '）' + x.startDate + ' → ' + x.endDate + '，' + x.startAge + '–' + x.endAge + ' 岁' : '—';
    }
    var dx = (m.daXian || []).map(function (d) {
      var cur = L && L.cur && L.cur.index === d.index;
      return '<span class="itp-dx' + (cur ? ' cur' : '') + '">' + esc(d.name + '（' + d.branch + '）' + d.startAge + '–' + d.endAge + '岁 ' + d.startDate + '~' + d.endDate) + '</span>';
    }).join('');
    var planets = (raw.planets || []).map(function (p) {
      return '<div class="itp-data-line"><b>' + esc(p.name) + '</b> ' + esc(rawPlanetText(p)) + '</div>';
    }).join('');
    var houses = (raw.houses || []).map(function (h) {
      var tags = [];
      if (h.purity) tags.push(h.purity);
      if (h.stage) tags.push(h.stage);
      return '<div class="itp-data-line"><b>' + esc(h.branch + '·' + h.name) + '</b>' +
        ' 主' + esc(h.element || h.ruler || '—') + '（' + esc(h.ruler || '—') + '）' +
        (tags.length ? ' · ' + esc(tags.join(' · ')) : '') +
        ' · 守星 ' + esc((h.planets || []).join('、') || '无') +
        ' · 神煞 ' + esc((h.shensha || []).join('、') || '无') +
        ' · 流年神煞 ' + esc((h.nowShensha || []).join('、') || '无') +
        (h.desc ? '<span class="itp-data-desc">' + esc(h.desc) + '</span>' : '') + '</div>';
    }).join('');
    var xiu = (raw.xiu || []).map(function (x) {
      return x.full + (x.lon != null ? '(' + Number(x.lon).toFixed(1) + '°)' : '');
    }).join(' ');
    var branches = (raw.branches || []).map(function (x) {
      return x.full + (x.lon != null ? '(' + Number(x.lon).toFixed(0) + '°)' : '');
    }).join(' ');
    var pat = raw.patterns || {};
    var nowP = (raw.nowPlanets || []).map(function (p) {
      return '<div class="itp-data-line"><b>' + esc(p.name) + '</b> ' + esc(rawPlanetText(p)) + '</div>';
    }).join('');
    var aux = (raw.auxPoints || []).map(function (p) {
      return '<div class="itp-data-line"><b>' + esc(p.name || p.key || '—') + '</b> ' + esc(rawPlanetText(p)) + '</div>';
    }).join('');
    var limitNow = m.limitNow || {};
    var chan = m.chanYue || {};
    var xx = m.xiaoXian || {}, yx = m.yueXian || {};
    var terms = (m.solarTerms || []).map(function (t) { return t.name + ' ' + t.time; }).join('、');
    var rawJson = '';
    try { rawJson = JSON.stringify(raw, null, 1); } catch (e) { rawJson = ''; }
    function kv(k, v) {
      return v ? '<div class="itp-fact"><span class="k">' + esc(k) + '</span><span class="v">' + esc(v) + '</span></div>' : '';
    }
    var factsHtml = [
      kv('星制', headBits.join(' · ')),
      kv('四柱', pillars + (nowPillars ? '；流年四柱 ' + nowPillars : '')),
      kv('命宫', (life.palace || '') + ' · ' + (life.branch || '') + '宫 · 宫主 ' + (life.element || '—') +
        ' · 命度 ' + (life.xiu || '—') + ' · 黄经 ' + (life.lon != null ? Number(life.lon).toFixed(2) + '°' : '—')),
      kv('身宫', (self.palace || '') + ' · ' + (self.branch || '') + '宫 · 主 ' + (self.element || '—') +
        ' · 身度 ' + (self.xiu || '—') + ' · 黄经 ' + (self.lon != null ? Number(self.lon).toFixed(2) + '°' : '—')),
      kv('当前大限', stepText(L && L.cur)),
      kv('限宫主 / 守星 / 限度', (L && L.limitLord ? L.limitLord : '—') + ' / ' +
        (L && L.limitStars && L.limitStars.length ? L.limitStars.join('、') : '无') + ' / ' +
        (limitNow.text || limitNow.xiu || '—') + (L && L.limitXiuElem ? '（宿度主 ' + L.limitXiuElem + '）' : '')),
      kv('小限 / 月限 / 躔月', '小限 ' + (xx.branch || '—') + (L && L.xxHouse ? '·' + L.xxHouse.name : '') +
        '；月限 ' + (yx.branch || '—') + (L && L.yxHouse ? '·' + L.yxHouse.name : '') +
        (chan.branch ? '；躔月 ' + chan.branch + (chan.xiu ? '·' + chan.xiu : '') : '')),
      kv('限起/限末/童限', '限起 ' + ((m.limitStart && m.limitStart.text) || '—') +
        ' · 限末 ' + ((m.limitEnd && m.limitEnd.text) || '—') +
        ' · 童限 ' + ((m.childLimit && m.childLimit.text) || '—')),
      kv('实宫 / 虚宫', '实 ' + ((m.solidHouses || []).join('') || '—') + '；虚 ' + ((m.weakHouses || []).join('') || '—')),
      kv('流年神煞', L ? (nsByBranchText(L) || (raw.hasNow ? '无' : '未启用流年')) : '—')
    ].join('');
    return '<div class="itp-dual-chart" data-chart="' + c + '">' +
      '<div class="itp-chart-head">' + chartTagHtml(c) +
      '<span class="itp-chart-sub">' + esc((m.zodiac || '') + ' · ' + (m.method || '') + ' · ' + (m.mode || '')) + '</span></div>' +
      '<div class="itp-facts">' + factsHtml + '</div>' +
      '<details class="itp-details"><summary>十一曜全量（' + ((raw.planets || []).length) + '）</summary><div class="itp-data">' + planets + '</div></details>' +
      '<details class="itp-details"><summary>十二宫全量（' + ((raw.houses || []).length) + '）</summary><div class="itp-data">' + houses + '</div></details>' +
      '<details class="itp-details"><summary>大限全表（' + ((m.daXian || []).length) + ' 段）</summary><div class="itp-dx-list">' + dx + '</div></details>' +
      '<details class="itp-details"><summary>二十八宿 / 十二支 / 格局 / 虚点</summary>' +
        '<div class="itp-data-line"><b>28宿</b> ' + esc(xiu) + '</div>' +
        '<div class="itp-data-line"><b>12支</b> ' + esc(branches) + '</div>' +
        '<div class="itp-data-line"><b>格局·吉</b> ' + esc((pat.good || []).join('、') || '无') + '</div>' +
        '<div class="itp-data-line"><b>格局·凶</b> ' + esc((pat.bad || []).join('、') || '无') + '</div>' +
        '<div class="itp-data-line"><b>虚点/其它</b> ' + (aux || '无') + '</div>' +
        '<div class="itp-data-line"><b>节气</b> ' + esc(terms || '无') + '</div>' +
      '</details>' +
      (nowP ? '<details class="itp-details"><summary>流年星（' + ((raw.nowPlanets || []).length) + '）</summary><div class="itp-data">' + nowP + '</div></details>' : '') +
      '<details class="itp-details"><summary>完整原始 JSON（全量盘面）</summary><pre class="itp-raw">' + esc(rawJson) + '</pre></details>' +
      '</div>';
  }
  function dualDataHtml(a) {
    if (!a || !a.ctxs) return '';
    var rawBy = a.charts || {};
    var blocks = '';
    ['tropical', 'sidereal'].forEach(function (c) {
      var raw = rawBy[c];
      if (raw) blocks += dualChartBlockHtml(c, raw, a.ctxs[c], a.limits[c]);
    });
    return '<section class="card itp-aspect" id="itp-dual">' +
      '<header class="card-head itp-head"><h3><span class="itp-no">盘</span>双盘全数据</h3>' +
      '<span class="itp-count">黄道今宿盘 + 赤道恒星盘</span></header>' +
      '<p class="itp-note">两盘均由本地引擎全量计算并同时送入离线占断：星情为占断先导；取盘首要——天官、财官及天官八法/经络贯穿（细目 03-*）取黄道今宿盘；果老（细目 02-*）、琴堂（细目 04-*）等取赤道恒星盘；专题 07-* 按所引原文归属；两系并见者才按双盘对照，绝不混盘。以下逐盘列全量盘面（可展开），并附完整原始 JSON。</p>' +
      '<div class="itp-dual-grid">' + blocks + '</div>' +
      '</section>';
  }
  function headHtml(a) {
    var ctx = a.ctx, m = ctx.meta || {};
    var titleBits = [];
    if (m.lunar && m.lunar.full) titleBits.push(m.lunar.full);
    if (m.trueSolar) titleBits.push('真太阳时 ' + m.trueSolar);
    if (m.location && m.location.city) titleBits.push(m.location.city);
    if (ctx.dayNight) titleBits.push(ctx.dayNight);
    if (m.nowDate) titleBits.push('流年 ' + m.nowDate);
    titleBits.push('双盘：黄道今宿盘 + 赤道恒星盘');
    var nav = [
      ['itp-limit', '行限流年'], ['itp-dual', '双盘数据'], ['itp-starmood', '星情'], ['itp-jinsan', '尽三'], ['itp-ming', '命格'], ['itp-parents', '父母'], ['itp-marriage', '婚姻'],
      ['itp-study', '学业'], ['itp-wealth', '财运'], ['itp-career', '事业'],
      ['itp-personality', '性格'], ['itp-health', '健康'], ['itp-gaps', '资料未载']
    ].map(function (x) {
      return '<button type="button" data-goto="' + x[0] + '">' + x[1] + '</button>';
    }).join('');
    var dualSum = '';
    if (a.ctxs) {
      dualSum = '<div class="itp-dual-sum" id="itpDualSum">' + ['tropical', 'sidereal'].map(function (c) {
        var cx = a.ctxs[c];
        var tg = cx.tianGuanStar;
        return '<div class="itp-ds-card ' + (c === 'tropical' ? 'trop' : 'sid') + '">' +
          '<div class="itp-ds-head">' + chartTagHtml(c) + '<span>' + esc((cx.meta.lunar && cx.meta.lunar.full) || '') + '</span></div>' +
          '<div class="itp-ds-row"><span>命宫</span><b>' + esc(fmtHouse(cx.lifeHouse)) + '</b><span>宫主 ' + esc(cx.lifeLord || '—') + '</span></div>' +
          '<div class="itp-ds-row"><span>命度</span><b>' + esc(fmtXiu(cx.lifeXiu) || '—') + '</b><span>度主 ' + esc(cx.lifeDegreeLord || '—') + '</span></div>' +
          '<div class="itp-ds-row"><span>身宫</span><b>' + esc(fmtHouse(cx.selfHouse)) + '</b><span>身度 ' + esc(fmtXiu(cx.selfXiu) || '—') + '</span></div>' +
          '<div class="itp-ds-row"><span>天官</span><b>' + (tg ? esc(fmtPlanet(tg)) : '—') + '</b></div>' +
          '<div class="itp-ds-row"><span>星情</span><b>' + esc('月支' + (cx.monthBranch || '—') + '·' + (cx.season || '—') + '令' +
            (cx.climate && cx.climate.term ? ' · 节气' + cx.climate.term : '')) +
          '</b><span>' + esc((cx.isEarthMonth ? '四季土旺' : ((cx.seasonElem || '—') + '旺')) + ' · ' + (cx.dayNight || '—') +
            (cx.climate ? ' · 气候' + cx.climate.label : '')) + '</span></div>' +
          '</div>';
      }).join('') + '</div>';
      if (!a.dualComplete) {
        dualSum += '<div class="itp-none">当前仅取得单盘数据，缺失一盘已按同一盘回退显示；双盘完整数据须同时取得黄道今宿盘与赤道恒星盘。</div>';
      }
    }
    return '<section class="card itp-head-card" id="itp-top">' +
      '<header class="card-head"><h3>离线占断（双盘）</h3><span class="itp-badge">知识库规则 · 本地运行</span></header>' +
      '<p class="itp-note">依据内嵌知识库明文条件与双盘全量数据自动匹配：<b>星情为占断先导</b>（四时月令、旺相休囚死、昼夜向明/背曜、七政四时喜忌），<b>气候寒暖按节气</b>（以出生时刻所处二十四节气定寒暖，如申月虽属秋令而初秋犹热、戌月虽属秋令而深秋已寒、寅月虽属春令而犹寒；与月令旺相休囚死分层合看，不以春夏秋冬四字概断），再按原文归属取盘。取盘首要，<b>绝不能混</b>：天官、财官及天官八法/经络贯穿（细目 03-*）取<b>黄道今宿盘</b>；果老（细目 02-*）、琴堂（细目 04-*）等取<b>赤道恒星盘</b>；专题 07-* 按所引原文归属（引果老/琴堂者赤道，引天官/星命说证等天官系者黄道）；两系并见者才双盘对照。<b>论强弱分层合看</b>：宫位有强宫/弱宫（奴仆属弱宫），星体另看得时失令、入垣（木寅亥、火卯戌、土子丑、金辰酉、水申巳、日午、月未）、升殿（躔本宿）与宿度同气（日度作火、月度作水，如火在日度、水在月度、日火互躔）、得度（度生星）、泄气（星生度）、受制（度克星）、同宫生克与虚实（强宫落空难谓之强，弱宫坐实难谓之弱）；奴宫带禄马贵人长生帝旺殿驾崇勋类吉神者不可以奴仆论，命身主弱而奴星强则防“主弱奴强”；不可见弱宫即断弱，也不可见入垣即忽略落空受克。每条结论附引文出处，可点开细目/详解或原典；未覆盖处标“资料未载”，不作确定性宿命断言。十神化曜按知识库 03-1“生年干定十神化曜”重算，与星盘页化曜栏的 Moira 起例可能不同，本页以重算者为准。<b>尽三</b>只取赤道恒星盘（今人课程讲义《木马七政四余课程》第13～14课，非古籍）：三步论宫并定喜忌/用神、三度调整、余奴相犯，参与定层次、神煞、行限流年。</p>' +
      '<div class="itp-meta">' + titleBits.map(function (x) { return '<span>' + esc(x) + '</span>'; }).join('') + '</div>' +
      dualSum +
      '<div class="itp-summary" id="itpSummary"></div>' +
      '<div class="itp-nav">' + nav + '</div>' +
      '<div class="itp-check" id="itpCheck">引文自检：待校验</div>' +
      '<details class="itp-details"><summary>十神化曜（据 03-1 重算）与文星魁星（双盘落宫）</summary>' +
      '<p class="itp-note">年干 <b>' + esc(ctx.yearGan || '—') + '</b> → 天官（正官）<b>' + esc(ctx.tianGuanStarName || '—') +
      '</b>；文星 <b>' + esc(ctx.wenXing || '—') + '</b>；魁星 <b>' + esc(ctx.kuiXing || '—') + '</b>。' +
      '起例：甲火、乙孛、丙木、丁金、戊土、己月、庚水、辛气、壬计、癸罗；生年干定十神化曜，不以日干。</p>' +
      '<div class="itp-ten">' + tenGodTableHtml(a.ctxs) + '</div>' +
      '<div class="itp-src"><button type="button" class="itp-src-btn" data-item="03-1">细目 03-1 · 天官化曜与象意</button>' +
      '<button type="button" class="itp-src-btn" data-doc="detail-03">详解 detail-03</button></div>' +
      '</details>' +
      '</section>';
  }
  function summaryHtml(a) {
    var c = a.counts;
    return '双盘（黄道今宿盘 + 赤道恒星盘）· 断语规则 <b>' + c.rules + '</b> 条（原文条件 ' + c.direct + ' · 据文义 ' + c.derived +
      '）· 盘面核对 <b>' + c.fact + '</b> 项 · 取盘：黄道今宿盘 <b>' + c.basisT + '</b> · 赤道恒星盘 <b>' + c.basisS +
      '</b> · 双盘对照 <b>' + c.basisBoth + '</b>；双盘触发 <b>' + (c.match + c.partial) +
      '</b> 条（条件合 ' + c.match + ' · 部分合 ' + c.partial + '）；资料未载/待补 <b>' + c.gaps + '</b> 项。';
  }

  var citeState = { loading: false, result: null, error: null };

  function selfCheck() {
    var K = window.KnowledgeDB;
    if (!K || !K.loaded) return null;
    var total = 0, ok = 0, fails = [];
    var rawTotal = 0, rawOk = 0;
    var itemSet = {}, itemChecked = {}, itemOk = 0, itemTotal = 0, itemFails = [];
    var docNorm = {};
    RULES.forEach(function (r) {
      (r.quotes || []).forEach(function (qu) {
        total++;
        if (!docNorm[qu.doc]) {
          var d = K.getDoc(qu.doc);
          docNorm[qu.doc] = d ? norm(d.content) : '';
        }
        var needle = norm(qu.t);
        var isRaw = String(qu.doc || '').indexOf('detail-') !== 0;
        if (isRaw) rawTotal++;
        if (docNorm[qu.doc] && docNorm[qu.doc].indexOf(needle) >= 0) {
          ok++;
          if (isRaw) rawOk++;
        } else fails.push(r.id + ':' + qu.item);
        if (!isRaw && !itemSet[qu.item]) {
          itemSet[qu.item] = true;
          itemTotal++;
          var it = K.getItem(qu.item);
          if (it && it.detail && it.detail.docId === qu.doc) itemOk++;
          else itemFails.push(qu.item);
        }
      });
    });
    var stats = K.stats();
    return {
      total: total, ok: ok, fails: fails,
      rawTotal: rawTotal, rawOk: rawOk,
      itemTotal: itemTotal, itemOk: itemOk, itemFails: itemFails,
      stats: stats
    };
  }
  function updateCheckUI(res, err) {
    var el = document.getElementById('itpCheck');
    if (!el) return;
    if (err) {
      el.textContent = '引文自检加载失败：' + (err.message || err);
      el.className = 'itp-check bad';
      return;
    }
    if (!res) {
      el.textContent = '引文自检：正在加载知识库…';
      el.className = 'itp-check';
      return;
    }
    var st = res.stats || {};
    var status = st.status || {};
    var text = '引文自检：' + res.ok + '/' + res.total + ' 条原句在对应纲目详解或原典中逐字命中；出处细目 ' +
      res.itemOk + '/' + res.itemTotal + ' 可定位' +
      (res.rawTotal ? '；原典引文 ' + res.rawOk + '/' + res.rawTotal + ' 逐字命中' : '') + '；知识库 ' + (st.items || '—') + ' 细目（● ' +
      (status['●'] || 0) + ' / ○ ' + (status['○'] || 0) + ' / ✗ ' + (status['✗'] || 0) + '）、' +
      (st.docs || '—') + ' 文档。';
    if (res.fails.length || res.itemFails.length) {
      text += ' 未通过：' + res.fails.concat(res.itemFails).slice(0, 6).join('、');
      el.className = 'itp-check bad';
    } else {
      text += ' 全部通过。';
      el.className = 'itp-check ok';
    }
    el.textContent = text;
  }
  function ensureCiteCheck() {
    var K = window.KnowledgeDB;
    if (!K) { updateCheckUI(null, new Error('知识库模块未加载')); return; }
    if (K.loaded) {
      citeState.result = selfCheck();
      citeState.error = null;
      updateCheckUI(citeState.result, null);
      return;
    }
    if (citeState.loading) return;
    citeState.loading = true;
    updateCheckUI(null, null);
    K.load().then(function () {
      citeState.loading = false;
      citeState.result = selfCheck();
      citeState.error = null;
      updateCheckUI(citeState.result, null);
    }).catch(function (e) {
      citeState.loading = false;
      citeState.error = e;
      updateCheckUI(null, e);
    });
  }

  var lastAnalysis = null, lastData = null, lastCharts = null;

  function render(data, charts) {
    var el = document.getElementById('interpretBody');
    if (!el) return;
    if (!data && !charts) {
      lastAnalysis = null; lastData = null; lastCharts = null;
      el.innerHTML = '<div class="card"><div class="empty-note">尚未排盘，暂无占断。</div></div>';
      return;
    }
    var a = analyze(data, charts);
    lastAnalysis = a; lastData = data; lastCharts = charts;
    var html = headHtml(a);
    html += limitHtml(a);
    html += dualDataHtml(a);
    html += a.aspects.map(aspectHtml).join('');
    html += gapsCardHtml();
    el.innerHTML = html;
    var sum = document.getElementById('itpSummary');
    if (sum) sum.innerHTML = summaryHtml(a);
    ensureCiteCheck();
  }

  function bind() {
    var el = document.getElementById('interpretBody');
    if (!el || el._itpBound) return;
    el._itpBound = true;
    el.addEventListener('click', function (e) {
      var g = e.target.closest('[data-goto]');
      if (g) {
        var t = document.getElementById(g.getAttribute('data-goto'));
        if (t && t.scrollIntoView) {
          try { t.scrollIntoView({ behavior: 'smooth', block: 'start' }); } catch (e2) { t.scrollIntoView(); }
        }
        return;
      }
      var b = e.target.closest('[data-item],[data-doc]');
      if (!b) return;
      var item = b.getAttribute('data-item');
      var doc = b.getAttribute('data-doc');
      var tabBtn = document.querySelector('#mainTabs .tab[data-tab="db"]');
      if (tabBtn) tabBtn.click();
      if (item && window.MoiraDB && window.MoiraDB.openItem) window.MoiraDB.openItem(item);
      else if (doc && window.MoiraDB && window.MoiraDB.openDoc) window.MoiraDB.openDoc(doc);
    });
    ensureCiteCheck();
  }

  function onOpen(data, charts) {
    if ((data && (data !== lastData || charts !== lastCharts || !lastAnalysis)) || (charts && charts !== lastCharts)) {
      render(data, charts);
    }
    bind();
    ensureCiteCheck();
  }

  window.MoiraInterpret = {
    render: render,
    onOpen: onOpen,
    selfCheck: selfCheck,
    analyze: analyze,
    _rules: RULES,
    _aspects: ASPECTS,
    _q: q,
    _starMood: starMood,
    _starStrengthProfile: starStrengthProfile,
    _strengthProfileText: strengthProfileText
  };

  if (document.readyState === 'loading')
    document.addEventListener('DOMContentLoaded', bind);
  else bind();
})();
