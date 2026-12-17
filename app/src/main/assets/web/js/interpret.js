/* 灵台星海 · 离线占断（知识库规则引擎 + 引文自检） */
(function () {
  'use strict';

  var ITEM_TITLES = {
    '02-1': '三主', '02-2': '十一曜象意', '02-4': '十二宫详解', '02-5': '先后天心法',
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
  var GEN = { '木': '火', '火': '土', '土': '金', '金': '水', '水': '木' };
  var KE = { '木': '土', '土': '水', '水': '火', '火': '金', '金': '木' };
  var XIU_PAIRS = '角木 亢金 氐土 房日 心月 尾火 箕水 斗木 牛金 女土 虚日 危月 室火 壁水 奎木 娄金 胃土 昴日 毕月 觜火 参水 井木 鬼金 柳土 星日 张月 翼火 轸水';
  var XIU_ELEM = {};
  XIU_PAIRS.split(' ').forEach(function (x) {
    if (x.length >= 2) XIU_ELEM[x.charAt(0)] = x.charAt(1);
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
  function q(t, item) {
    return { t: t, item: item, doc: 'detail-' + String(item || '').slice(0, 2) };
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
    var str = String(s || '');
    var m = /^\d*\s*([\u4e00-\u9fff])([木金土日月火水])/.exec(str);
    if (m) return { name: m[1], element: m[2] };
    var m2 = /^\s*([\u4e00-\u9fff])/.exec(str);
    if (m2) return { name: m2[1], element: XIU_ELEM[m2[1]] || '' };
    return { name: '', element: '' };
  }
  function starOwnElement(name) {
    if (STEM_INFO[name]) return name;
    if (name === '日') return '日';
    if (name === '月') return '月';
    return name;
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
        purity: h.purity || '', stage: h.stage || '', shensha: h.shensha || [],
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
        xiu: p.xiu || '', xiuName: x.name, xiuElem: x.element || '', elem: p.element || x.element || '',
        branch: p.branch || (h && h.branch) || '',
        house: h, houseIndex: p.houseIndex, state: p.state || '',
        status: p.status || [], shensha: p.shensha || [], huayao: p.huayao || []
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

    var ctx = {
      data: data, meta: meta, input: data.input || {},
      houseList: houseList, housesByName: housesByName, housesByBranch: housesByBranch, housesByIndex: housesByIndex,
      planetList: planetList, planetsByName: planetsByName,
      solidBranches: solidBranches, weakBranches: weakBranches,
      pillars: pillars, pillarBranches: pillarBranches, yearPillar: yearPillar,
      yearGan: yearGan, yearZhi: yearZhi, dayNight: dayNight, isDay: !!(meta.day || dayNight === '昼生'),
      lifeBranch: lifeBranch, lifeHouse: lifeHouse, lifeXiu: lifeXiu,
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

  function tianGuanBafa(ctx) {
    var tg = ctx.tianGuanStar;
    if (!tg) return null;
    var b = tg.house ? tg.house.branch : '';
    return {
      star: tg.name,
      branch: b,
      house: tg.house,
      shou: !!b && b === ctx.lifeBranch,
      chong: !!b && opp(ctx.lifeBranch) === b,
      diao: sanhe(ctx.lifeBranch, b),
      tian: !!b && inList(ctx.pillarBranches, b),
      jing: !!(tg.xiuElem && ctx.lifeXiu && ctx.lifeXiu.element && tg.xiuElem === ctx.lifeXiu.element),
      mingzhuHuaGuan: !!(ctx.lifeDegreeStar && tg.name === ctx.lifeDegreeStar.name),
      strong: !!(tg.house && tg.house.strength === '强'),
      solid: !!(tg.house && tg.house.state === '实')
    };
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
    var xxHouse = ctx.housesByBranch[xx.branch] || null;
    var yxHouse = ctx.housesByBranch[yx.branch] || null;
    var nowStarsInLimit = [];
    (data.nowPlanets || []).forEach(function (p) {
      if (cur && (p.branch === cur.branch || p.houseIndex === (house && house.index))) {
        nowStarsInLimit.push(p.name);
      }
    });
    var changeFirstYear = false;
    if (cur && nowDate && cur.startDate && String(cur.startDate).slice(0, 4) === String(nowDate).slice(0, 4)) {
      changeFirstYear = true;
    }
    return {
      nowDate: nowDate, nowAge: meta.nowAge, taiSui: taiSui, taiBranch: taiBranch,
      cur: cur, house: house,
      limitLord: house ? house.element : '',
      limitStars: house ? (house.planets || []) : [],
      limitNow: limitNow, limitXiuElem: limitXiuElem,
      taiRel: taiRel, taiLifeRel: taiLifeRel,
      xx: xx, xxHouse: xxHouse, yx: yx, yxHouse: yxHouse,
      nowStarsInLimit: nowStarsInLimit, changeFirstYear: changeFirstYear
    };
  }

  // ---------- rules ----------
  var RULES = [
    // ===== 命格总论 =====
    {
      id: 'ming-method', aspect: 'ming', kind: 'fact', title: '立命三主',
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
      id: 'ming-huaguan', aspect: 'ming', kind: 'direct', title: '命主化官',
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
      id: 'ming-tianguan-place', aspect: 'ming', kind: 'fact', title: '天官位置与喜忌',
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
      id: 'ming-bafa', aspect: 'ming', kind: 'fact', title: '天官八法核对',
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
          detail: '守：' + (b.shou ? '是' : '否') + '；冲：' + (b.chong ? '是' : '否') +
            '；钓：' + (b.diao ? '是' : '否') + '；填：' + (b.tian ? '是' : '否') +
            '（四柱地支 ' + esc(ctx.pillarBranches.join('')) + '）；经：' + (b.jing ? '是' : '否') +
            '（命度 ' + esc(fmtXiu(ctx.lifeXiu) || '—') + '，天官所躔 ' +
            esc(fmtXiu(parseXiuSeg(ctx.tianGuanStar.xiu)) || '—') + '）；命主化官：' +
            (b.mingzhuHuaGuan ? '是' : '否') + '。天官在' + esc(b.branch || '—') + '，命宫在' +
            esc(ctx.lifeBranch || '—') + '。原文“串、络、贯”涉同度与量天尺细法，盘面未逐度标注，本页不作推断。'
        };
      }
    },
    {
      id: 'ming-yongxing', aspect: 'ming', kind: 'derived', title: '用星（命度主）受损伤',
      quotes: [
        q('用星为宫度之主而受损伤，则格破', '02-7')
      ],
      match: function (ctx) {
        var ds = ctx.lifeDegreeStar;
        if (!ds) return null;
        var reasons = [];
        if (ds.house && ds.house.strength === '弱') reasons.push('居弱宫');
        if (ds.house && ds.house.state === '虚') reasons.push('落虚宫');
        var keStars = [];
        ctx.planetList.forEach(function (p) {
          if (p.name === ds.name) return;
          if (isKeStar(p.name, ctx.lifeDegreeLord) && sameHouseStar(p, ds)) keStars.push(p.name);
        });
        if (keStars.length) reasons.push('与' + keStars.join('、') + '同宫受克');
        if (!reasons.length) return null;
        return {
          status: 'match',
          detail: '命度主' + esc(ds.name) + '为用星，落' + esc(fmtHouse(ds.house)) + '；' +
            esc(reasons.join('、')) + '。原文以“受损伤则格破”为言；“受损伤”未细列标准，本页以弱宫、虚地、同宫受克三项核对，尚须结合实际。'
        };
      }
    },
    {
      id: 'ming-siyu', aspect: 'ming', kind: 'direct', title: '四余与三主共躔',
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
      id: 'ming-strong-weak', aspect: 'ming', kind: 'fact', title: '强宫与弱宫',
      quotes: [
        q('强宫＝命、官、田、妻、男、福、财；弱宫＝兄、奴、疾、相、迁', '02-4'),
        q('命盘十二宫以出生年、月、日、时四支填入者为实宫', '04-1')
      ],
      match: function (ctx) {
        var solid = [], weak = [];
        ctx.houseList.forEach(function (h) {
          if (h.state === '实') solid.push(h.branch + h.name);
          if (h.state === '虚') weak.push(h.branch + h.name);
        });
        return {
          status: 'fact',
          detail: '命宫属强宫；四柱地支 ' + esc(ctx.pillarBranches.join('')) + '。盘面标实：' +
            esc(solid.join('、') || '无') + '；标虚：' + esc(weak.join('、') || '无') + '。'
        };
      }
    },

    // ===== 父母 =====
    {
      id: 'parents-fact', aspect: 'parents', kind: 'fact', title: '日月与田宅',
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
      id: 'parents-night-moon', aspect: 'parents', kind: 'direct', title: '夜生月居阴',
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
      id: 'parents-moon-tu', aspect: 'parents', kind: 'direct', title: '月与土计同宫',
      quotes: [
        q('月为母，值土计又愁生母之不寿', '07-1'),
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
      id: 'parents-sun-huo', aspect: 'parents', kind: 'direct', title: '日与火罗同宫',
      quotes: [
        q('日为父，逢火罗当愁我父之不辰', '04-4')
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
      id: 'parents-tianzhai', aspect: 'parents', kind: 'fact', title: '田宅受用核对',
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
      id: 'parents-sunmoon-ming', aspect: 'parents', kind: 'derived', title: '日月拱命',
      quotes: [
        q('日月照命、拱命、夹命，主父母关爱；日月掩命、克命主，主父母缘薄或管束严', '07-1')
      ],
      match: function (ctx) {
        var sun = getStar(ctx, '日'), moon = getStar(ctx, '月');
        var rel = [];
        if (sun && sanhe(ctx.lifeBranch, sun.house.branch)) rel.push('日三合命宫（拱命）');
        if (moon && sanhe(ctx.lifeBranch, moon.house.branch)) rel.push('月三合命宫（拱命）');
        if (sun && sun.house.branch === ctx.lifeBranch) rel.push('日临命宫');
        if (moon && moon.house.branch === ctx.lifeBranch) rel.push('月临命宫');
        if (!rel.length) return null;
        return {
          status: 'derived',
          detail: rel.join('、') + '。原文将“照命、拱命、夹命”并举，并明言据文义；本页只取“拱命”一项核对。'
        };
      }
    },

    // ===== 婚姻 =====
    {
      id: 'marriage-fact', aspect: 'marriage', kind: 'fact', title: '夫妻宫与妻星',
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
      id: 'marriage-gong-ji', aspect: 'marriage', kind: 'direct', title: '妻宫坐死绝、带孤寡',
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
          detail: '夫妻宫' + esc(fmtHouse(g)) + '，' + esc(hit.join('、')) +
            '；未见原文所列的的杀、劫杀、寡宿全备。原文分吉凶两栏，本页只标条件部分相合，不作婚姻结果断言。'
        };
      }
    },
    {
      id: 'marriage-qixing-kong', aspect: 'marriage', kind: 'direct', title: '妻星居空弱地',
      quotes: [
        q('妻宫主落陷、居空弱地，有的杀、六害、白虎加其宫，必多克害', '07-2')
      ],
      match: function (ctx) {
        var g = getHouse(ctx, '夫妻');
        if (!g) return null;
        var qx = getStar(ctx, g.element);
        if (!qx || !qx.house) return null;
        var weak = qx.house.strength === '弱' || qx.house.state === '虚' || (qx.house.shensha || []).indexOf('空亡') >= 0;
        if (!weak) return null;
        var extras = houseHasShensha(qx.house, ['的杀', '六害', '白虎']);
        return {
          status: extras ? 'match' : 'partial',
          detail: '妻星' + esc(qx.name) + '落' + esc(fmtHouse(qx.house)) +
            '，属空弱地；该宫神煞 ' + esc(shenshaText(qx.house, 8)) + '，' +
            (extras ? '见的杀/六害/白虎之一' : '未见“的杀、六害、白虎”加临') + '。'
        };
      }
    },
    {
      id: 'marriage-qixing-relation', aspect: 'marriage', kind: 'derived', title: '妻星与命主',
      quotes: [
        q('妻星生合命主，夫妻和睦；妻星克命主，妻强夫弱或不相让', '07-2')
      ],
      match: function (ctx) {
        var g = getHouse(ctx, '夫妻');
        if (!g) return null;
        var qx = getStar(ctx, g.element);
        if (!qx) return null;
        var rel = [];
        if (ctx.lifeDegreeStar && qx.name === ctx.lifeDegreeStar.name) rel.push('妻星与命度主同星');
        if (ctx.lifeLordStar && sameHouseStar(qx, ctx.lifeLordStar)) rel.push('妻星与命宫主' + ctx.lifeLordStar.name + '同宫');
        if (ctx.bodyLordStar && sameHouseStar(qx, ctx.bodyLordStar)) rel.push('妻星与身主月同宫');
        if (!rel.length) return null;
        var ke = ctx.lifeDegreeStar && isKeStar(qx.name, ctx.lifeDegreeLord);
        return {
          status: 'derived',
          detail: rel.join('、') + '。' + (ke ? '按五行属妻星克命度主。' : '未见妻星克命主；原文分“生合/克”二端，本页按盘面同宫同星与五行生克取象。')
        };
      }
    },

    // ===== 学业 =====
    {
      id: 'study-fact', aspect: 'study', kind: 'fact', title: '年干取天官·文星·魁星',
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
      id: 'study-mingzhu-guan', aspect: 'study', kind: 'direct', title: '命主化官与定科甲',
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
      id: 'study-wenkui-fact', aspect: 'study', kind: 'fact', title: '文星魁星与身命',
      quotes: [
        q('身命同文魁星，坐文昌长生实地者，须分昼夜日月……则知其人有学、有识、极聪明、多才多艺之士也', '07-3'),
        q('魁星串度，平步青云。钓月贯阳，高登科甲', '03-4'),
        q('考选行魁度并魁星顶度，主中试', '03-4')
      ],
      match: function (ctx) {
        var wx = getStar(ctx, ctx.wenXing), kx = getStar(ctx, ctx.kuiXing), moon = getStar(ctx, '月'), sun = getStar(ctx, '日');
        if (!wx && !kx) return null;
        var bits = [];
        if (wx) {
          bits.push('文星' + wx.name + '在' + wx.house.branch + '·' + wx.house.name +
            (moon && moon.house.branch === wx.house.branch ? '，与身主月同宫' : ''));
        }
        if (kx) {
          bits.push('魁星' + kx.name + '在' + kx.house.branch + '·' + kx.house.name +
            (sun && sun.house.branch === kx.house.branch ? '，与太阳同宫' : '') +
            (sanhe(ctx.lifeBranch, kx.house.branch) ? '，为命宫三合位' : ''));
        }
        return {
          status: 'fact',
          detail: bits.join('；') + '。原文“身命同文魁星、坐文昌长生实地”与“魁星顶度/行魁度”均须合看行限应期；本页仅列本命位置，不作录取断定。'
        };
      }
    },
    {
      id: 'study-tianguan-shouming', aspect: 'study', kind: 'direct', title: '天官守命',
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
      id: 'wealth-fact', aspect: 'wealth', kind: 'fact', title: '财帛田宅盘面',
      quotes: [
        q('财帛宫，人生受用之大端', '07-4'),
        q('福禄照财帛、日月照财帛、田财互垣、身命二主临财、财星逢生旺得令，皆是有财之人', '07-4')
      ],
      match: function (ctx) {
        var cb = getHouse(ctx, '财帛'), td = getHouse(ctx, '田宅');
        if (!cb) return null;
        var sun = getStar(ctx, '日'), moon = getStar(ctx, '月');
        return {
          status: 'fact',
          detail: '财帛宫' + esc(fmtHouse(cb)) + '，守星 ' + esc((cb.planets || []).join('、') || '无') +
            '，宫主 ' + esc(cb.element || '—') + '；田宅宫' + esc(fmtHouse(td)) +
            '，守星 ' + esc((td.planets || []).join('、') || '无') + '，宫主 ' + esc(td.element || '—') + '。' +
            '日月临财帛：' + ((sun && sun.house.branch === cb.branch) || (moon && moon.house.branch === cb.branch) ? '有' : '无') +
            '；身命二主临财：' + ([ctx.lifeLordStar, ctx.lifeDegreeStar, ctx.bodyLordStar].some(function (s) { return s && s.house.branch === cb.branch; }) ? '有' : '无') + '。'
        };
      }
    },
    {
      id: 'wealth-zhengpian', aspect: 'wealth', kind: 'fact', title: '正财与偏财',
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
          var same = z.house.branch === tg.house.branch;
          var ch = opp(z.house.branch) === tg.house.branch;
          var sh = sanhe(z.house.branch, tg.house.branch);
          rel = '正财' + esc(z.name) + '与天官' + esc(tg.name) + '：' +
            (same ? '同宫' : (ch ? '对冲' : (sh ? '三合' : '不同宫、非冲非三合'))) + '（经、络、串、拱、拦截未逐度核）。';
        }
        return {
          status: 'fact',
          detail: '正财' + (z ? '：' + esc(fmtPlanet(z)) + '（' + esc(fmtHouse(z.house)) + '）' : '—') +
            '；偏财' + (p ? '：' + esc(fmtPlanet(p)) + '（' + esc(fmtHouse(p.house)) + '）' : '—') + '。' + rel
        };
      }
    },
    {
      id: 'wealth-siyu-caigong', aspect: 'wealth', kind: 'direct', title: '四余侵财宫',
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
      id: 'wealth-caixing-kong', aspect: 'wealth', kind: 'direct', title: '财星落空弱地',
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
        var weaks = [];
        [z, p].forEach(function (s) {
          if (!s) return;
          if (s.house.state === '虚' || s.house.strength === '弱' || (s.house.shensha || []).indexOf('空亡') >= 0) {
            weaks.push(s.name + '落' + s.house.branch + '·' + s.house.name +
              (s.house.state === '虚' ? '（虚）' : (s.house.strength === '弱' ? '（弱宫）' : '（见空亡）')));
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
          detail: '财星居空弱地：' + esc(weaks.join('；')) + '。劫财' +
            (jieStar ? esc(jieStar.name + '落' + jieStar.house.branch + '·' + jieStar.house.name) : '—') +
            (jieIn.length ? '，见' + esc(jieIn.join('、')) : '，未临财帛、未与正偏财同宫') +
            '。原文所列“失经、刑囚暗耗照财、劫财分夺”未全见，仅标部分合。'
        };
      }
    },
    {
      id: 'wealth-qicai', aspect: 'wealth', kind: 'direct', title: '妻财同局',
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
      id: 'career-fact', aspect: 'career', kind: 'fact', title: '官禄宫与职爵',
      quotes: [
        q('官禄宫不宜财星生旺守照及天雄阳刃，亦不宜官星克命；官星只宜文魁、印星、禄神守照', '07-5'),
        q('官秩看职爵二星；爵星、职星得地，主官品', '07-5')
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
        return {
          status: 'fact',
          detail: '官禄宫' + esc(fmtHouse(gl)) + '，守星 ' + esc((gl.planets || []).join('、') || '无') +
            '，宫主 ' + esc(gl.element || '—') + '，神煞 ' + esc(shenshaText(gl, 8)) + '。' +
            '财星守官禄：' + ((z && z.house.branch === gl.branch) || (p && p.house.branch === gl.branch) ? '有' : '无') +
            '；文魁印禄守官禄：' + (function () {
              var names = [];
              [ctx.wenXing, ctx.kuiXing].forEach(function (n) { if (n && names.indexOf(n) < 0) names.push(n); });
              Object.keys(ctx.tenGods).forEach(function (star) {
                var gd = ctx.tenGods[star].god;
                if ((gd === '正印' || gd === '偏印') && names.indexOf(star) < 0) names.push(star);
              });
              ctx.planetList.forEach(function (p) {
                if (((p.shensha || []).indexOf('禄神') >= 0 || (p.shensha || []).indexOf('印星') >= 0) && names.indexOf(p.name) < 0) names.push(p.name);
              });
              var hit = names.filter(function (n) { var s = getStar(ctx, n); return s && s.house.branch === gl.branch; });
              return hit.length ? '有（' + esc(hit.join('、')) + '）' : '未见（相关星 ' + esc(names.join('、') || '无') + '）';
            })() +
            '。盘面带职元/爵星：' + esc(starNamesWithShensha(ctx, ['职元', '爵星']).join('、') || '无') + '。'
        };
      }
    },
    {
      id: 'career-huaguan', aspect: 'career', kind: 'direct', title: '命主化官',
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
      id: 'career-guansha', aspect: 'career', kind: 'derived', title: '七杀与天官同宫',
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
        ['食神', '正印'].forEach(function (gd) {
          Object.keys(ctx.tenGods).forEach(function (star) {
            if (ctx.tenGods[star].god === gd) {
              var p = getStar(ctx, star);
              if (p) zhi.push(gd + '（' + p.name + '）落' + p.house.branch + '·' + p.house.name);
            }
          });
        });
        return {
          status: 'derived',
          detail: '七杀' + esc(sh.name) + '与天官' + esc(tg.name) + '同宫于' + esc(fmtHouse(sh.house)) +
            '；' + (isKeStar(sh.name, tg.name) ? '金克木，天官/命度主受克。' : '') +
            (sh.house.state === '虚' ? '七杀落虚宫，未坐实。' : '') +
            zhi.join('；') + '。原文“煞不可混官，须食神制之、印泄之”；是否成制化，原文未列细则。'
        };
      }
    },
    {
      id: 'career-limit', aspect: 'career', kind: 'direct', title: '行限迁移官禄福德',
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
      id: 'career-change', aspect: 'career', kind: 'derived', title: '换限之交',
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
      id: 'career-guiren', aspect: 'career', kind: 'fact', title: '贵人相关神煞',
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
      id: 'pers-fact', aspect: 'personality', kind: 'fact', title: '相貌宫与身主',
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
      id: 'pers-xing', aspect: 'personality', kind: 'derived', title: '命主星性',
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
      id: 'pers-shishen', aspect: 'personality', kind: 'derived', title: '命主化曜十神心性',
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
      id: 'pers-fude', aspect: 'personality', kind: 'fact', title: '福德宫',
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
      id: 'pers-yesheng', aspect: 'personality', kind: 'fact', title: '昼夜喜星',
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
      id: 'pers-shun', aspect: 'personality', kind: 'direct', title: '命主顺逆',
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
      id: 'health-fact', aspect: 'health', kind: 'fact', title: '三主与脏腑对应',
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
      id: 'health-jie', aspect: 'health', kind: 'fact', title: '疾厄宫盘面',
      quotes: [
        q('疾厄宫（第八宫）：看命度、身度受克否，起处坐杀否，疾厄宫有何星；火罗计孛、刑囚暗耗诸凶并会，皆主重疾；无星而三方对照有凶星，主带疾', '07-7'),
        q('八煞之宫非特主人疾厄，亦主人一生操权', '07-7')
      ],
      match: function (ctx) {
        var je = getHouse(ctx, '疾厄');
        if (!je) return null;
        return {
          status: 'fact',
          detail: '疾厄宫' + esc(fmtHouse(je)) + '，守星 ' + esc((je.planets || []).join('、') || '无') +
            '，宫主 ' + esc(je.element || '—') + '，神煞 ' + esc(shenshaText(je, 8)) +
            '；命度主/命宫主/身主/身度主在疾厄：' +
            ([ctx.lifeDegreeStar, ctx.lifeLordStar, ctx.bodyLordStar, ctx.selfDegreeStar].filter(function (s) { return s && s.house.branch === je.branch; }).map(function (s) { return s.name; }).join('、') || '无') +
            '。原文以“火罗计孛、刑囚暗耗诸凶并会”为条件，本盘守星 ' +
            esc((je.planets || []).join('、') || '无') + '，未据单词作重疾断定。'
        };
      }
    },
    {
      id: 'health-shouke', aspect: 'health', kind: 'derived', title: '命度主受克',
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
      id: 'health-basha', aspect: 'health', kind: 'derived', title: '身命入八煞',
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
  ];

  // ---------- aspects ----------
  var ASPECTS = [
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
          { k: '文星 / 魁星', v: (ctx.wenXing || '—') + ' / ' + (ctx.kuiXing || '—') }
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
        '合盘（婚恋合盘）：知识库 07-8 ✗ 待补，资料未载；本页不据单盘法冒充合盘'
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
  function analyze(data) {
    var ctx = buildContext(data);
    var L = buildLimitCtx(ctx, data);
    var counts = { direct: 0, derived: 0, fact: 0, match: 0, partial: 0, gaps: 0, rules: 0 };
    RULES.forEach(function (r) {
      if (r.kind === 'fact') counts.fact++;
      else if (r.kind === 'direct') { counts.direct++; counts.rules++; }
      else { counts.derived++; counts.rules++; }
    });
    var aspects = ASPECTS.map(function (a) {
      var list = [];
      RULES.forEach(function (r) {
        if (r.aspect !== a.id) return;
        var res = null;
        try { res = r.match(ctx, L); } catch (e) { res = null; }
        if (!res) return;
        list.push({
          rule: r, status: res.status || 'match', detail: res.detail || '', note: res.note || ''
        });
      });
      list.forEach(function (x) {
        if (x.rule.kind !== 'fact') {
          if (x.status === 'match') counts.match++;
          else if (x.status === 'partial') counts.partial++;
        }
      });
      var facts = a.facts ? a.facts(ctx, L) : [];
      var gaps = a.gaps || [];
      counts.gaps += gaps.length;
      var hits = list.filter(function (x) { return x.rule.kind !== 'fact'; }).length;
      return {
        def: a, facts: facts, rules: list, gaps: gaps,
        hits: hits, total: list.length
      };
    });
    return { ctx: ctx, limit: L, aspects: aspects, counts: counts };
  }

  // ---------- render ----------
  function kindLabel(k) {
    return k === 'direct' ? '原文条件' : (k === 'derived' ? '据文义' : '盘面核对');
  }
  function statusLabel(s) {
    return s === 'match' ? '条件合' : (s === 'partial' ? '部分合' : '盘面');
  }
  function quoteHtml(qu) {
    return '<div class="itp-quote-wrap">' +
      '<blockquote class="itp-quote">“' + esc(qu.t) + '”</blockquote>' +
      '<div class="itp-src">' +
      '<button type="button" class="itp-src-btn" data-item="' + esc(qu.item) + '">细目 ' + esc(qu.item) +
      (ITEM_TITLES[qu.item] ? ' · ' + esc(ITEM_TITLES[qu.item]) : '') + '</button>' +
      '<button type="button" class="itp-src-btn" data-doc="' + esc(qu.doc) + '">详解 ' + esc(qu.doc) + '</button>' +
      '</div></div>';
  }
  function ruleHtml(x) {
    var r = x.rule;
    var cls = 'itp-rule kind-' + r.kind + ' st-' + x.status;
    var html = '<article class="' + cls + '" data-rule="' + esc(r.id) + '">' +
      '<div class="itp-rule-head">' +
      '<span class="itp-kind">' + esc(kindLabel(r.kind)) + '</span>' +
      '<span class="itp-title">' + esc(r.title) + '</span>' +
      '<span class="itp-st">' + esc(statusLabel(x.status)) + '</span>' +
      '</div>' +
      '<div class="itp-detail">' + esc(x.detail) + '</div>';
    if (r.quotes && r.quotes.length) {
      html += '<div class="itp-quotes">' + r.quotes.map(quoteHtml).join('') + '</div>';
    }
    return html + '</article>';
  }
  function aspectHtml(a) {
    var hits = a.rules.filter(function (x) { return x.rule.kind !== 'fact'; }).length;
    var factsHtml = a.facts.map(function (f) {
      return '<div class="itp-fact"><span class="k">' + esc(f.k) + '</span><span class="v">' + esc(f.v) + '</span></div>';
    }).join('');
    var rulesHtml = a.rules.map(ruleHtml).join('');
    var gapsHtml = a.gaps.length ? '<div class="itp-gaps"><div class="itp-gaps-title">资料未载 / 待补</div><ul>' +
      a.gaps.map(function (g) { return '<li>' + esc(g) + '</li>'; }).join('') + '</ul></div>' : '';
    var noneHtml = '';
    if (!hits) {
      noneHtml = '<div class="itp-none">本盘未见该方面可套用的现有明文条件；资料未载者不作断语。</div>';
    }
    return '<section class="card itp-aspect" id="itp-' + a.def.id + '">' +
      '<header class="card-head itp-head">' +
      '<h3><span class="itp-no">' + esc(a.def.no) + '</span>' + esc(a.def.name) + '</h3>' +
      '<span class="itp-count">' + esc(a.def.sub) + ' · 条文 ' + hits + ' 条</span>' +
      '</header>' +
      '<div class="itp-facts">' + factsHtml + '</div>' +
      noneHtml + '<div class="itp-rules">' + rulesHtml + '</div>' + gapsHtml +
      '</section>';
  }
  function limitHtml(a) {
    var ctx = a.ctx, L = a.limit;
    var facts = [];
    if (L.cur) {
      facts.push({ k: '当前大限', v: L.cur.name + '宫（' + L.cur.branch + '）' + L.cur.startDate + ' → ' + L.cur.endDate + '，' + L.cur.startAge + '–' + L.cur.endAge + ' 岁' });
      facts.push({ k: '限宫主 / 守星', v: (L.limitLord || '—') + ' / ' + (L.limitStars.join('、') || '无') });
      facts.push({ k: '限度', v: (L.limitNow.text || L.limitNow.xiu || '—') + '，宿度主 ' + (L.limitXiuElem || '—') });
      facts.push({ k: '换限', v: L.changeFirstYear ? '换限第一年（' + L.cur.startDate + ' 起）' : '非换限第一年' });
    } else {
      facts.push({ k: '当前大限', v: '资料未载（未启用流年或盘面缺大限）' });
    }
    if (L.taiSui) {
      facts.push({ k: '流年太岁', v: L.taiSui + '（' + L.taiBranch + '）' + (L.taiRel ? '，与大限宫：' + L.taiRel : '') + (L.taiLifeRel ? '；与命宫：' + L.taiLifeRel : '；与命宫无填冲钓') });
    }
    if (L.xx && L.xx.branch) facts.push({ k: '小限', v: L.xx.branch + (L.xxHouse ? '·' + L.xxHouse.name : '') });
    if (L.yx && L.yx.branch) facts.push({ k: '月限', v: L.yx.branch + (L.yxHouse ? '·' + L.yxHouse.name : '') });
    if (L.nowStarsInLimit && L.nowStarsInLimit.length) facts.push({ k: '流年星入限宫', v: L.nowStarsInLimit.join('、') });
    var factsHtml = facts.map(function (f) {
      return '<div class="itp-fact"><span class="k">' + esc(f.k) + '</span><span class="v">' + esc(f.v) + '</span></div>';
    }).join('');

    var rules = [];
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
    var factsRules = [
      {
        kind: 'fact', status: 'fact', title: '大限看法',
        detail: '大限所行宫、限主、限度主及限宫所守星如上方盘面；限度主与限宫主“二主皆要得地”为原文原则。',
        quotes: [
          q('大限看所行宫、限主、限度主，及限宫所守星', '05-1'),
          q('有限宫之主，有限度之主，二主皆要得地，不可失于偏废，如看命宫主、命度主一样', '05-1')
        ]
      },
      {
        kind: 'fact', status: 'fact', title: '月限与流星',
        detail: '月限以小限宫起生月；流年星与原守相会为内会、流星自来会合为外会。逐星逐度应事表资料未载。',
        quotes: [
          q('小限宫中起生月，为月限，论月吉凶', '05-6'),
          q('流年吉凶全看内会外会：流星与原守相会，谓之内会；流星自来会合，谓之外会', '05-4')
        ]
      }
    ];
    var allRules = rules.concat(factsRules).map(function (x) {
      return ruleHtml({ rule: { id: 'limit-' + x.title, kind: x.kind, title: x.title, quotes: x.quotes }, status: x.status, detail: x.detail, note: '' });
    }).join('');
    var gaps = [
      '顶星（05-5 ✗ 待补）：现有材料未见专章，仅存散条，本页不作顶星专项推断。',
      '阳九限（05-2 ○）：起例、顺逆、逐年吉凶细目未明，不可据以推演。',
      '月限（05-6 ○）与流星（05-7 ○）：现有材料只有起法与原则，逐月/逐星应事表资料未载。'
    ];
    return '<section class="card itp-aspect" id="itp-limit">' +
      '<header class="card-head itp-head"><h3><span class="itp-no">限</span>当前行限与流年</h3>' +
      '<span class="itp-count">' + esc(L.nowDate || '未启用流年') + (L.taiSui ? ' · 太岁 ' + esc(L.taiSui) : '') + '</span></header>' +
      '<div class="itp-facts">' + factsHtml + '</div>' +
      '<div class="itp-rules">' + allRules + '</div>' +
      '<div class="itp-gaps"><div class="itp-gaps-title">资料未载 / 待补</div><ul>' +
      gaps.map(function (g) { return '<li>' + esc(g) + '</li>'; }).join('') + '</ul></div>' +
      '</section>';
  }
  function gapsCardHtml() {
    var items = [
      {
        title: '05-5 顶星（✗ 待补）',
        text: '知识库细目 05-5 标 ✗ 待补；现有材料未见专章，仅存散条，本页不作顶星专项推断。',
        quotes: [
          q('现有材料未见专章，仅存上述散条', '05-5')
        ]
      },
      {
        title: '07-8 合盘与占卜（✗ 待补）',
        text: '现有材料没有合盘专篇，也没有七政四余占卜盘专篇；不可据单盘法冒充合盘/占卜法。本页不提供合盘与占卜断语。',
        quotes: [
          q('现有归档材料没有合盘专篇', '07-8'),
          q('现有材料没有七政四余占卜盘专篇', '07-8'),
          q('全书亦无合盘、无占卜盘专篇', '07-8'),
          q('现有材料均未及，待补；不可据单盘法冒充合盘/占卜法', '07-8')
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
      '<span class="itp-count">知识库 4 条 ✗ 细目</span></header>' +
      '<p class="itp-note">本页规则全部出自内嵌知识库明文（细目 02-1 至 07-7 及其纲目详解），不补写、不臆断；未找到可套用明文条件者标“资料未载”。知识库 4 条 ✗ 待补细目如下：</p>' +
      '<div class="itp-rules">' + html + '</div>' +
      '</section>';
  }
  function tenGodTableHtml(ctx) {
    var order = ['炁', '水', '罗', '计', '孛', '火', '金', '木', '月', '土'];
    var items = order.map(function (star) {
      var info = ctx.tenGods[star];
      if (!info) return '';
      var p = getStar(ctx, star);
      return '<div class="itp-ten-item"><b>' + esc(star) + '</b>' +
        '<span>' + esc(info.god) + ' · ' + esc(info.huayao === '天官' ? '天官/天印' : info.huayao) + '</span>' +
        '<em>' + (p ? esc(p.house.branch + '·' + p.house.name) : '—') + '</em></div>';
    }).join('');
    return items;
  }
  function headHtml(a) {
    var ctx = a.ctx, m = ctx.meta || {};
    var titleBits = [];
    if (m.lunar && m.lunar.full) titleBits.push(m.lunar.full);
    if (m.trueSolar) titleBits.push('真太阳时 ' + m.trueSolar);
    if (m.location && m.location.city) titleBits.push(m.location.city);
    if (m.zodiac) titleBits.push(m.zodiac);
    if (ctx.dayNight) titleBits.push(ctx.dayNight);
    var nav = [
      ['itp-limit', '行限流年'], ['itp-ming', '命格'], ['itp-parents', '父母'], ['itp-marriage', '婚姻'],
      ['itp-study', '学业'], ['itp-wealth', '财运'], ['itp-career', '事业'],
      ['itp-personality', '性格'], ['itp-health', '健康'], ['itp-gaps', '资料未载']
    ].map(function (x) {
      return '<button type="button" data-goto="' + x[0] + '">' + x[1] + '</button>';
    }).join('');
    return '<section class="card itp-head-card" id="itp-top">' +
      '<header class="card-head"><h3>离线占断</h3><span class="itp-badge">知识库规则 · 本地运行</span></header>' +
      '<p class="itp-note">依据内嵌知识库明文条件与盘面数据自动匹配：每条结论附引文出处，可点开细目/详解；未覆盖处标“资料未载”，不作确定性宿命断言。十神化曜按知识库 03-1“生年干定十神化曜”重算，与星盘页化曜栏的 Moira 起例可能不同，本页以重算者为准。</p>' +
      '<div class="itp-meta">' + titleBits.map(function (x) { return '<span>' + esc(x) + '</span>'; }).join('') + '</div>' +
      '<div class="itp-summary" id="itpSummary"></div>' +
      '<div class="itp-nav">' + nav + '</div>' +
      '<div class="itp-check" id="itpCheck">引文自检：待校验</div>' +
      '<details class="itp-details"><summary>十神化曜（据 03-1 重算）与文星魁星</summary>' +
      '<p class="itp-note">年干 <b>' + esc(ctx.yearGan || '—') + '</b> → 天官（正官）<b>' + esc(ctx.tianGuanStarName || '—') +
      '</b>；文星 <b>' + esc(ctx.wenXing || '—') + '</b>；魁星 <b>' + esc(ctx.kuiXing || '—') + '</b>。' +
      '起例：甲火、乙孛、丙木、丁金、戊土、己月、庚水、辛气、壬计、癸罗；生年干定十神化曜，不以日干。</p>' +
      '<div class="itp-ten">' + tenGodTableHtml(ctx) + '</div>' +
      '<div class="itp-src"><button type="button" class="itp-src-btn" data-item="03-1">细目 03-1 · 天官化曜与象意</button>' +
      '<button type="button" class="itp-src-btn" data-doc="detail-03">详解 detail-03</button></div>' +
      '</details>' +
      '</section>';
  }
  function summaryHtml(a) {
    var c = a.counts;
    return '断语规则 <b>' + c.rules + '</b> 条（原文条件 ' + c.direct + ' · 据文义 ' + c.derived +
      '）· 盘面核对 <b>' + c.fact + '</b> 项；本盘触发 <b>' + (c.match + c.partial) +
      '</b> 条（条件合 ' + c.match + ' · 部分合 ' + c.partial + '）；资料未载/待补 <b>' + c.gaps + '</b> 项。';
  }

  var citeState = { loading: false, result: null, error: null };

  function selfCheck() {
    var K = window.KnowledgeDB;
    if (!K || !K.loaded) return null;
    var total = 0, ok = 0, fails = [];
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
        if (docNorm[qu.doc] && docNorm[qu.doc].indexOf(needle) >= 0) ok++;
        else fails.push(r.id + ':' + qu.item);
        if (!itemSet[qu.item]) {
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
    var text = '引文自检：' + res.ok + '/' + res.total + ' 条原句在对应纲目详解中逐字命中；出处细目 ' +
      res.itemOk + '/' + res.itemTotal + ' 可定位；知识库 ' + (st.items || '—') + ' 细目（● ' +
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

  var lastAnalysis = null;

  function render(data) {
    var el = document.getElementById('interpretBody');
    if (!el) return;
    if (!data) {
      lastAnalysis = null;
      el.innerHTML = '<div class="card"><div class="empty-note">尚未排盘，暂无占断。</div></div>';
      return;
    }
    var a = analyze(data);
    lastAnalysis = a;
    var html = headHtml(a);
    html += limitHtml(a);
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

  function onOpen(data) {
    if (data && !lastAnalysis) render(data);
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
    _q: q
  };

  if (document.readyState === 'loading')
    document.addEventListener('DOMContentLoaded', bind);
  else bind();
})();
