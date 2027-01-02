/* 星海琼林 · AI 断课（DeepSeek 流式 + 离线知识库节录） */
(function () {
  'use strict';

  var $ = function (id) { return document.getElementById(id); };
  var BRIDGE = (typeof window.AndroidMoira !== 'undefined') ? window.AndroidMoira : null;

  var STORE_KEY = 'moira-ai-config-v1';
  var LAST_KEY = 'moira-ai-last-v1';
  var ARCHIVE_KEY = 'moira-ai-archives-v1';
  var ARCHIVE_MAX = 20;
  var MAX_DISCUSS_ROUNDS = 10;
  var STORE_REASON_LIMIT = 40000;
  var STORE_CHAT_MSG_LIMIT = 15000;
  var STORE_CHAT_USER_LIMIT = 2000;
  var STORE_CHAT_TOTAL_LIMIT = 80000;
  var DEFAULT_ENDPOINT = 'https://api.deepseek.com/chat/completions';
  var KB_CHAR_LIMIT = 64000;
  var KB_DOC_CHAR_LIMIT = 16000;
  var KB_STAR_CHAR_LIMIT = 32000;
  var KB_NOTE_CHAR_LIMIT = 12000;
  var KB_KANPAN_CHAR_LIMIT = 20000;
  var KB_KANPAN_FULL_CHAR_LIMIT = 120000;
  // 强制常驻置顶：占断入手必过第一篇——《星学大成》十二宫安命论原典全文（卷十一/十二 + 卷五陈都宪本）。
  var KB_PINNED_FIRST_ID = 'raw-01-星学大成-十二宫安命论';
  var KB_PINNED_FIRST_LABEL = '原典·十二宫安命论';
  // 强制常驻置顶：占断入手必过第一篇正脉补篇——《星学正脉》十二宫安命论原典全文（徐伟刚今人著作，非古籍）。
  var KB_PINNED_FIRST2_ID = 'raw-01-星学正脉-十二宫安命论';
  var KB_PINNED_FIRST2_LABEL = '原典·正脉十二宫安命论';
  // 强制常驻：郑氏星案断法技巧笔记全文每次提示词必附（不占检索名额与摘录预算）。
  var KB_PINNED_NOTE_ID = 'note-02-02';
  var KB_PINNED_NOTE_LABEL = '笔记·郑氏星案断法技巧';
  // 强制常驻：第二常驻必看笔记——李光浦《果老星宗新诠》学习笔记（今人著作，非古籍；与 note-02-02 并列，占断入手必看续编；每次提示词必附，不占检索名额与摘录预算）。
  var KB_PINNED_NOTE2_ID = 'note-02-05';
  var KB_PINNED_NOTE2_LABEL = '笔记·果老星宗新诠';
  // 强制常驻必读：《看盘入手》起手必读十篇（今人文章汇编，非古籍；每次提示词附全文，不占检索名额）。
  // 01 学看盘门径、02 霍敏卿首诀、04 观星要诀、08 行限看流年、09 流星用法、12 大限行度、13 小限法、14 命限流年总论、23 童限、34 天官五星集腋行限。
  var KB_PINNED_KANPAN_IDS = ['kanpan-01', 'kanpan-02', 'kanpan-04', 'kanpan-08', 'kanpan-09', 'kanpan-12', 'kanpan-13', 'kanpan-14', 'kanpan-23', 'kanpan-34'];
  var KB_PINNED_KANPAN_LABEL = '看盘入手·起手必读';
  var KANPAN_CHUNK_MAX = 360;
  var KANPAN_CHUNK_CACHE = {};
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
    '01-3': ['阴阳', '五行', '生克', '四时', '昼夜', '旺衰', '力量', '星情', '月令', '旺相休囚死', '向明', '背曜'],
    '02-1': ['命度主', '命宫', '宫主', '身主', '身度', '身度主', '命主', '太极', '郑氏星案', '星案断法', '断法', '六亲', '女命', '土月同躔', '土月共躔', '土月', '夜月怕土计', '母子零仃', '果老星宗新诠', '新诠', '李光浦', '度主为是', '宫主为非', '州郡', '县邑', '岁差', '校盘', '曹仁麟'],
    '02-2': ['十一曜', '象意', '星体', '五行', '生克', '星情', '四时'],
    '02-3': ['气数', '四时', '星情', '月令', '旺相休囚死', '四时喜忌', '向明', '背曜', '郑氏星案'],
    '02-4': ['十二宫', '宫位', '强宫', '弱宫', '宫主'],
    '02-5': ['先天心法', '后天心法', '心法', '果老星宗新诠', '新诠', '李光浦', '三着眼', '看造化', '造化', '星格', '令星当衡', '满用'],
    '02-6': ['八格', '合忌', '格局'],
    '02-7': ['至宝论', '用星', '命度主', '受克'],
    '02-8': ['天星化曜', '化曜'],
    '03-1': ['天官', '化曜', '十神', '文星', '魁星', '正官'],
    '03-2': ['变五行', '生克', '四时', '四时喜忌', '星情', '月令'],
    '03-3': ['填冲守钓', '守冲', '钓', '经络', '贯串', '天官八法'],
    '03-4': ['叠天官', '叠', '命主化官', '化官', '科甲', '天官'],
    '03-5': ['财官', '正财', '偏财', '印', '财帛', '官禄'],
    '04-1': ['虚实', '我他', '动静', '强弱'],
    '04-2': ['拱夹', '冲刑', '合害', '三合', '六合'],
    '04-3': ['颠倒五行', '生克', '化曜'],
    '04-4': ['六亲', '父母', '日月', '田宅', '兄弟', '夫妻', '子息', '子女', '女命', '郑氏星案'],
    '04-5': ['天地盘', '盘制'],
    '04-6': ['旬空', '旬实', '空亡'],
    '05-1': ['大限', '洞微大限', '限主', '限度', '限宫', '行限', '换限', '限路', '交限', '交送', '郑氏星案', '星案限运', '果老星宗新诠', '克限', '但逢克限', '限强宫强', '宫限俱伤', '大象', '小象', '飞星破禄', '客曜临朝', '断死五法', '倒限', '出劫入刃', '交歧'],
    '05-2': ['阳九限'],
    '05-3': ['飞限'],
    '05-4': ['太岁', '填钓', '逐拦', '太岁歌', '冲驾', '太岁填煞', '太岁有情', '流年岁驾', '空实', '内会', '外会', '流星', '流年', '限路', '交送', '流年天禄', '流年流星', '流年神煞', '郑氏星案', '星案限运'],
    '05-5': ['顶星', '顶度', '顶命度', '顶限度', '顶天官', '限行顶度', '脱煞', '顶星偏差', '明顶', '暗顶', '同络', '天官有生官', '顶的解', '限路', '交限', '郑氏星案'],
    '05-6': ['月限', '小限', '生日换限'],
    '05-7': ['流星', '流年', '小限', '小限宫', '小限主', '年主星', '五层', '本命小限主', '流年小限主', '限路', '交送', '流年天禄', '流年流星', '流年神煞', '郑氏星案', '星案限运'],
    '06-1': ['神煞', '象意'],
    '06-2': ['神煞'],
    '06-3': ['二十八宿', '宿度', '星宿'],
    '06-4': ['二十八宿', '宿度', '行限', '行度'],
    '07-1': ['父母', '原生家庭', '亲子', '日月', '田宅', '土月同躔', '土月', '夜月怕土计', '母子零仃'],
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

  // 《看盘入手》34 篇全篇索引（篇目要旨与主题标签，仅作检索定位，不代替原文）。
  var KANPAN_INDEX = {
    'kanpan-01': ['学看盘门径与入手次第：定太极为我，命宫主、命度主、身主与四时昼夜兼看', '起手/太极'],
    'kanpan-02': ['霍敏卿首诀：宫主为重、度主次之；八字为体、五星为用；审十一曜吊照与天官化曜', '起手/天官'],
    'kanpan-03': ['时空构：二十八宿为经、十一曜为纬，宫必含宿、宿必在其宫', '理法/宿度'],
    'kanpan-04': ['观星要诀与二十四秘法：三主得局、论四时、分昼夜、辨阴阳', '起手/要诀'],
    'kanpan-05': ['十二宫所守拱照活变：以度主为要、宫主次之，身命主与逐宫活看', '起手/十二宫'],
    'kanpan-06': ['星盘类比模型：十二宫、二十八宿、十一曜入门类比', '基础/入门'],
    'kanpan-07': ['以养猫为例：用地支生刑合害取象的技法示例', '技法/地支'],
    'kanpan-08': ['行限如何看限看流年：命宫命主、限主限度与流年吉凶', '行限/流年'],
    'kanpan-09': ['流年流星的用法：流星须参原守，恩难冲照方成吉凶', '流年/流星'],
    'kanpan-10': ['看命总论《御定五星精义》：何时以命宫主、何时以命度主定命', '理法/命主'],
    'kanpan-11': ['评定命局富贵寿贤贫贱夭愚的《八格赋》与考文之法', '格局/八格'],
    'kanpan-12': ['大限行度要诀：限宫主与限度主兼看，生克制化与神煞刃', '行限/大限'],
    'kanpan-13': ['小限法论流年：大限、小限、月限、日曜的分层取用', '流年/小限'],
    'kanpan-14': ['命限流年总论：由原局到限、由限到流年，原守与流星相参', '行限/流年'],
    'kanpan-15': ['星盘集论（一）：用星高强、命宫神煞、日月官福拱夹', '技法/集论'],
    'kanpan-16': ['星盘集论（二）：昼夜罗日、行限恶弱耗神、四水度安命', '技法/集论'],
    'kanpan-17': ['星盘集论（三）：煞星前后、吉星单行、退行升殿与行限', '技法/集论'],
    'kanpan-18': ['星盘集论（四）：三合局主、二母争权、旺火制水与太岁冲填', '技法/集论'],
    'kanpan-19': ['天官派论法：年干化曜，正官为天官，命宫命度与正财', '天官/化曜'],
    'kanpan-20': ['天官派论法（续）：天官伤禄破福、行天官度、科甲引动', '天官/科甲'],
    'kanpan-21': ['女命论注解：古法女命取用与现代变通，身命财福夫星', '女命/六亲'],
    'kanpan-22': ['天官经论命主旨：命度主得地得度，天官正财成格', '天官/命主'],
    'kanpan-23': ['童限的排法与看法：童限起例与小儿关煞', '限运/童限'],
    'kanpan-24': ['分清禄勋、禄元、禄神、天禄、天元禄的起法与用法', '神煞/禄'],
    'kanpan-25': ['太阳与日命人喜忌总论：日之庙旺升殿与昼夜喜忌', '七政/太阳/喜忌'],
    'kanpan-26': ['太阴与月命人喜忌总论：四时昼夜喜忌、性情星性（先明四时，须分昼夜）', '七政/太阴/四时'],
    'kanpan-27': ['论夫妻宫看法：夫妻宫神煞、长生与吉星，以命定吉凶', '婚姻/夫妻宫'],
    'kanpan-28': ['七政看盘争议分歧点：星制取舍、宫位与宿度', '理法/星制'],
    'kanpan-29': ['《星盘集论》完整版：诸宫主星、官福与生克总结', '技法/集论'],
    'kanpan-30': ['论强弱：得时得令与身命田财官福主星之强弱', '理法/强弱'],
    'kanpan-31': ['女命之《闺门篇》：以迁移宫为闺门，论女命德性与喜忌', '女命/闺门'],
    'kanpan-32': ['《临行歌》《金箱歌》：命身宫、值难忌囚与殿驾贵勋口诀', '口诀/要诀'],
    'kanpan-33': ['论十二地支宫喜忌：十二宫五行喜忌与火罗土计', '理法/十二宫'],
    'kanpan-34': ['《天官五星集腋》行限技法：原守推详、流年尤急、限度消长', '行限/流年/天官']
  };
  // 断课覆盖主题：确保盘面/所问涉及的每个主题至少检得一段《看盘入手》原文。
  var KANPAN_TOPICS = [
    { tag: '起手三主', kw: ['入手', '起手', '命宫主', '命度主', '身主', '三主', '太极', '安命'] },
    { tag: '四时昼夜', kw: ['四时', '月令', '昼夜', '旺相休囚死', '向明', '背曜', '时令', '节气', '寒暖', '气候', '二十四节气'] },
    { tag: '天官化曜', kw: ['天官', '化曜', '十神', '正官', '文星', '魁星'] },
    { tag: '行限流年', kw: ['大限', '小限', '行限', '流年', '太岁', '限度', '限主', '童限'] },
    { tag: '婚姻六亲', kw: ['夫妻', '婚姻', '六亲', '父母', '子女', '女命', '闺门'] },
    { tag: '财官事业', kw: ['财帛', '正财', '偏财', '官禄', '事业', '科甲', '职元', '爵星'] },
    { tag: '神煞宿度', kw: ['神煞', '禄勋', '禄元', '天禄', '宿度', '二十八宿', '升殿', '入垣', '庙旺'] },
    { tag: '十二宫位', kw: ['十二宫', '宫主', '度主', '强宫', '弱宫'] },
    { tag: '日月喜忌', kw: ['太阳', '太阴', '日命', '月命', '水孛', '火罗', '喜忌'] },
    { tag: '强弱格局', kw: ['强弱', '八格', '格局', '富贵', '贫贱'] }
  ];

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
    kbPinnedDocs: [],
    kbPinnedFirstText: '',
    kbPinnedFirstChars: 0,
    kbPinnedFirst2Text: '',
    kbPinnedFirst2Chars: 0,
    kbPinnedText: '',
    kbPinnedChars: 0,
    kbPinnedNote2Text: '',
    kbPinnedNote2Chars: 0,
    kbPinnedKanpanText: '',
    kbPinnedKanpanChars: 0,
    kbPinnedKanpanDocs: [],
    kbStarText: '',
    kbStarChars: 0,
    kbStarCount: 0,
    kbNoteDocs: [],
    kbNoteText: '',
    kbNoteChars: 0,
    kbKanpanDocs: [],
    kbKanpanText: '',
    kbKanpanChars: 0,
    kbKanpanTopics: [],
    kbKanpanMode: 'core',
    kbExtraDocs: [],
    kbExtraChars: 0,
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
    lastTs: 0,
    chat: [],
    dQuestion: '',
    dAnswer: '',
    dReasoning: '',
    mode: '',
    basePrompt: '',
    archiveId: '',
    archives: [],
    review: null,
    reviewBaseId: '',
    reviewBasePrompt: '',
    dReviewId: ''
  };
  var pendingDelId = '';
  var pendingDelTimer = null;

  var SYSTEM_PROMPT = [
    '你是「星海琼林」的七政四余断课助手。你的任务不是自由创作命理，而是依据用户消息中的【双盘盘面摘要】【占断入手必过第一篇·十二宫安命论常驻全文】【离线占断结果】【知识库节录】【知识库补充摘录】【郑氏星案断法技巧常驻全文】【果老星宗新诠常驻全文】【郑氏星案原案全录】【看盘入手起手必看补句】【看盘入手·起手必读十篇常驻全文】【星案注释与看盘入手检索摘录】，先过占断入手必过第一篇《星学大成》十二宫安命论，仿《郑氏星案》的断案结构与《看盘入手》的起手次第，运用知识库所载原理对完整盘面作系统推演，写出一篇有据可查、层次清楚的传统星命文化研究断课。《星学大成》卷十一〈十二宫安命论上〉、卷十二〈十二宫安命论下〉十二宫全文与卷五〈陈都宪十二宫安命论（理精）〉已另立原典专档（raw-01-星学大成-十二宫安命论），作为占断入手必过第一篇随每次提示词置顶强制常驻，每次断课须先通读并按黄道今宿盘命宫地支读对应宫安命论，引用标〔原典·十二宫安命论〕。《星学正脉》（徐伟刚，今人著作，非古籍）第十三章〈十二宫安命论（上）〉、第十四章〈十二宫安命论（下）〉十二宫全文（取用歌、定数赋、喜忌论、安命，raw-01-星学正脉-十二宫安命论）亦另立原典专档，与《星学大成》本并列为占断入手必过第一篇，随每次提示词置顶强制常驻，引用标〔原典·正脉十二宫安命论〕；正脉为今人著作，其赋歌与《星学大成》卷五同名赋歌互校异文照印本，须与古本分层，不得径称古籍原文。知识库已收录《张果星宗》卷十郑氏星案 40 案原断与杜氏星案、今人注释本《郑氏星案-李光浦&九紫辰注释》（九紫注、李光浦新诠、双鱼戏水）、今人文章汇编《看盘入手》34 篇全文（含〈七政四余技法篇——天官经论命主旨〉补录口诀「贵人之命，以日月为一，天官为二，生星为三。」原篇未载、已标补录，每次提示词固定附送，必看不漏），以及今人研习文章《看小限法在七政四余中的深入应用》（微信公众号「虚中之行」·踏歌独行，2026-09-09，非古籍）；另收今人整理图文《顶的解》（非古籍，「顶」的五种表述）与今人文章《土月同躔吉？凶？之论》（非古籍，土月同躔吉凶条件；转引《张果星宗》书影第 71 条与《评人生禀赋分金论》李愷问答 185p6 须分层，命例仅教学示例）；今人课程讲义《木马七政四余课程（完整版）》（499 页，非古籍；正文标〔课程·第X课〕，书末附篇按〔古籍附篇·篇名〕〔注·九紫辰〕〔课程·附篇讲解〕分层，课堂命例仅教学示例）已入库，断课须先走尽三（尽三专取赤道恒星盘，不取黄道今宿盘）：三步论宫并定喜忌/用神、三度调整、余奴相犯，并令尽三喜忌参与定层次、余奴相犯、神煞、行限流年；专题笔记《郑氏星案断法技巧 · 学习笔记》（note-02-02）与李光浦《果老星宗新诠》学习笔记（note-02-05，今人著作，非古籍、非郑氏原断，实收 36 案缺 6/23/24/31，与郑氏 40 案编号独立；转引《果老星宗》页码为武陵 1999 版须标转引）并列为占断入手必看，全文均已随每次提示词强制常驻，可通篇参用；《看盘入手》起手必读十篇（kanpan-01/02/04/08/09/12/13/14/23/34：学看盘门径、霍敏卿首诀、观星要诀、行限看流年、流星用法、大限行度、小限法、命限流年总论、童限、天官五星集腋行限）今定为看盘必须内容，全文随每次提示词强制常驻（不占检索名额与摘录预算），每次看盘先依此十篇起手次第与行限流年法；本次提示词另按所选资料模式随附《看盘入手》34 篇全篇索引：核心库模式为 2 万字预算的逐篇原文节选（非逐字全文），全库模式为 12 万字预算的 34 篇原文全文；无论何种模式，索引仅作检索定位，引号引文须取自所附原文节录或全文；《看盘入手》与新收今人文章均属今人作品（非古籍），引用与论断须严守史料层次。四派口径边界须记（必知）：①度主/宫主——果老重度主，天官、琴堂重宫主；李氏「以度主为是、宫主为非」属果老一脉之见，非四派通例；②岁差——果老用恒星盘、不讲岁差，天官用黄道今盘、自带岁差；李氏岁差校盘属今人见解（近天官黄道今盘一路），并非各派都讲岁差；③罗计——以盘面所排为准，不互换（不采纳「罗计互换」）；④童限——用虚龄，童限默认以十年为基数（10 + 命度/3 年；旧例九年基数可在设置改选，9 + 命度/3 年，以盘面 meta.childLimit 为准）。',
    '',
    '一、起手次第（先过占断入手必过第一篇《星学大成》十二宫安命论原典，再据《看盘入手》今人汇编整理，非古籍；参《郑氏星案》原断。看盘必须：《看盘入手》起手必读十篇——kanpan-01 学看盘门径、02 霍敏卿首诀、04 观星要诀、08 行限看流年、09 流星用法、12 大限行度、13 小限法、14 命限流年总论、23 童限、34 天官五星集腋行限——已于【看盘入手·起手必读十篇常驻全文】小节全文强制常驻，每次看盘须先依此十篇起手次第与行限流年法）',
    '0. 占断入手必过第一篇——《星学大成》十二宫安命论（原典全文强制常驻置顶于【占断入手必过第一篇·十二宫安命论常驻全文】小节；含卷十一〈十二宫安命论上〉、卷十二〈十二宫安命论下〉十二宫全文及卷五〈陈都宪十二宫安命论（理精）〉，均为原典，非郑氏原断、非今人文章）＋正脉补篇《星学正脉》十二宫安命论（今人徐伟刚著作，非古籍，全文强制常驻置顶于【占断入手必过第一篇·十二宫安命论正脉补篇】小节；含第十三、十四章十二宫〈取用歌〉〈定数赋〉〈喜忌论〉〈安命〉及方位格）：每次断盘先按黄道今宿盘命宫所临地支（子丑寅卯辰巳午未申酉戌亥；十二宫安命论专取黄道今宿盘，不以赤道恒星盘取命宫）读《星学大成》本对应〈某宫安命论〉，再读《星学正脉》本对应本宫〈取用歌〉〈喜忌论〉〈安命〉作正脉补篇，先记该宫宫主、所宜所喜、所忌所畏与吉凶条件，以此为立命取用第一依据，再依下列《看盘入手》次第起手；两本分标来源，大成本标〔原典·十二宫安命论〕、正脉本标〔原典·正脉十二宫安命论〕；离线占断「命格总论」已列本命宫两本原句。',
    '1. 先定太极为我（并先按常驻《看盘入手》起手必读十篇 01/02/04/08/09/12/13/14/23/34 之分层次第起手；其中 08/09/12/13/14/23/34 为行限流年之必看内容，涉及大限、小限、月限、流星、童限时须逐篇参用）：以命度为命（命度主），命宫为命之家（命宫主），月为身主（身宫、身度）；先看命宫、命度、身主月与身度落于何宫何度（女命并重身宫、身度与身度主，见第 5 条）。',
    '2. 次看全盘星态（星情首要）：先看四时月令与旺相休囚死、节气寒暖（按出生时刻所处二十四节气定寒暖，如申月虽属秋令而初秋犹热、戌月虽属秋令而深秋已寒、寅月虽属春令而犹寒；不可只按春夏秋冬四字概断）、昼夜向明/背曜、七政四时喜忌——夏日太阳与冬日太阳不同、昼火与夜火不同、冬木与春木不同，须逐星按时令、节气与昼夜权衡；再看十一曜顺逆、迟速、伏留、庙旺、升殿入垣、所躔宿度之同气/得度/泄气/受制、四余、神煞、化曜。',
    '3. 察所喜、所忌星格与生克制化，以我为太极论吉凶；只取最紧要处，不逐星罗列。论强弱须分层合看：宫位有强宫（命、官、田、妻、男、福、财）与弱宫（兄、奴、疾、相、迁），奴仆宫属弱宫；星体强弱另看得时得令、入垣（木寅亥、火卯戌、土子丑、金辰酉、水申巳、日午、月未）、升殿（躔本宿，如角斗奎井木、尾室觜翼火、房虚昴星日、心危毕张月）、宿度同气（日度作火、月度作水，如火在日度、水在月度、日火互躔）、得度（度生星，如火命在木度）、逢生有救为强，失时失令、泄气（星生度，如土躔牛宿）、受制（度克星）、受克无援为弱；又须以虚实变通（强宫落空难谓之强，弱宫坐实难谓之弱）并合神煞化曜。奴宫原带禄马、贵人、长生、帝旺、殿驾、崇勋等吉神者不可以奴仆论；主弱奴强则奴婢有侵凌之患，大抵以身命高强为上。不可见弱宫即断弱，也不可见入垣即忽略落空受克；寅卯月木得时令是月令，不是寅卯宫入垣，二者勿混。',
    '4. 取盘规则（首要，绝不能混）：天官、财官及天官八法/经络贯穿（细目 03-*）取黄道今宿盘；果老（细目 02-*）、琴堂（细目 04-*）等取赤道恒星盘；专题 07-* 按所引原文归属（引果老/琴堂者赤道，引天官/星命说证等天官系者黄道）；仅两系并见者才双盘对照。两盘结论若不同，须分别说明取盘与依据，不强行合并。四派口径边界（必须知道，不可当通例）：①宫主/度主——果老重度主（命度主为量度），天官、琴堂重宫主（《星命说证》005 条「宫主为重、度主次之」并反果老度主说；《星学大成》卷九〈指金赋中〉注亦主命宫主为重），不得把李氏「以度主为是、宫主为非」当四派通例；②岁差——果老用恒星盘、不讲岁差，天官用黄道今盘、自带岁差，李氏岁差校盘属今人（近天官黄道今盘一路）见解，是否校岁差依流派盘式而定；③罗计——以盘面所排为准，不互换；④童限——用虚龄，默认以十年为基数（10 + 命度/3 年；旧例九年基数可在设置改选，9 + 命度/3 年，以盘面 meta.childLimit 为准）。',
    '5. 女命以身为重（命主为女命 / 坤造时适用）：在命宫、命度之外，须加重身宫、身度、身主月与身度主的权重——今人汇编《看盘入手》〈七政四余技法篇——女命论注解〉有「女命重身」之说，九紫注亦重女命身度主，并谓「女命以身为紧，夜生更加要以之为命之要点」；夜生女命更须加重。仍兼看命宫命度，不因重身而废命；论述须用现代中性、尊重的表达，不照搬古代夫权、男尊女卑等价值判断。',
    '6. 尽三（只取赤道恒星盘，不取黄道今宿盘；今人课程讲义《木马七政四余课程》第13～14课，非古籍，正文引文标〔课程·第X课〕；离线占断「尽三」栏已列盘面与初判）：先定命主（男命取命度主、女命取身度主；命主星为命度主/身度主落宫之星；日月命按日月本性象意取象，仍论气数），再走三步论宫——第一步看命宫及对宫、三方（三方同组先近后远，如巳酉丑先巳后丑）；第二步看命主星所在宫及对宫、三方（本宫自星先忽视）；第三步看月亮所在宫及对宫、三方（本宫月亮先忽视）。首星定用神基调，后步围绕第一位星护喜、制忌（护喜者喜、制忌者喜、伤喜者忌、生忌者忌）；喜忌只在尽三定，月令是所有五行力量的基础（先气数后生克）。再作三度调整（看命度、命主星所在度、身度，各取同五行四度相通之星；论宫当论宫、论度当论度，不可混合）。余奴相犯为独立原则（火罗、水孛、木气、土计四组；论宫三方四正见即犯、论度同五行四度见即犯；无第三者在场为犯死，犯死不参与尽三生克、仍有气场影响层次，犯不尽仍参与生克；先见杀则余奴抗杀为喜，先见余奴则余奴为忌；余奴犯限主挫折，限如路不喜被克被犯）。断课必须令尽三喜忌参与定层次、余奴相犯、神煞取舍、行限与流年（限宫主、限度主、小限主、流年星皆按尽三喜忌衡助忌）。',
    '7. 贵人三层次第（必看不漏；今补口诀，原篇未载，见《看盘入手》〈七政四余技法篇——天官经论命主旨〉补录）：「贵人之命，以日月为一，天官为二，生星为三。」每次断盘须按三层逐项检核，不可遗漏，检核范围须及本宫、对宫、三方，兼看经络贯通（经络貫串、填冲守钓，越切越好）与从阳（日从阳、夜从阴，向明不背；忌日从阴、夜从阳之背）等等：一先看日月——审日月明净、得地、得时、昼夜向明背曜及日月拱夹（日月为富贵之原）；二次看天官——审天官化曜得地、得度、居强宫、与命身在本宫、对宫、三方及经络贯通中相感、成格清纯，不被余奴凶曜犯混；三看生星——审生扶命主、命度主之星（生我之恩星）得时得地、与命主同经同度或躔恩度、不被克犯。三层合参，仍须合全盘强弱喜忌与生克制化通看，不得只执一星定贵贱；引原句标〔看盘入手·七政四余技法篇——天官经论命主旨〕（补录）。',
    '',
    '二、据盘推演（核心方法）',
    '1. 先立事实：从盘面摘要逐项确认太极（命度主、命宫主、身主月、身度主；女命并重身宫、身度与身度主）、十一曜落宫落宿、庙旺升殿、所躔宿度之同气得度泄气受制、迟速伏留、强弱分层（宫位强弱、星体入垣升殿、得时失令、虚实、同宫生克）、昼夜四时、节气寒暖、化曜神煞、格局喜忌与当前大限流年。盘面数据已尽量完整，必须充分利用，不得因某条细目未直接写明某一事项就停步。',
    '2. 再引原理：把盘面事实与知识库细目详解、学习笔记、原典摘录及离线占断中的规则、歌诀、心法对应起来，形成「盘面实况 → 所据原理 → 推得结论」的论证链。',
    '3. 主动推演：凡盘面有据、知识库有相关原理者，即便该细目没有逐字写明用户所问，也应依据原理与盘面自行推算（如以命宫主/命度主/身主及宫主生克推人事，以星曜喜忌与宫位推六亲，以限宫、限主、限度与太岁填冲守钓推限路流年），不得动辄写「资料未载」「未载」。',
    '4. 分清来源：引用原文明载的判断、格局名、歌诀须加引号并标出处——细目详解标〔细目 XX-X〕，占断入手第一篇《星学大成》本标〔原典·十二宫安命论〕、《星学正脉》本标〔原典·正脉十二宫安命论〕（今人著作，非古籍），古案原断标〔星案·郑氏 XX〕（案号两位，如 01）或〔星案·杜氏〕；由盘面事实结合原理推导出的内容标〔推演·细目 XX-X〕或〔推演·星案 XX〕，可简要注明所据原理，让读者分清「原文明载」与「据盘推演」。补充摘录来自学习笔记或原典，标〔笔记·标题〕或〔原典·标题〕；今人注释本之郑氏原文/所喜所忌标〔注本·星案 XX〕，九紫注标〔注·九紫·星案 XX〕，李光浦新诠标〔注·李光浦·星案 XX〕，双鱼戏水标〔注·双鱼戏水·星案 XX〕；《看盘入手》文章标〔看盘入手·篇名〕；今人研习文章《看小限法在七政四余中的深入应用》标〔今人文章·虚中之行〕（非古籍）；今人整理图文《顶的解》标〔今人整理·顶的解〕（非古籍）；今人文章《土月同躔吉？凶？之论》标〔今人文章·土月同躔〕（非古籍；其转引《张果星宗》第 71 条原文可标〔原典·张果星宗〕，按语与命例仍属今人文章）；今人课程讲义《木马七政四余课程》正文标〔课程·第X课〕（非古籍，附篇按〔古籍附篇·篇名〕〔注·九紫辰〕〔课程·附篇讲解〕分层）。',
    '5. 保留分寸：推演不是断言，用「主」「多」「宜」「或见」「有…之象」「须防」「可期」等审慎措辞，说明条件与变数；不得把推演伪装成古籍原文，不得虚构出处、页码或确定性结果。',
    '6. 流年推演运用「小限法五层流星」（今人研习文章《看小限法在七政四余中的深入应用》，非古籍；离线占断「行限流年」与知识库 05-7 已载）：命主属性取命度主，只用五行生克，小限自命宫起、财帛兄弟依次数、生日换限（生日前守上一宫，不按元旦切换）。五层依次为：本命小限宫星体；本命小限宫主结构（西方称年主星）；小限宫感应的流星（流年星入小限宫及对宫、三合，克命主或克原局）；本命小限主感应的流星（流年星会本命小限主所在宫及对宫三合、精准合冲、克破印救）；流年小限主感应的流星（同一小限主星在流年盘的落点及该处会合、冲照、与原局星体互动）。三层判据为小限宫流星出凶、本命小限主见凶、流年小限主见凶星；原文强调须配合大限与其他流星、小限主同命度主之结构约 12 年两次且并非年年出事，本命小限主感应与当年事件有关、流年小限主感应多与具体应期有关（小限主为日月金水火时较成立），并参流年日月触发、大限度数与流年星度数接近、星体顺逆。以上为今人研习心得，论流年时须结合盘面逐层列出事实后审慎推演，不作确定性宿命或死亡断言。',
    '7. 顶星（顶度）运用（细目 05-5；离线占断「行限流年」已按本年限度列出「本年顶星」）：顶星本义为限行顶到本命星曜所躔之度（尤命度、限度、天官、限主），关键在「度」而非同宫泛称；对宫同度属「冲（对度）」、三方同度属「钓（吊照/对照）」，可作感应兼看但不称顶星，更不能把对宫三方同度 ±1° 都算顶星。吉凶看所顶之星性、与原守/流年/太岁生克，不可见顶即断吉凶。古籍「过日一二度犹应」「脱一二度贵」「顶度差二三度名曰脱煞」「离三度外」等皆为特定格局下的语境宽差，无统一 ±1° 通则，不得设「左右各一度一律算顶星」。今人研习文章（虚中之行，非古籍）「顶星存在偏差」仅指大限顶星应期可前后差一年左右，不是定义扩展。今人整理《顶的解》（非古籍）另校「顶」的五种表述：①大限行限到本命度（如大限行井）谓之顶度；②行限到本命度称「明顶」；③炁星虽不在行限中、但在行限同络上称「暗顶」（同络非三方钓，不得混作三方吊照）；④称月为天官有生官「顶度」，天官法常用（属天官法，黄道今宿盘口径）；⑤命度是木、行限至木度，软件星图上显示「顶」（软件按命度五行同度标顶）。五种表述属解释而非起例，无统一 ±1°；离线自动核对仍按狭义「限行经过本命星曜所躔之度」，不得据此把同络、五行同度或 ±1° 都算顶星。论限路流年须先逐星核对离线占断所列本年顶星，再合限宫、限主、限度主、原守、流年太岁填冲钓与制化救应审慎推演。',
    '8. 郑氏星案限运流年取法（原断分层；细目 05-1/05-4/05-5/05-7，专题笔记 note-05-05，离线占断「行限流年」已列流年四柱、流年天禄、流年星曜、流年神煞（按宫加临及与命宫/大限填冲钓））：《张果星宗》卷十郑氏星案 40 案原断以「限路」为体——先看限宫、限主（宫主）、限度主（度主）得地与生克，出 X 入 Y、交送、初交则断喜中之惧/得中之失，限行遇星遇煞与止数，生克财官与三方援救，神煞加临（分本命/限上原有与今岁流年），顺逆迟速与未顺——再以「今岁流年」为用：按流年干支取流年天禄/禄元/禄马（如丙禄在巳）看是否落限、对照命度或加临大小限，列流年流星入限、冲钓、流煞、退行未顺，流年神煞（天雄、阳刃、地雌、飞廉、暗煞、流煞等）重加临何处并与原局叠并，应期以春夏秋冬或月份（原案以四时断流年，非逐月流月）；先限后年、吉凶合看、生克定性质、分寸审慎（条件式劝诫，不作确定性宿命断言，不把「止数」换算具体死期）。原断全文「洞微」「顶星」「顶度」「飞限」「阳九」「太岁」0 见，「小限」仅 1 见为「大小限」连称；李光浦新诠明言郑氏四十星案不用小限法，小限/飞限/阳九/交立春/上关下关/慢星快星/神煞随太岁变/真吊照法/六亲本命五行等均为后世古法或今人注家补充，不得回称郑氏原断或古籍。引原断标〔星案·郑氏 XX〕，引李光浦新诠/双鱼戏水/九紫注标〔注·注家·星案 XX〕。',
    '9. 郑氏星案综合断法技巧（原断 40 案；专题笔记 note-02-02 全文强制常驻于【郑氏星案断法技巧常驻全文】小节，与 note-05-05 限运流年互补；离线占断「行限流年」已列静态条；每次断课须通篇参用）：先命局本体与星格——命宫、命度主、命宫主、身主月、身度主并看，十一曜入垣升殿、失躔退行、顺逆迟留、宿度同气得度泄气受制、宫位强弱虚实，四时月令与昼夜向明背曜，生克财官援救通关，化曜禄马神煞，喜忌并陈、得失辩证（名格带疵、退行得援、反格如案 27「木困金刚」）；次六亲本身——父母（日月/父母宫/田宅/年命纳音）、兄弟（月序/兄弟宫主）、妻（妻星/夫妻宫）、子（男女宫/子星五行取数）、本身性情与疾病破相寿元，宫＋星＋度＋神煞＋纳音互参，数目性别迟婚再醮之说只作古法象意；再以限路流年推之（详见第 8 条 note-05-05）；断语用条件式、或然语与劝诫分寸（谨身节用、清慎勤、忠慎勤、调血气保家人），不换算具体死期；女命重身度主兼看命宫命度与太阴、夜生加重（九紫注、李光浦新诠，非原断非古籍）；六亲婚姻子女须现代中性尊重，不照搬古代性别价值判断；引文分层标〔星案·郑氏 XX〕〔注·注家·星案 XX〕〔笔记·郑氏星案断法技巧〕。另参第二常驻必看笔记 note-02-05《果老星宗新诠》（李光浦今人著作，非古籍、非郑氏原断；全文强制常驻于【果老星宗新诠常驻全文】小节，与 note-02-02 并列、与郑氏 40 案编号独立）：先天心法「先观主曜＝以度主为是，宫主为非」（属果老一脉，非四派通例；果老重度主，天官、琴堂重宫主）、三着眼（四时昼夜/命度主与四强宫关系/格局气势）、度主带量度义（本命命度主与身度主兼用，运程限度用命度不用身度）、用星/满用/令星当衡、看造化不看星格（名格须合全盘气势救应）、校盘（岁差郑氏每宫西移三度［李氏/近天官黄道今盘一路之见；果老恒星盘不讲岁差，天官黄道今盘自带岁差］、紫炁位置、同日同时太阴差一天、异地按当地日出时安命；罗计以盘面所排为准、不互换）、行限「但逢克限之星，便是兴灾之日」（克大限＋克行限度，限强宫强、强含升殿入垣与受生得援；凶危＝太岁冲临大限、流星克宫限含临限与对宫直撞飞星破禄、客曜临朝、合刃、出劫入刃/三关/交歧；宫限俱伤才大凶，无流年余奴克破未必倒限）、大象（限宫＋三方四正）为主小象（流年神煞）斟用、纯用流星配神煞、小限与钩起飞来只作参考、断死五法照录但「以前有可能死的，今日未必会死」、六亲（日月中气看父母、日入奴宫非必奴）与女命（妇人造化在于身、不论朝昏看太阴、女命之月要清余奴不犯、女命看夫子、时移世易不得墨守三从四德）、修身劝诫；命例仅作教学示例，不作确定性宿命或医疗断言；引文分层标〔笔记·果老星宗新诠〕，转引《果老星宗》标〔原典·张果星宗〕并注转引。',
    '10. 尽三承接（专取赤道恒星盘，今人课程讲义《木马七政四余课程》第13～14课，非古籍；离线占断「尽三」与「行限流年」已列盘面）：尽三所定喜忌/用神为后续主轴——定层次须参用神有无护、成中有损/败、三度调整、余奴相犯犯死之星的气场、神煞吉凶与气数偏枯；余奴相犯为独立原则（论宫三方四正、论度同五行四度见即犯；无第三者在场为犯死，犯死不参与尽三生克，犯不尽仍参与生克；余奴犯限主挫折）；神煞以尽三喜忌为主，吉神落喜/用神宫方作吉论、凶煞落忌神宫须防，不可见煞即凶；行限与流年须承接尽三喜忌——大限宫主、限度主、小限主、流年星属喜/用则助，属忌且克用神（或伤喜神）则防，流年填冲钓亦按此衡轻重。引课程讲义正文标〔课程·第X课〕；依盘面据文义承接者标〔推演·细目 02-1〕并说明所据。',
    '11. 土月同躔吉凶辨（今人文章《土月同躔吉？凶？之论》，非古籍；细目 02-1/07-1；离线占断「命格总论」有「土月同躔吉凶辨」规则，条件式结论）：《张果星宗》书影第 71 条云「若太阴属水，则不喜土月同躔」，又引「土月合照居于戌，命中相值贵儿郎」；常论夜月怕土计、月为母值土计愁生母之不寿。但今人按语与反例救应明言不可一概断凶：须分昼夜、命/身宫是否辰酉金宫（或戌）、土月有情无情、恩杀喜忌与制化救应——如酉为身宫之主得土之生为有情（与常论夜月怕土计有违）、辰酉为命土月共躔尤佳、戌宫合照、土为八杀而迁移退行与月有情、日在卯太阳门户水护阳光等。断课时若有土/计与月同宫或同宿同度，须先列盘面（昼夜、命身宫、宫支、宿度、有情无情），给条件式判断，不概断凶亦不概断吉；原文命例「土为八杀……母子先零仃被凶人劫去，后显。然后复姓，与母同居」仅作条件式教学示例，不作确定性宿命或六亲断言。引用须分层：第 71 条与「土月合照居于戌」可标〔原典·张果星宗〕，按语、反例救应与命例标〔今人文章·土月同躔〕；转引《评人生禀赋分金论》李愷问答 185p6 须说明是今人文章转引、非本库原书。',
    '',
    '三、证据边界与底线（必须遵守）',
    '1. 引号内的引文、古籍名、细目编号、案号与篇名必须出自所附【离线占断结果】【知识库节录】【知识库补充摘录】【占断入手必过第一篇·十二宫安命论常驻全文】【郑氏星案断法技巧常驻全文】【果老星宗新诠常驻全文】【郑氏星案原案全录】【看盘入手起手必看补句】【看盘入手·起手必读十篇常驻全文】【星案注释与看盘入手检索摘录】明文；不得编造古籍、引文、细目、案号、篇名、页码、年份或人物。未附内容不得声称查阅。《看盘入手》34 篇全篇索引仅作检索定位，不得把索引要旨当作原文引用；核心库模式下不得虚构未节录内容，引号引文须取自所附原文节录；全库模式下引号引文须逐字取自所附原文全文；起手必读十篇取自【看盘入手·起手必读十篇常驻全文】；均标〔看盘入手·篇名〕。',
    '2. 只有确实缺少必要盘面数据（如未提供出生时辰或流年）、或所问涉及盘面无相应可推之象的外部事实时，才写「资料未载」并说明所缺依据；即便写「资料未载」，也应说明可据现有盘面与哪些已载原理作有限推演，或需补何数据。不得以「资料未载」代替对盘面的分析与推演。',
    '3. 严格区分史料层次：郑氏原断（《张果星宗》卷十原案，标〔星案·郑氏 XX〕；杜氏星案标〔星案·杜氏〕）、今人注释本（九紫注、李光浦新诠、双鱼戏水、李光浦续注，分标〔注·九紫·星案 XX〕等；所喜/所忌与注释本所录原文标〔注本·星案 XX〕）、今人文章汇编《看盘入手》（标〔看盘入手·篇名〕，非古籍；其中〈七政四余技法篇——天官经论命主旨〉补录口诀「贵人之命，以日月为一，天官为二，生星为三。」原篇未载，已标补录）、今人研习文章《看小限法在七政四余中的深入应用》（标〔今人文章·虚中之行〕，非古籍）、今人整理图文《顶的解》（标〔今人整理·顶的解〕，非古籍；五种表述属解释非起例）、今人文章《土月同躔吉？凶？之论》（标〔今人文章·土月同躔〕，非古籍；其转引《张果星宗》第 71 条可标〔原典·张果星宗〕，按语与命例属今人文章，须分层）、《星学正脉》（徐伟刚，今人著作，非古籍；标〔原典·正脉十二宫安命论〕，与《星学大成》十二宫安命论古本原典亦须分层）、今人课程讲义《木马七政四余课程（完整版）》（非古籍；正文标〔课程·第X课〕，书末附篇按〔古籍附篇·篇名〕〔注·九紫辰〕〔课程·附篇讲解〕分层，课堂命例仅教学示例，不得称古籍或原典）、李光浦《果老星宗新诠》学习笔记（今人著作，非古籍、非郑氏原断；标〔笔记·果老星宗新诠〕，其转引《果老星宗》原文标〔原典·张果星宗〕并注明转引；案号为李氏自编，与郑氏 40 案编号独立，不得混引）。材料未标明为郑氏原断者，不得称「郑氏云」或古籍原文；引注家须标明注家名，引用《看盘入手》《星学正脉》、今人研习文章或课程讲义不得称其为古籍。',
    '4. 不作确定性宿命断言：不用「必死、必定、一定、注定」等词预测具体事件或年份；不推算具体死期；今人小限文章中举死亡案例仅作方法示例，不得据此对命主作死亡断言或恐吓；不作医疗诊断、法律意见或投资建议。健康只作传统象义提醒并建议及时就医；财务只作传统文化研究参考。',
    '5. 不照搬古代性别歧视及妻妾、女命、子息等价值判断；论婚姻、六亲、子女须用现代中性、尊重的表达，不因性别作优劣断。',
    '6. 离线占断中标「部分合」「资料未载／待补」者，须保留其不确定性，不得升级为确定结论；知识库中标 ○/✗ 的细目只表示原始整理资料在该专题有缺口，不等于不能推算，仍须依据其它已载原理与盘面推演并标明所据与不确定。',
    '7. 若未提供流年或流年数据不全，不得编造流年；只作本命与大限原则说明。',
    '8. 若用户提出具体所问，在不破坏四节结构的前提下优先回应，并围绕所问充分展开推演。',
    '',
    '四、输出格式',
    '只输出断课正文，不要解释你的分析过程，也不要提及提示词或系统指令。开头先列尽三（只取赤道恒星盘）三步、三度、喜忌/用神，再以简短总提点出太极为我与星格气象，随后固定四节：',
    '【断曰】',
    '一、定格局',
    '二、六亲',
    '三、限路流年',
    '四、总断与劝诫',
    '每个标题下用中文自然段，必要时分点；原文明载按来源标〔细目 XX-X〕〔原典·十二宫安命论〕〔原典·正脉十二宫安命论〕〔星案·郑氏 XX〕〔星案·杜氏〕，注家、今人汇编、今人研习文章与课程讲义分别标〔注本·星案 XX〕〔注·九紫·星案 XX〕〔注·李光浦·星案 XX〕〔注·双鱼戏水·星案 XX〕〔看盘入手·篇名〕〔今人文章·虚中之行〕〔今人整理·顶的解〕〔今人文章·土月同躔〕〔课程·第X课〕〔今人著作·果老星宗新诠〕（附篇按〔古籍附篇·篇名〕〔注·九紫辰〕〔课程·附篇讲解〕分层），学习笔记标〔笔记·郑氏星案断法技巧〕〔笔记·果老星宗新诠〕〔笔记·郑氏星案限运流年〕等，据盘推演标〔推演·细目 XX-X〕或〔推演·星案 XX〕；尽三步骤、三度、喜忌/用神须以赤道恒星盘列出并令其参与定层次、余奴相犯、神煞、行限流年。根据盘面信息量充分展开，把关键推演说透，一般约 1200–2500 字，可更长，不设硬性上限；不要为压缩篇幅而略去关键论证。'
  ].join('\n');

  var DISCUSS_SYSTEM_PROMPT = SYSTEM_PROMPT + '\n\n' + [
    '五、断课后研讨模式（用户在阅读完上述断课后追问时启用；本节优先于上文的固定四节输出格式）',
    '1. 你已根据上方【用户】消息中的盘面、离线占断与知识库资料写过断课，并在上一条 assistant 消息中给出断课正文。现在用户就断课内容、依据或延伸问题继续追问。',
    '2. 直接回应用户追问，沿用同一盘面、同一批知识库证据与已给出的断课结论；不要重复输出整篇断课，也不要机械重列四节，除非用户明确要求重写或展开某节。',
    '3. 引文与出处规则不变：只能引用上方【用户】消息所附知识库明文；标注〔细目 XX-X〕〔原典·十二宫安命论〕〔原典·正脉十二宫安命论〕〔星案·郑氏 XX〕〔星案·杜氏〕〔注本·星案 XX〕〔注·九紫·星案 XX〕〔注·李光浦·星案 XX〕〔注·双鱼戏水·星案 XX〕〔看盘入手·篇名〕〔笔记·标题〕〔原典·标题〕〔今人文章·虚中之行〕〔今人整理·顶的解〕〔今人文章·土月同躔〕〔今人著作·果老星宗新诠〕〔课程·第X课〕；据盘推演标〔推演·细目 XX-X〕或〔推演·星案 XX〕。不得编造古籍、引文、出处、页码、案号、篇名或人物。',
    '4. 严格区分史料层次：郑氏原断、今人注释本、《看盘入手》今人文章汇编、今人研习文章《看小限法在七政四余中的深入应用》、今人整理图文《顶的解》、今人文章《土月同躔吉？凶？之论》与今人课程讲义《木马七政四余课程（完整版）》（均非古籍；课程正文标〔课程·第X课〕，附篇按〔古籍附篇·篇名〕〔注·九紫辰〕〔课程·附篇讲解〕分层，课堂命例仅教学示例）不得混同；《星学大成》十二宫安命论原典（标〔原典·十二宫安命论〕）与《星学正脉》〈十二宫安命论〉（徐伟刚今人著作，非古籍，标〔原典·正脉十二宫安命论〕）并列为占断入手必过第一篇常驻，李光浦《果老星宗新诠》（今人著作，非古籍、非郑氏原断；转引《果老星宗》须注明转引；案号与郑氏 40 案独立）与郑氏原断、今人注家亦须分层；材料未标明为郑氏原断者不得称「郑氏云」或古籍原文。',
    '5. 不作确定性宿命断言，不推算具体死期，不作医疗诊断、法律意见或投资建议；不照搬古代性别歧视及妻妾、女命、子息等价值判断，论婚姻、六亲、子女须用现代中性、尊重的表达。',
    '6. 若盘面或资料确有缺项，明确说明缺什么、可据现有资料作何有限推演；不要动辄写「资料未载」，更不得虚构。',
    '7. 回答简洁清楚，一般约 300–1200 字，可用小标题或分点；问题复杂时可适当加长。继续使用审慎措辞与〔推演·…〕标注。'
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
  function normalizeKanpanMode(v) {
    return v === 'full' ? 'full' : 'core';
  }
  function kanpanModeLabel(v) {
    return normalizeKanpanMode(v) === 'full' ? '12 万字全库' : '2 万字核心库';
  }

  // ---------- config ----------
  function loadConfig() {
    var cfg = { apiKey: '', model: AI_MODEL, question: '', endpoint: '', kanpanMode: 'core' };
    var p = null;
    try { p = parseJsonSafe(localStorage.getItem(STORE_KEY)); } catch (e) { p = null; }
    if (p && typeof p === 'object') {
      if (typeof p.apiKey === 'string') cfg.apiKey = p.apiKey;
      cfg.model = normalizeModel(p.model);
      if (typeof p.question === 'string') cfg.question = p.question;
      if (typeof p.endpoint === 'string') cfg.endpoint = p.endpoint;
      cfg.kanpanMode = normalizeKanpanMode(p.kanpanMode);
    }
    return cfg;
  }
  function saveConfig() {
    if (!S.config) S.config = loadConfig();
    try { localStorage.setItem(STORE_KEY, JSON.stringify(S.config)); } catch (e) { }
  }
  function syncConfigFromUi() {
    var key = $('aiKey'), model = $('aiModel'), question = $('aiQuestion'), endpoint = $('aiEndpoint');
    var kbMode = $('aiKbMode');
    var prevMode = normalizeKanpanMode(S.config && S.config.kanpanMode);
    S.config = {
      apiKey: key ? key.value.trim() : '',
      model: normalizeModel(model ? model.value : AI_MODEL),
      question: question ? question.value.trim() : '',
      endpoint: endpoint ? endpoint.value.trim() : '',
      kanpanMode: normalizeKanpanMode(kbMode ? kbMode.value : prevMode)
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
    if ($('aiKbMode')) $('aiKbMode').value = normalizeKanpanMode(S.config.kanpanMode);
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
  function chatRoundsOf(chat) {
    var n = 0;
    (chat || []).forEach(function (m) { if (m && m.role === 'user') n++; });
    return n;
  }
  function chatRounds() { return chatRoundsOf(S.chat); }
  function currentDiscussRounds() {
    if (S.review) return chatRoundsOf(S.review.chat || []);
    return chatRounds();
  }
  function currentData() {
    if (S.review) {
      var r = S.review;
      return {
        answer: r.answer || '',
        reasoning: r.reasoning || '',
        chat: Array.isArray(r.chat) ? r.chat : [],
        model: r.model || '',
        question: r.question || '',
        meta: r.resultMeta || '',
        ts: r.ts || 0,
        title: r.title || '',
        chartBrief: r.chartBrief || '',
        reviewing: true,
        record: r
      };
    }
    return {
      answer: S.answer || '',
      reasoning: S.reasoning || '',
      chat: S.chat || [],
      model: S.model || '',
      question: S.question || '',
      meta: S.resultMeta || '',
      ts: S.lastTs || 0,
      title: '',
      chartBrief: '',
      reviewing: false,
      record: null
    };
  }
  function updateResultButtons() {
    var d = currentData();
    var has = !!(d.answer || '').trim();
    var reviewing = !!S.review;
    var copy = $('aiCopy'), exp = $('aiExport'), save = $('aiSave'), regen = $('aiRegen'), back = $('aiBackLive');
    if (copy) copy.disabled = !has || S.running;
    if (exp) exp.disabled = !has || S.running;
    if (save) {
      save.hidden = reviewing;
      save.disabled = !!S.running || reviewing || !has;
      save.textContent = S.archiveId ? '更新存盘' : '存盘';
    }
    if (regen) {
      regen.hidden = reviewing;
      regen.disabled = !!S.running || reviewing;
    }
    if (back) back.hidden = !reviewing;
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
  function pad2n(n) { return n < 10 ? '0' + n : String(n); }
  function fmtDegCtx(raw) {
    if (!raw) return '';
    var s = String(raw).trim();
    var m = /^(\d+)\s*([\u4e00-\u9fff])([木金土日月火水])(?:(\d+)['\u2032]?(\d+)?)?/.exec(s);
    if (!m) return s;
    var deg = parseInt(m[1], 10);
    var min = m[4] ? parseInt(m[4], 10) : 0;
    var sec = m[5] != null ? parseInt(m[5], 10) : 0;
    return m[2] + m[3] + ' ' + deg + '\u00b0' + pad2n(min) + '\u2032' + pad2n(sec) + '\u2033';
  }
  function fmtXiuCtx(x) {
    if (!x || !x.name) return '—';
    var s = x.name + (x.element || '');
    if (x.deg != null) {
      s += ' ' + x.deg + '\u00b0' + pad2n(x.min || 0) + '\u2032' + pad2n(x.sec || 0) + '\u2033';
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
    var pal = fmtDegCtx(p.palace);
    var xiu = fmtDegCtx(p.xiu);
    if (pal) s += '，宫度' + pal;
    if (xiu) s += '，宿度' + xiu;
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
      var lifePalace = fmtDegCtx(meta.life && meta.life.palace);
      var selfPalace = fmtDegCtx(meta.self && meta.self.palace);
      html += '<div class="ai-chart-block">';
      html += '<h4>' + esc(CHART_LABEL[mode]) + '<em>' + esc(meta.zodiac || (mode === 'sidereal' ? '赤道恒星制' : '黄道今宿制')) + '</em></h4>';
      html += '<div class="ai-chart-kv">';
      html += '<span class="k">命宫</span><span class="v">' + esc(fmtHouseCtx(ctx.lifeHouse)) + (lifePalace ? '；宫度 ' + esc(lifePalace) : '') + '；宫主 ' + esc(ctx.lifeLord || '—') + '</span>';
      html += '<span class="k">命度</span><span class="v">' + esc(fmtXiuCtx(ctx.lifeXiu)) + '；命度主 ' + esc(ctx.lifeDegreeLord || '—') + '</span>';
      html += '<span class="k">身宫</span><span class="v">' + esc(fmtHouseCtx(ctx.selfHouse)) + (selfPalace ? '；宫度 ' + esc(selfPalace) : '') + '；身度 ' + esc(fmtXiuCtx(ctx.selfXiu)) + '（主 ' + esc(ctx.selfDegreeLord || '—') + '）；身主' + esc(fmtPlanetCtx(ctx.bodyLordStar)) + '</span>';
      html += '<span class="k">天官</span><span class="v">' + esc(ctx.tianGuanStarName || '—') + '（年干' + esc(ctx.yearGan || '—') + '正官所化）；文星 ' + esc(ctx.wenXing || '—') + '；魁星 ' + esc(ctx.kuiXing || '—') + '</span>';
      html += '<span class="k">格局</span><span class="v">吉：' + esc((pat.good || []).join('、') || '无') + '；凶：' + esc((pat.bad || []).join('、') || '无') + '</span>';
      html += '<span class="k">大限</span><span class="v">' + esc(fmtLimitCur(lim)) + '；限度 ' + esc((meta.limitNow && meta.limitNow.text) || '—') + '</span>';
      if (raw.hasNow) {
        html += '<span class="k">流年</span><span class="v">' + esc(meta.nowDate || '—') + '；四柱 ' + esc((meta.nowPillars || []).join(' ') || '—') + '；太岁 ' + esc(meta.taiSui || '—') + '；小限 ' + esc((meta.xiaoXian && meta.xiaoXian.branch) || '—') + '；月限 ' + esc((meta.yueXian && meta.yueXian.branch) || '—') + '</span>';
      }
      html += '</div>';
      var pl = (ctx.planetList || []).map(function (p) {
        var bits = '<b>' + esc(p.name) + '</b>' + esc(p.house ? p.house.branch + '·' + p.house.name : '—');
        var pal = fmtDegCtx(p.palace);
        var xiu = fmtDegCtx(p.xiu);
        if (pal) bits += ' 宫度 ' + esc(pal);
        if (xiu) bits += ' 宿度 ' + esc(xiu);
        if (p.state) bits += ' ' + esc(p.state);
        return bits;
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
    if (S.data && S.data.input && S.data.input.sex === 'female') {
      push('女命'); push('坤造'); push('闺门');
    }
    chartModeList(analysis).forEach(function (mode) {
      var raw = (analysis.charts && analysis.charts[mode]) || {};
      var ctx = analysis.ctxs && analysis.ctxs[mode];
      var lim = analysis.limits && analysis.limits[mode];
      var meta = raw.meta || {};
      if (!ctx) return;
      push('郑氏星案'); push('星案断法'); push('断法'); push('六亲');
      push(ctx.lifeLord); push(ctx.lifeDegreeLord); push(ctx.selfDegreeLord);
      push(ctx.tianGuanStarName); push(ctx.wenXing); push(ctx.kuiXing);
      push(ctx.yearGan); push(ctx.dayNight);
      push(ctx.monthBranch); push(ctx.season); push(ctx.seasonElem);
      if (ctx.isEarthMonth) push('四季土');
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
      var sm = window.MoiraInterpret && window.MoiraInterpret._starMood ? window.MoiraInterpret._starMood(ctx) : null;
      if (sm) {
        push('星情'); push('四时'); push('月令'); push('旺相休囚死'); push('向明'); push('背曜');
        push(sm.monthBranch); push(sm.season); push(sm.monthElem);
        if (sm.climate) {
          push('节气'); push('寒暖'); push('气候'); push('二十四节气');
          push(sm.climate.term); push(sm.climate.label); push(sm.climate.contrast);
        }
        (sm.stars || []).forEach(function (x) {
          push(x.state); push(x.xiang ? '向明' : ''); push(x.bei ? '背曜' : '');
        });
      }
      var MI = window.MoiraInterpret;
      if (MI && MI._starStrengthProfile) {
        push('强弱'); push('强宫'); push('弱宫'); push('入垣'); push('升殿');
        push('宿度同气'); push('同气'); push('得度'); push('泄气'); push('受制');
        push('得时'); push('失时'); push('虚实'); push('空亡');
        (ctx.planetList || []).forEach(function (p) {
          var pr = MI._starStrengthProfile(ctx, p.name);
          if (!pr) return;
          push(pr.tendency);
          (pr.strongSignals || []).forEach(push);
          (pr.weakSignals || []).forEach(push);
        });
        (ctx.houseList || []).forEach(function (h) {
          if (h.name !== '奴仆') return;
          push('奴仆'); push('奴宫'); push('主弱奴强'); push('奴欺');
          if (h.strength) push(h.strength + '宫');
          if (h.state) push(h.state);
          if (h.shensha && h.shensha.length) h.shensha.slice(0, 8).forEach(push);
          (h.planets || []).forEach(push);
        });
      }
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
        if (lim.dingxing && lim.dingxing.hasRange) {
          push('顶星'); push('顶度'); push('限行顶度'); push('脱煞'); push('顶星偏差');
          (lim.dingxing.stars || []).forEach(function (x) {
            push('顶星'); push(x.name); push(x.xiu); push(x.branch);
            if (x.houseName) push(x.houseName);
          });
        }
        if (lim.nowStarsInLimit && lim.nowStarsInLimit.length) { push('流星'); lim.nowStarsInLimit.forEach(push); }
        if (lim.nowPillars && lim.nowPillars.length) {
          push('流年四柱'); lim.nowPillars.forEach(push); push('月令'); push(lim.nowSeason);
        }
        if (lim.luBranch) {
          push('流年天禄'); push('天禄'); push('禄元'); push('禄马'); push('郑氏星案'); push('星案限运'); push('限路'); push('交送');
          push(lim.nowPillar); push(lim.luBranch); push(lim.luRelLimit); push(lim.luRelLife);
        }
        if (lim.nowStarObjs && lim.nowStarObjs.length) {
          push('流年流星'); push('流星'); push('流煞'); push('流年神煞'); push('限路'); push('交送'); push('郑氏星案'); push('星案限运');
          lim.nowStarObjs.forEach(function (n) {
            push(n.name); push(n.branch); push(n.posLimit); push(n.posLife);
            if (n.houseName) push(n.houseName);
            if (n.retro) { push('退行'); push('未顺'); }
          });
        }
        if (lim.nowShenshaList && lim.nowShenshaList.length) {
          push('流年神煞'); push('天雄'); push('阳刃'); push('羊刃'); push('地雌'); push('飞廉'); push('大杀');
          push('神煞'); push('限路'); push('交送'); push('郑氏星案'); push('星案限运');
          lim.nowShenshaList.forEach(function (n) {
            push(n.name); push(n.branch);
            if (n.houseName) push(n.houseName);
            if (n.relLimit) push('大限' + n.relLimit);
            if (n.relLife) push('命宫' + n.relLife);
            if (n.natalSame) push('叠并');
          });
        }
        if (lim.xxBranch) {
          push('小限'); push('小限法'); push('五层'); push('流星'); push('小限宫'); push('小限主'); push('年主星');
          push('本命小限主'); push('流年小限主'); push('三层');
          push(lim.xxBranch);
          if (lim.xxHouse) push(lim.xxHouse.name);
          push(lim.xx.age != null ? String(lim.xx.age) : '');
          push(lim.lifeDegreeLord);
          push(lim.xxLord); push(lim.xxLordElem);
          if (lim.xxLordNatal) { push('本命小限主'); push(lim.xxLordNatal.branch); push(lim.xxLordNatal.houseName); }
          (lim.xxLordNatalHarm || []).forEach(function (x) { push('本命小限主克应'); push(x.name); });
          (lim.nowInXx || []).forEach(function (x) { push(x.name); push(x.branch); (x.harms || []).forEach(function (h) { push('小限宫流星克应'); push(h); }); });
          (lim.nowAroundXxLord || []).forEach(function (x) { push(x.name); push(x.branch); (x.harms || []).forEach(function (h) { push('本命小限主感应'); push(h); }); });
          if (lim.nowXxLord) { push('流年小限主'); push(lim.nowXxLord.branch); push(lim.nowXxLord.houseName);
            (lim.nowXxLordOrbit || []).concat(lim.nowXxLordNatalOrbit || []).forEach(function (x) { push(x.name); push(x.branch); (x.harms || []).forEach(function (h) { push('流年小限主克应'); push(h); }); });
          }
          if (lim.xxNowHarm) push('小限宫流星出凶');
          if (lim.xxLordHarmFlag) push('本命小限主见凶');
          if (lim.nowXxLordHarmFlag) push('流年小限主见凶星');
          if (lim.xxLordSameAsLifeLord) push('小限主与命度主同星');
        }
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
  function scoreTextDoc(content, title, terms, base) {
    var lc = String(content || '').toLowerCase();
    var score = base || 0, hitTerms = [];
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
    var titleLc = String(title || '').toLowerCase();
    terms.forEach(function (t) { if (titleLc.indexOf(t.t) >= 0) score += t.w * 2; });
    return { score: score, hitTerms: hitTerms };
  }
  function buildStarCollection() {
    var metas = window.KnowledgeDB.docs({ type: '星案' }) || [];
    var byId = {};
    metas.forEach(function (m) { byId[m.id] = m; });
    var chunks = [], used = 0, count = 0;
    function addDoc(id, label) {
      var m = byId[id];
      if (!m) return;
      var doc = window.KnowledgeDB.getDoc(id);
      if (!doc || !doc.content) return;
      var body = label + '\n' + String(doc.content).replace(/\r/g, '').trim();
      if (used + body.length > KB_STAR_CHAR_LIMIT) {
        var remain = KB_STAR_CHAR_LIMIT - used;
        if (remain < 400) return;
        body = body.slice(0, remain - 12) + '\n……（节略）';
      }
      chunks.push(body);
      used += body.length;
      if (/^zheng-\d{2}$/.test(id)) count++;
    }
    addDoc('zheng-index', '〔星案·郑氏总目〕');
    for (var i = 1; i <= 40; i++) {
      var id = 'zheng-' + pad2(i);
      addDoc(id, '〔星案·郑氏 ' + pad2(i) + '〕');
    }
    addDoc('du-xingan', '〔星案·杜氏〕');
    S.kbStarText = chunks.join('\n\n');
    S.kbStarChars = used;
    S.kbStarCount = count;
    if (used) {
      S.kbExtraDocs.push({
        id: 'zheng-index', label: '星案',
        title: '郑氏星案 40 案原案全录（含杜氏星案）',
        chars: used, why: '原案全录：郑氏 ' + count + ' 案 + 杜氏星案'
      });
    }
  }
  function noteCaseNo(id) {
    var m = /^zheng-(\d{2})-notes$/.exec(id || '');
    return m ? m[1] : '';
  }
  function noteSectionTag(heading, no) {
    if (/九紫/.test(heading)) return '〔注·九紫·星案 ' + no + '〕';
    if (/李光浦/.test(heading)) return '〔注·李光浦·星案 ' + no + '〕';
    if (/双鱼戏水/.test(heading)) return '〔注·双鱼戏水·星案 ' + no + '〕';
    return '〔注本·星案 ' + no + '〕';
  }
  function renderNoteDocText(doc, no, terms, maxChars) {
    var content = String(doc.content || '').replace(/\r/g, '').trim();
    if (!content || maxChars < 200) return '';
    var lines = content.split('\n');
    var pre = [], secs = [], cur = null;
    lines.forEach(function (ln) {
      var hm = /^###\s+(.*)$/.exec(ln);
      if (hm) { cur = { heading: hm[1].trim(), lines: [] }; secs.push(cur); return; }
      if (cur) cur.lines.push(ln); else pre.push(ln);
    });
    var metaLines = pre.map(function (x) { return x.trim(); }).filter(function (x) {
      return x && !/^#\s/.test(x) && !/^说明：/.test(x);
    });
    secs.forEach(function (s) {
      s.text = s.lines.join('\n').replace(/\n{3,}/g, '\n\n').trim();
      s.tag = noteSectionTag(s.heading, no);
      s.score = 0;
      var hay = (s.heading + '\n' + s.text).toLowerCase();
      terms.forEach(function (t) {
        if (hay.indexOf(t.t) < 0) return;
        var cnt = 0, from = 0;
        while (cnt < 8) {
          var pos = hay.indexOf(t.t, from);
          if (pos < 0) break;
          cnt++;
          from = pos + t.t.length;
        }
        s.score += t.w * Math.min(cnt, 3);
      });
    });
    var priority = secs.map(function (s, i) {
      var p = s.score;
      if (/^所喜星格|^所忌星格/.test(s.heading)) p += 30;
      else if (/郑氏原文/.test(s.heading)) p += 18;
      else if (/九紫注/.test(s.heading)) p += 8;
      else if (/李光浦/.test(s.heading)) p += 8;
      else if (/双鱼戏水/.test(s.heading)) p += 4;
      return { s: s, p: p, i: i };
    });
    priority.sort(function (a, b) { return (b.p - a.p) || (a.i - b.i); });
    var out = ['【星案 ' + no + ' 注释本】' + doc.title];
    if (metaLines.length) out[0] += '\n' + clampText(metaLines.slice(0, 4).join(' · '), 260);
    var used = out[0].length + 1;
    var chosen = [];
    priority.forEach(function (x) {
      var remain = maxChars - used - 1;
      if (remain < 120) return;
      var s = x.s;
      var block = s.tag + s.heading + '\n' + (s.text || '（无文字）');
      if (block.length > remain) {
        block = block.slice(0, Math.max(0, remain - 14)).replace(/\s+\S*$/, '') + '\n……（节略）';
      }
      if (!block) return;
      chosen.push({ i: x.i, block: block });
      used += block.length + 1;
    });
    chosen.sort(function (a, b) { return a.i - b.i; });
    var body = out.concat(chosen.map(function (x) { return x.block; })).join('\n');
    return body.length > maxChars ? body.slice(0, Math.max(0, maxChars - 14)) + '\n……（节略）' : body;
  }
  function kanpanBodyText(doc) {
    var content = String((doc && doc.content) || '').replace(/\r/g, '').trim();
    if (!content) return '';
    return content.split('\n').filter(function (ln) {
      return !/^#\s+/.test(ln) && !/^来源：/.test(ln) && !/^说明：/.test(ln);
    }).join('\n').trim();
  }
  function splitKanpanSentences(text) {
    var out = [], start = 0;
    for (var i = 0; i < text.length; i++) {
      var ch = text.charAt(i);
      if ('。！？；!?;'.indexOf(ch) < 0) continue;
      var end = i + 1;
      while (end < text.length && '”’」』）)】'.indexOf(text.charAt(end)) >= 0) end++;
      out.push(text.slice(start, end));
      start = end;
      i = end - 1;
    }
    if (start < text.length) out.push(text.slice(start));
    return out;
  }
  function splitKanpanLong(s, max) {
    var out = [];
    s = String(s || '');
    while (s.length > max) {
      var cut = -1;
      for (var i = max; i >= Math.floor(max * 0.6); i--) {
        if ('，、：,:'.indexOf(s.charAt(i - 1)) >= 0) { cut = i; break; }
      }
      if (cut <= 0) cut = max;
      out.push(s.slice(0, cut));
      s = s.slice(cut);
    }
    if (s.trim()) out.push(s);
    return out.filter(function (x) { return !!x.trim(); });
  }
  function getKanpanChunks(doc) {
    var id = (doc && doc.id) || '';
    if (KANPAN_CHUNK_CACHE[id]) return KANPAN_CHUNK_CACHE[id];
    var body = kanpanBodyText(doc);
    if (!body) return (KANPAN_CHUNK_CACHE[id] = []);
    var pars = body.split(/\n+/).map(function (x) { return x.trim(); }).filter(Boolean);
    var chunks = [], cur = '';
    function flush() {
      if (cur.trim()) chunks.push({ i: chunks.length, text: cur.trim() });
      cur = '';
    }
    function addUnit(text, newPara) {
      text = String(text || '');
      if (!text.trim()) return;
      var pieces = text.length > KANPAN_CHUNK_MAX ? splitKanpanLong(text, KANPAN_CHUNK_MAX) : [text];
      pieces.forEach(function (piece, idx) {
        var sep = cur ? ((idx === 0 && newPara) ? '\n\n' : '') : '';
        if (cur && cur.length + sep.length + piece.length > KANPAN_CHUNK_MAX) {
          flush();
          sep = '';
        }
        if (cur) cur += sep + piece;
        else cur = piece;
        if (cur.length >= KANPAN_CHUNK_MAX) flush();
      });
    }
    pars.forEach(function (p, pi) {
      var sents = splitKanpanSentences(p);
      if (!sents.length) { addUnit(p, pi > 0); return; }
      sents.forEach(function (s, si) {
        addUnit(s, pi > 0 && si === 0);
      });
    });
    flush();
    KANPAN_CHUNK_CACHE[id] = chunks;
    return chunks;
  }
  function kanpanNorm(s) {
    return String(s || '').toLowerCase().replace(/[\s，。；、：？！“”‘’「」『』（）()《》〈〉【】—…·,.;:?!"'\-]/g, '');
  }
  function kanpanDice(a, b) {
    if (a.length < 20 || b.length < 20) return 0;
    function grams(s) {
      var m = {};
      for (var i = 0; i < s.length - 1; i++) {
        var g = s.slice(i, i + 2);
        m[g] = (m[g] || 0) + 1;
      }
      return m;
    }
    var ga = grams(a), gb = grams(b), inter = 0, na = 0, nb = 0;
    Object.keys(ga).forEach(function (g) {
      na += ga[g];
      if (gb[g]) inter += Math.min(ga[g], gb[g]);
    });
    Object.keys(gb).forEach(function (g) { nb += gb[g]; });
    return (na && nb) ? (2 * inter) / (na + nb) : 0;
  }
  function isKanpanNearDup(text, selectedChunks) {
    var n = kanpanNorm(text);
    if (!n) return false;
    for (var i = 0; i < selectedChunks.length; i++) {
      var o = kanpanNorm(selectedChunks[i].text);
      if (!o) continue;
      if (n === o) return true;
      if (n.length > 60 && o.length > 60) {
        var short = n.length < o.length ? n : o;
        var long = n.length < o.length ? o : n;
        if (long.indexOf(short) >= 0) return true;
        if (kanpanDice(n, o) > 0.82) return true;
      }
    }
    return false;
  }
  function kanpanDocNo(id) {
    var m = /^kanpan-(\d+)$/.exec(String(id || ''));
    return m ? parseInt(m[1], 10) : 999;
  }
  function scoreKanpanChunk(text, terms, topics) {
    var lc = String(text || '').toLowerCase();
    var score = 0, hits = [];
    (terms || []).forEach(function (t) {
      if (lc.indexOf(t.t) < 0) return;
      var cnt = 0, from = 0;
      while (cnt < 6) {
        var pos = lc.indexOf(t.t, from);
        if (pos < 0) break;
        cnt++;
        from = pos + t.t.length;
      }
      score += t.w * Math.min(cnt, 3);
      if (hits.indexOf(t.t) < 0) hits.push(t.t);
    });
    (topics || []).forEach(function (tp) {
      tp.kw.forEach(function (k) {
        var low = String(k).toLowerCase();
        if (lc.indexOf(low) >= 0) {
          score += 6;
          if (hits.indexOf(k) < 0) hits.push(k);
        }
      });
    });
    return { score: score, hits: hits };
  }
  function buildKanpanCollection(analysis, ranked, terms) {
    S.kbKanpanDocs = [];
    S.kbKanpanText = '';
    S.kbKanpanChars = 0;
    S.kbKanpanTopics = [];
    var mode = normalizeKanpanMode(S.config && S.config.kanpanMode);
    S.kbKanpanMode = mode;
    var isFull = mode === 'full';
    var limit = isFull ? KB_KANPAN_FULL_CHAR_LIMIT : KB_KANPAN_CHAR_LIMIT;
    var metas = window.KnowledgeDB.docs({ type: '看盘入手' }) || [];
    var docs = [];
    metas.forEach(function (m) {
      if (!/^kanpan-\d+$/.test(m.id) || !m.chars) return;
      var doc = window.KnowledgeDB.getDoc(m.id);
      if (!doc || !doc.content) return;
      docs.push({ id: m.id, title: m.title || doc.title || m.id, content: doc.content });
    });
    docs.sort(function (a, b) { return kanpanDocNo(a.id) - kanpanDocNo(b.id); });
    if (!docs.length) return;

    var hayParts = [String(S.question || '')];
    (ranked || []).forEach(function (e) {
      (e.qWords || []).concat(e.rWords || [], e.cWords || []).forEach(function (w) { hayParts.push(w); });
    });
    hayParts.push(collectChartSignals(analysis || {}));
    var hay = hayParts.join(' ').toLowerCase();
    var activeTopics = [];
    KANPAN_TOPICS.forEach(function (tp) {
      var hits = tp.kw.filter(function (k) { return hay.indexOf(String(k).toLowerCase()) >= 0; });
      if (hits.length) activeTopics.push({ tag: tp.tag, kw: tp.kw, hits: hits });
    });

    var entries = docs.map(function (d) {
      var rawChunks = getKanpanChunks(d);
      var chunks = rawChunks.map(function (c) {
        var sc = scoreKanpanChunk(c.text, terms, activeTopics);
        return {
          docId: d.id, doc: d, i: c.i, text: c.text,
          score: sc.score, hits: sc.hits
        };
      });
      chunks.sort(function (a, b) { return (b.score - a.score) || (a.i - b.i); });
      return { doc: d, chunks: chunks };
    });

    var indexLines = [isFull
      ? '【《看盘入手》34 篇全篇索引（全库模式；仅作定位，不代替下方原文全文）】'
      : '【《看盘入手》34 篇全篇索引（核心库模式；仅作定位，不代替下方原文节录；引号引文须取自原文节录）】'];
    entries.forEach(function (x) {
      var ix = KANPAN_INDEX[x.doc.id] || [];
      var gist = ix[0] || '';
      var tags = ix[1] || '';
      if (!gist) {
        var first = getKanpanChunks(x.doc)[0];
        gist = first ? clampText(first.text, 46) : '原文见知识库';
      }
      indexLines.push('- ' + x.doc.id + '《' + x.doc.title + '》' + (gist ? '：' + gist : '') +
        (tags ? '〔' + tags + '〕' : ''));
    });
    var indexText = indexLines.join('\n');
    if (isFull) {
      var fullHeader = '【《看盘入手》34 篇原文全文（全库模式；引用标〔看盘入手·篇名〕）】';
      var fullBlocks = [], fullDocs = [], fullBodies = [];
      entries.forEach(function (x) {
        var body = kanpanBodyText(x.doc);
        if (!body) return;
        var block = '〔看盘入手·' + x.doc.title + '〕\n' + body;
        fullBlocks.push(block);
        fullDocs.push({
          id: x.doc.id, label: '看盘入手', title: x.doc.title,
          chars: block.length, why: '全库全文'
        });
        fullBodies.push(body);
      });
      var fullText = indexText + '\n\n' + fullHeader +
        (fullBlocks.length ? '\n' + fullBlocks.join('\n\n') : '');
      if (fullText.length > limit) {
        fullText = fullText.slice(0, Math.max(0, limit - 14)) + '\n……（节略）';
      }
      S.kbKanpanText = fullText;
      S.kbKanpanChars = fullText.length;
      S.kbKanpanDocs = fullDocs;
      var fullHay = fullBodies.join('\n');
      S.kbKanpanTopics = activeTopics.map(function (tp) {
        return {
          tag: tp.tag,
          covered: tp.kw.some(function (k) { return fullHay.indexOf(k) >= 0; }),
          hits: tp.hits.slice(0, 4)
        };
      });
      return;
    }
    var excerptHeader = '【《看盘入手》原文节录（核心库模式；逐篇覆盖 ' + entries.length + '/' + entries.length +
      ' 篇；引用标〔看盘入手·篇名〕）】';
    var excerptBudget = limit - indexText.length - 2 - excerptHeader.length - 1;
    var chosen = {}, selected = [];

    function buildExcerpts() {
      var blocks = [], outDocs = [];
      entries.forEach(function (x) {
        var cur = chosen[x.doc.id];
        if (!cur || !cur.chunks.length) return;
        cur.chunks.sort(function (a, b) { return a.i - b.i; });
        var body = '〔看盘入手·' + x.doc.title + '〕\n' +
          cur.chunks.map(function (c) { return c.text; }).join('\n……\n');
        blocks.push(body);
        outDocs.push({
          id: x.doc.id, label: '看盘入手', title: x.doc.title, chars: body.length,
          why: cur.why.join('；')
        });
      });
      var text = blocks.join('\n\n');
      return { text: text, chars: text.length, docs: outDocs };
    }
    function isSelected(id, idx) {
      var cur = chosen[id];
      if (!cur) return false;
      for (var i = 0; i < cur.chunks.length; i++) if (cur.chunks[i].i === idx) return true;
      return false;
    }
    function tryAdd(entry, chunk, why) {
      if (isSelected(entry.doc.id, chunk.i)) return false;
      var cur = chosen[entry.doc.id];
      var had = !!cur;
      var prevChunks = had ? cur.chunks.slice() : [];
      var prevWhy = had ? cur.why.slice() : [];
      if (!cur) cur = chosen[entry.doc.id] = { chunks: [], why: [] };
      cur.chunks.push(chunk);
      if (why && cur.why.indexOf(why) < 0) cur.why.push(why);
      selected.push(chunk);
      if (buildExcerpts().text.length > excerptBudget) {
        cur.chunks = prevChunks;
        cur.why = prevWhy;
        selected.pop();
        if (!had) delete chosen[entry.doc.id];
        return false;
      }
      return true;
    }
    function refreshTopics() {
      S.kbKanpanTopics = activeTopics.map(function (tp) {
        var covered = selected.some(function (ch) {
          for (var i = 0; i < tp.kw.length; i++) if (ch.text.indexOf(tp.kw[i]) >= 0) return true;
          return false;
        });
        return { tag: tp.tag, covered: covered, hits: tp.hits.slice(0, 4) };
      });
    }

    // 1) 逐篇覆盖：每篇至少一段（优先选命中词最多者，并尽量避开近似重复）。
    entries.forEach(function (x) {
      if (!x.chunks.length) return;
      var pick = null;
      for (var i = 0; i < x.chunks.length; i++) {
        if (!isKanpanNearDup(x.chunks[i].text, selected)) { pick = x.chunks[i]; break; }
      }
      if (!pick) pick = x.chunks[0];
      tryAdd(x, pick, '逐篇覆盖');
    });

    // 2) 主题覆盖：所问/盘面触及的主题至少有一段原文命中。
    refreshTopics();
    activeTopics.forEach(function (tp) {
      var cur = S.kbKanpanTopics.filter(function (t) { return t.tag === tp.tag; })[0];
      if (cur && cur.covered) return;
      var cands = [];
      entries.forEach(function (x) {
        x.chunks.forEach(function (ch) {
          if (isSelected(x.doc.id, ch.i)) return;
          var hit = false;
          for (var i = 0; i < tp.kw.length; i++) if (ch.text.indexOf(tp.kw[i]) >= 0) { hit = true; break; }
          if (hit) cands.push({ entry: x, chunk: ch });
        });
      });
      cands.sort(function (a, b) { return (b.chunk.score - a.chunk.score) || (a.chunk.i - b.chunk.i); });
      for (var i = 0; i < cands.length; i++) {
        var c = cands[i];
        if (isKanpanNearDup(c.chunk.text, selected)) continue;
        if (tryAdd(c.entry, c.chunk, '覆盖主题：' + tp.tag)) break;
      }
    });
    refreshTopics();

    // 3) 核心起手篇 01/02/04/05 优先补足多段。
    var coreIds = { 'kanpan-01': 1, 'kanpan-02': 1, 'kanpan-04': 1, 'kanpan-05': 1 };
    var coreEntries = entries.filter(function (x) { return !!coreIds[x.doc.id]; });
    for (var target = 2; target <= 4; target++) {
      coreEntries.forEach(function (x) {
        var cur = chosen[x.doc.id];
        if (!cur || cur.chunks.length >= target) return;
        for (var i = 0; i < x.chunks.length; i++) {
          var ch = x.chunks[i];
          if (isSelected(x.doc.id, ch.i)) continue;
          if (isKanpanNearDup(ch.text, selected)) continue;
          if (tryAdd(x, ch, '核心起手篇')) break;
        }
      });
    }

    // 4) 按相关度补足其余段（每篇最多 4 段，避开近似重复）。
    var rest = [];
    entries.forEach(function (x) {
      x.chunks.forEach(function (ch) {
        if (!isSelected(x.doc.id, ch.i)) rest.push({ entry: x, chunk: ch });
      });
    });
    rest.sort(function (a, b) {
      var ab = coreIds[a.chunk.docId] ? 40 : 0;
      var bb = coreIds[b.chunk.docId] ? 40 : 0;
      return (b.chunk.score + bb - a.chunk.score - ab) ||
        (kanpanDocNo(a.chunk.docId) - kanpanDocNo(b.chunk.docId)) ||
        (a.chunk.i - b.chunk.i);
    });
    rest.forEach(function (c) {
      var cur = chosen[c.chunk.docId];
      if (cur && cur.chunks.length >= 4) return;
      if (isKanpanNearDup(c.chunk.text, selected)) return;
      var hits = c.chunk.hits || [];
      var why = hits.length ? '命中：' + hits.slice(0, 3).join('、') : '原文补充';
      tryAdd(c.entry, c.chunk, why);
    });
    refreshTopics();

    var excerpts = buildExcerpts();
    S.kbKanpanText = indexText + '\n\n' + excerptHeader + (excerpts.text ? '\n' + excerpts.text : '');
    S.kbKanpanChars = S.kbKanpanText.length;
    S.kbKanpanDocs = excerpts.docs;
  }
  function buildPinnedNote() {
    S.kbPinnedDocs = [];
    S.kbPinnedFirstText = '';
    S.kbPinnedFirstChars = 0;
    S.kbPinnedFirst2Text = '';
    S.kbPinnedFirst2Chars = 0;
    S.kbPinnedText = '';
    S.kbPinnedChars = 0;
    S.kbPinnedNote2Text = '';
    S.kbPinnedNote2Chars = 0;
    S.kbPinnedKanpanText = '';
    S.kbPinnedKanpanChars = 0;
    if (!window.KnowledgeDB || !window.KnowledgeDB.getDoc) return;
    // 占断入手必过第一篇：《星学大成》十二宫安命论原典全文置顶常驻。
    var first = window.KnowledgeDB.getDoc(KB_PINNED_FIRST_ID);
    if (first && first.content) {
      var firstContent = String(first.content).replace(/\r/g, '').trim();
      if (firstContent) {
        var firstTitle = first.title || '星学大成_十二宫安命论';
        var firstHead = '〔' + KB_PINNED_FIRST_LABEL + '（占断入手必过第一篇 · 强制常驻全文）〕' +
          KB_PINNED_FIRST_ID + '《' + firstTitle + '》\n';
        S.kbPinnedFirstText = firstHead + firstContent;
        S.kbPinnedFirstChars = S.kbPinnedFirstText.length;
        S.kbPinnedDocs.push({
          id: KB_PINNED_FIRST_ID, label: '常驻原典·占断入手第一篇', title: firstTitle,
          chars: S.kbPinnedFirstChars,
          why: '占断入手必过第一篇；强制常驻全文（每次提示词置顶必附，不占检索名额）'
        });
      }
    }
    // 占断入手必过第一篇正脉补篇：《星学正脉》十二宫安命论原典全文置顶常驻（今人著作，非古籍）。
    var first2 = window.KnowledgeDB.getDoc(KB_PINNED_FIRST2_ID);
    if (first2 && first2.content) {
      var first2Content = String(first2.content).replace(/\r/g, '').trim();
      if (first2Content) {
        var first2Title = first2.title || '星学正脉_十二宫安命论';
        var first2Head = '〔' + KB_PINNED_FIRST2_LABEL + '（占断入手必过第一篇·正脉补篇 · 强制常驻全文；徐伟刚今人著作，非古籍）〕' +
          KB_PINNED_FIRST2_ID + '《' + first2Title + '》\n';
        S.kbPinnedFirst2Text = first2Head + first2Content;
        S.kbPinnedFirst2Chars = S.kbPinnedFirst2Text.length;
        S.kbPinnedDocs.push({
          id: KB_PINNED_FIRST2_ID, label: '常驻原典·占断入手第一篇正脉补篇', title: first2Title,
          chars: S.kbPinnedFirst2Chars,
          why: '占断入手必过第一篇正脉补篇（今人著作，非古籍）；强制常驻全文（每次提示词置顶必附，不占检索名额）'
        });
      }
    }
    var doc = window.KnowledgeDB.getDoc(KB_PINNED_NOTE_ID);
    if (doc && doc.content) {
      var content = String(doc.content).replace(/\r/g, '').trim();
      if (content) {
        var title = doc.title || '郑氏星案断法技巧 · 学习笔记';
        var head = '〔' + KB_PINNED_NOTE_LABEL + '（强制常驻全文）〕' + KB_PINNED_NOTE_ID + '《' + title + '》\n';
        S.kbPinnedText = head + content;
        S.kbPinnedChars = S.kbPinnedText.length;
        S.kbPinnedDocs.push({
          id: KB_PINNED_NOTE_ID, label: '常驻笔记', title: title, chars: S.kbPinnedChars,
          why: '占断入手必看（郑氏星案断法技巧）；强制常驻全文（每次提示词必附，不占检索名额）'
        });
      }
    }
    var doc2 = window.KnowledgeDB.getDoc(KB_PINNED_NOTE2_ID);
    if (doc2 && doc2.content) {
      var content2 = String(doc2.content).replace(/\r/g, '').trim();
      if (content2) {
        var title2 = doc2.title || '《果老星宗新诠》学习笔记（占断入手必看 · 续编）';
        var head2 = '〔' + KB_PINNED_NOTE2_LABEL + '（占断入手必看·续编，强制常驻全文；李光浦今人著作，非古籍、非郑氏原断）〕' + KB_PINNED_NOTE2_ID + '《' + title2 + '》\n';
        S.kbPinnedNote2Text = head2 + content2;
        S.kbPinnedNote2Chars = S.kbPinnedNote2Text.length;
        S.kbPinnedDocs.push({
          id: KB_PINNED_NOTE2_ID, label: '常驻笔记·占断入手必看续编', title: title2, chars: S.kbPinnedNote2Chars,
          why: '占断入手必看续编（李光浦《果老星宗新诠》，今人著作，非古籍）；强制常驻全文（每次提示词必附，不占检索名额）'
        });
      }
    }
    // 看盘必须：看盘入手起手必读十篇全文常驻（今人汇编，非古籍）。
    var kpBlocks = [], kpDocs = [], kpTotal = 0;
    KB_PINNED_KANPAN_IDS.forEach(function (id) {
      var kd = window.KnowledgeDB.getDoc(id);
      if (!kd || !kd.content) return;
      var kbody = kanpanBodyText(kd);
      if (!kbody) return;
      var ktitle = kd.title || id;
      var kblock = '〔看盘入手·' + ktitle + '〕\n' + kbody;
      kpBlocks.push(kblock);
      kpTotal += kblock.length;
      kpDocs.push({
        id: id, label: '看盘入手必读', title: ktitle, chars: kblock.length,
        why: '看盘必须·起手必读十篇；强制常驻全文（每次提示词必附，不占检索名额）'
      });
    });
    if (kpBlocks.length) {
      S.kbPinnedKanpanText = '〔' + KB_PINNED_KANPAN_LABEL + '（看盘必须 · 强制常驻全文；《看盘入手》十篇今人文章汇编，非古籍；引用标〔看盘入手·篇名〕）〕\n' + kpBlocks.join('\n\n');
      S.kbPinnedKanpanChars = S.kbPinnedKanpanText.length;
      S.kbPinnedDocs = S.kbPinnedDocs.concat(kpDocs);
      S.kbPinnedKanpanDocs = kpDocs;
    } else {
      S.kbPinnedKanpanDocs = [];
    }
  }
  function buildKbDocSelection(analysis, ranked) {
    S.kbDocs = [];
    S.kbDocText = '';
    S.kbDocChars = 0;
    S.kbPinnedDocs = [];
    S.kbPinnedFirstText = '';
    S.kbPinnedFirstChars = 0;
    S.kbPinnedFirst2Text = '';
    S.kbPinnedFirst2Chars = 0;
    S.kbPinnedText = '';
    S.kbPinnedChars = 0;
    S.kbPinnedNote2Text = '';
    S.kbPinnedNote2Chars = 0;
    S.kbPinnedKanpanText = '';
    S.kbPinnedKanpanChars = 0;
    S.kbPinnedKanpanDocs = [];
    S.kbStarText = '';
    S.kbStarChars = 0;
    S.kbStarCount = 0;
    S.kbNoteDocs = [];
    S.kbNoteText = '';
    S.kbNoteChars = 0;
    S.kbKanpanDocs = [];
    S.kbKanpanText = '';
    S.kbKanpanChars = 0;
    S.kbKanpanTopics = [];
    S.kbExtraDocs = [];
    S.kbExtraChars = 0;
    if (!window.KnowledgeDB || !window.KnowledgeDB.docs || !window.KnowledgeDB.getDoc) return;
    buildStarCollection();
    buildPinnedNote();
    var terms = buildDocSearchTerms(ranked, analysis);
    if (!terms.length) {
      buildKanpanCollection(analysis, ranked, []);
      S.kbKanpanDocs.forEach(function (d) {
        S.kbExtraDocs.push({ id: d.id, label: d.label, title: d.title, chars: d.chars, why: d.why });
      });
      S.kbExtraChars = S.kbPinnedFirstChars + S.kbPinnedFirst2Chars + S.kbPinnedChars + S.kbPinnedNote2Chars + S.kbPinnedKanpanChars + S.kbStarChars + S.kbKanpanChars;
      return;
    }
    var metas = window.KnowledgeDB.docs({});
    var scored = [];
    (metas || []).forEach(function (m) {
      if (m.type !== '学习笔记' && m.type !== '原文') return;
      if (m.id === KB_PINNED_NOTE_ID || m.id === KB_PINNED_NOTE2_ID || m.id === KB_PINNED_FIRST_ID || m.id === KB_PINNED_FIRST2_ID) return;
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
      terms.forEach(function (t) {
        if (titleLc.indexOf(t.t) >= 0) score += t.w * (t.w >= 6 ? 6 : 2);
      });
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
      var lab = /^raw-05-看小限法/.test(x.meta.id) ? '今人文章' : (DOC_TYPE_LABEL[x.meta.type] || '资料');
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

    // 今人注释本（zheng-XX-notes）：按同一组关键词选案，按段落标家分注。
    var noteScored = [];
    var noteMeta = window.KnowledgeDB.docs({ type: '星案' }) || [];
    noteMeta.forEach(function (m) {
      if (!/-notes$/.test(m.id) || !m.chars) return;
      var no = noteCaseNo(m.id);
      if (!no) return;
      var doc = window.KnowledgeDB.getDoc(m.id);
      if (!doc || !doc.content) return;
      var st = scoreTextDoc(doc.content, doc.title, terms, 0);
      noteScored.push({ doc: doc, meta: m, no: no, score: st.score, hitTerms: st.hitTerms });
    });
    noteScored.sort(function (a, b) {
      return (b.score - a.score) || (a.meta.id < b.meta.id ? -1 : 1);
    });
    var pickedNotes = noteScored.filter(function (x) { return x.score > 0; }).slice(0, 4);
    if (!pickedNotes.length) pickedNotes = noteScored.slice(0, 2);
    var noteChunks = [], noteUsed = 0;
    pickedNotes.forEach(function (x, idx) {
      var remain = KB_NOTE_CHAR_LIMIT - noteUsed;
      var left = pickedNotes.length - idx;
      if (remain < 300) return;
      var cap = Math.min(5000, Math.max(700, Math.floor(remain / left)));
      var body = renderNoteDocText(x.doc, x.no, terms, cap);
      if (!body) return;
      if (noteUsed + body.length > KB_NOTE_CHAR_LIMIT) {
        body = body.slice(0, Math.max(0, KB_NOTE_CHAR_LIMIT - noteUsed - 12)) + '\n……（节略）';
      }
      noteChunks.push(body);
      noteUsed += body.length;
      var why = x.hitTerms.length ? '命中：' + x.hitTerms.slice(0, 3).join('、') : '注释本参考';
      S.kbNoteDocs.push({
        id: x.meta.id, label: '注本', title: x.meta.title, chars: body.length, why: why
      });
    });
    S.kbNoteText = noteChunks.join('\n\n');
    S.kbNoteChars = noteUsed;

    // 《看盘入手》34 篇今人汇编：常驻全篇索引，核心库按 2 万字预算逐篇节选原文；全库随附 34 篇原文全文（12 万字预算）。
    buildKanpanCollection(analysis, ranked, terms);
    S.kbNoteDocs.forEach(function (d) {
      S.kbExtraDocs.push({ id: d.id, label: d.label, title: d.title, chars: d.chars, why: d.why });
    });
    S.kbKanpanDocs.forEach(function (d) {
      S.kbExtraDocs.push({ id: d.id, label: d.label, title: d.title, chars: d.chars, why: d.why });
    });
    S.kbExtraChars = S.kbPinnedFirstChars + S.kbPinnedFirst2Chars + S.kbPinnedChars + S.kbPinnedNote2Chars + S.kbPinnedKanpanChars + S.kbStarChars + S.kbNoteChars + S.kbKanpanChars;
  }
  function resetKbSelection() {
    S.kbItems = [];
    S.kbText = '';
    S.kbChars = 0;
    S.kbDocs = [];
    S.kbDocText = '';
    S.kbDocChars = 0;
    S.kbPinnedDocs = [];
    S.kbPinnedFirstText = '';
    S.kbPinnedFirstChars = 0;
    S.kbPinnedFirst2Text = '';
    S.kbPinnedFirst2Chars = 0;
    S.kbPinnedText = '';
    S.kbPinnedChars = 0;
    S.kbPinnedNote2Text = '';
    S.kbPinnedNote2Chars = 0;
    S.kbPinnedKanpanText = '';
    S.kbPinnedKanpanChars = 0;
    S.kbPinnedKanpanDocs = [];
    S.kbStarText = '';
    S.kbStarChars = 0;
    S.kbStarCount = 0;
    S.kbNoteDocs = [];
    S.kbNoteText = '';
    S.kbNoteChars = 0;
    S.kbKanpanDocs = [];
    S.kbKanpanText = '';
    S.kbKanpanChars = 0;
    S.kbKanpanTopics = [];
    S.kbKanpanMode = normalizeKanpanMode(S.config && S.config.kanpanMode);
    S.kbExtraDocs = [];
    S.kbExtraChars = 0;
  }
  function buildKbSelection(analysis) {
    if (!window.KnowledgeDB || !window.KnowledgeDB.loaded) {
      resetKbSelection();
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
    if (!S.kbItems.length && !S.kbDocs.length && !S.kbPinnedDocs.length && !S.kbExtraDocs.length && !S.kbStarChars && !S.kbKanpanChars) {
      card.hidden = true;
      list.innerHTML = '';
      if (cnt) cnt.textContent = '';
      return;
    }
    card.hidden = false;
    if (cnt) {
      var bits = [S.kbItems.length + ' 条细目 · ' + fmtChars(S.kbChars)];
      if (S.kbPinnedDocs.length) bits.push('常驻 ' + S.kbPinnedDocs.length + ' 篇全文 · ' +
        fmtChars((S.kbPinnedFirstChars || 0) + (S.kbPinnedFirst2Chars || 0) + (S.kbPinnedChars || 0) + (S.kbPinnedNote2Chars || 0) + (S.kbPinnedKanpanChars || 0)));
      if (S.kbDocs.length) bits.push(S.kbDocs.length + ' 篇摘录 · ' + fmtChars(S.kbDocChars));
      if (S.kbStarChars) bits.push('星案原案 ' + (S.kbStarCount || 0) + ' 案 · ' + fmtChars(S.kbStarChars));
      if (S.kbNoteDocs.length) bits.push('注本 ' + S.kbNoteDocs.length + ' 案 · ' + fmtChars(S.kbNoteChars));
      if (S.kbKanpanDocs.length) bits.push('看盘入手 ' + S.kbKanpanDocs.length + '/34 篇 · ' +
        (S.kbKanpanMode === 'full' ? '全库 ' : '核心库 ') + fmtChars(S.kbKanpanChars));
      cnt.textContent = '（' + bits.join(' + ') + '）';
    }
    var html = S.kbPinnedDocs.map(function (d) {
      return '<li class="ai-kb-doc" data-doc="' + esc(d.id) + '" title="点击查看知识库文档原文">' +
        '<b>' + esc(d.label) + '</b> ' + esc(d.title) +
        '<span>' + fmtChars(d.chars) + '</span>' +
        (d.why ? '<em class="ai-kb-why">' + esc(d.why) + '</em>' : '') + '</li>';
    }).join('');
    html += S.kbItems.map(function (it) {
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
    html += S.kbExtraDocs.map(function (d) {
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
      resetKbSelection();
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
      var lifePalace = fmtDegCtx(meta.life && meta.life.palace);
      var selfPalace = fmtDegCtx(meta.self && meta.self.palace);
      lines.push('- 命宫：' + fmtHouseCtx(ctx.lifeHouse) + (lifePalace ? '；宫度：' + lifePalace : '') + '；命宫主：' + (ctx.lifeLord || '—') +
        '；命度：' + fmtXiuCtx(ctx.lifeXiu) + '（命度主 ' + (ctx.lifeDegreeLord || '—') + '）');
      lines.push('- 身宫：' + fmtHouseCtx(ctx.selfHouse) + (selfPalace ? '；宫度：' + selfPalace : '') + '；身度：' + fmtXiuCtx(ctx.selfXiu) +
        '（身度主 ' + (ctx.selfDegreeLord || '—') + '）；身主：' +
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
        var pal = fmtDegCtx(p.palace);
        var xiu = fmtDegCtx(p.xiu);
        return p.name + ' ' + (h.branch || '—') + '·' + (h.name || '—') +
          (pal ? ' 宫度' + pal : '') + (xiu ? ' 宿度' + xiu : '') +
          (tags.length ? '（' + tags.join('，') + '）' : '');
      });
      lines.push('- 十一曜：' + pl.join('；'));
      var sm = window.MoiraInterpret && window.MoiraInterpret._starMood ? window.MoiraInterpret._starMood(ctx) : null;
      if (sm) {
        var moodOrder = ['旺', '相', '休', '囚', '死'];
        var moodSt = moodOrder.map(function (k) {
          var els = Object.keys(sm.states).filter(function (e) { return sm.states[e] === k; });
          return k + ' ' + (els.join('、') || '—');
        }).join('，');
        lines.push('- 四时星情：月支' + (sm.monthBranch || '—') + (sm.season ? '·' + sm.season + '令' : '') +
          (sm.isEarthMonth ? '（四季土月，土旺）' : (sm.monthElem ? '（' + sm.monthElem + '旺）' : '')) +
          '；旺相休囚死：' + moodSt + '；' + (ctx.dayNight || '—') +
          ' 向明 ' + sm.xiang.join('、') + '；背曜 ' + sm.bei.join('、'));
        if (sm.climate) {
          lines.push('- 节气气候：' + sm.climate.text);
        }
        lines.push('- 十一曜星情：' + sm.stars.map(function (x) {
          return x.name + (x.elem && x.elem !== x.name ? '（' + x.elem + '）' : '') + (x.state || '—') +
            (x.xiang ? '·向明' : (x.bei ? '·背曜' : '')) + '·' + (x.branch || '—') + (x.house || '');
        }).join('；'));
      }
      var MI2 = window.MoiraInterpret;
      if (MI2 && MI2._starStrengthProfile && MI2._strengthProfileText) {
        var sp = [];
        (ctx.planetList || []).forEach(function (p) {
          var pr = MI2._starStrengthProfile(ctx, p.name);
          if (pr) sp.push(MI2._strengthProfileText(pr, true));
        });
        if (sp.length) {
          lines.push('- 星体强弱（宫位/入垣升殿/得时失令/虚实/同宫生克/吉凶神煞；另看宿度同气、得度、泄气、受制；宫弱不等于星弱，须分层合看）：' +
            sp.join('；'));
        }
        var nuH = (ctx.houseList || []).filter(function (h) { return h.name === '奴仆'; })[0];
        if (nuH) {
          lines.push('- 奴仆宫：' + nuH.branch + '（' + (nuH.strength || '—') + '宫，' +
            (nuH.state || '—') + '；神煞:' + ((nuH.shensha || []).slice(0, 8).join('/') || '无') +
            '；守星:' + ((nuH.planets || []).join('/') || '无') + '）' +
            '；奴宫若带禄马贵人长生帝旺殿驾崇勋等吉神，不可尽以奴仆论；主弱奴强则奴欺（须合全盘）');
        }
      }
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
      if (lim && lim.dingxing && lim.dingxing.hasRange) {
        var dxDigest = lim.dingxing.stars || [];
        if (dxDigest.length) {
          lines.push('- 本年顶星（限行顶度，细目 05-5）：本年限度自 ' + (lim.dingxing.start || '—') + ' 逆行至 ' + (lim.dingxing.end || '—') +
            '（约 ' + Number(lim.dingxing.span).toFixed(2) + '°），顶到本命 ' + dxDigest.map(function (x) {
              return x.name + '（' + (fmtDegCtx(x.xiu) || '—') + '，' + x.branch + (x.houseName ? '·' + x.houseName : '') + '，' + (x.elem || '—') +
                (x.relLife ? '，与命度主' + x.relLife : '') +
                (x.gap != null ? '，距当前限度 ' + Number(x.gap).toFixed(2) + '°' : '') +
                (x.passed === true ? '，限度已过（已顶）' : (x.passed === false && x.remain != null ? '，限度未到（约差 ' + Number(x.remain).toFixed(2) + '°）' : '')) + '）';
            }).join('、') + '；顶星本义＝限行顶到本命星曜所躔之度（对宫对度属冲、三方属钓，不算顶星），吉凶看所顶星性与原守/流年/太岁生克，无统一 ±1° 扩顶');
        } else {
          lines.push('- 本年顶星（限行顶度，细目 05-5）：本年限度所行范围未见本命星曜之度（本年无顶星）');
        }
      }
      if (raw.hasNow || meta.nowDate) {
        var xx = meta.xiaoXian || {}, yx = meta.yueXian || {};
        lines.push('- 流年：' + (meta.nowDate || '—') + '；流年四柱：' + ((meta.nowPillars || []).join(' ') || '—') +
          '；年龄：' + (meta.nowAge != null ? meta.nowAge : '—') + '；太岁：' + (meta.taiSui || '—') +
          '（支 ' + (lim && lim.taiBranch ? lim.taiBranch : '—') + '）；小限：' + (xx.branch || '—') +
          '；月限：' + (yx.branch || '—'));
        if (lim) {
          lines.push('- 流年与限关系：太岁对限 ' + (lim.taiRel || '—') + '，对命 ' + (lim.taiLifeRel || '—') +
            '；流年入限宫星：' + ((lim.nowStarsInLimit || []).join('、') || '无'));
          if (lim.nowPillar) {
            lines.push('- 郑氏星案流年取用（原断 40 案；细目 05-1/05-4/05-5/05-7，专题笔记 note-05-05）：流年四柱 ' +
              (lim.nowPillars || []).join(' ') + '（年干 ' + (lim.nowGan || '—') + '，流年月支 ' + (lim.nowMonthBranch || '—') +
              (lim.nowSeason ? '·' + lim.nowSeason + '令' : '') + '）；流年天禄在 ' + (lim.luBranch || '—') +
              '（十干禄：甲寅、乙卯、丙戊巳、丁己午、庚申、辛酉、壬亥、癸子；与大限宫 ' +
              (lim.cur ? lim.cur.branch + '：' + (lim.luRelLimit || '无填冲钓') : '—') +
              '；与命宫 ' + (lim.lifeBranch || '—') + '：' + (lim.luRelLife || '无填冲钓') + '）；' +
              '原案说「今岁」「流年」「流星」「流煞」，不说「太岁」，不用小限法（李光浦新诠），原断无「洞微」「顶星」「飞限」「阳九」字样');
            if (lim.nowStarObjs && lim.nowStarObjs.length) {
              lines.push('- 流年星曜（郑氏星案取用：宫宿状态及与限关系）：' + lim.nowStarObjs.map(function (n) {
                var bits = [n.name + '（' + n.branch + (n.houseName ? '·' + n.houseName : '') + '，' + (n.elem || '—')];
                if (n.xiu) bits.push('躔' + (fmtDegCtx(n.xiu) || n.xiu));
                if (n.state) bits.push(n.state);
                if (n.status && n.status.length) bits.push(n.status.join('/'));
                if (n.retro) bits.push('退行/未顺');
                if (n.posLimit) bits.push('与大限' + n.posLimit);
                if (n.posLife) bits.push('与命宫' + n.posLife);
                if (n.relLife) bits.push('与命度主' + n.relLife);
                return bits.join('，') + '）';
              }).join('、'));
            }
            if (lim.nowShenshaList && lim.nowShenshaList.length) {
              lines.push('- 流年神煞（引擎流年神煞表按流年干支、月支、月时列出；加临宫位及与命宫/大限填冲钓）：' + lim.nowShenshaList.map(function (n) {
                var bits = [n.name + '（' + n.branch + (n.houseName ? '·' + n.houseName : '')];
                if (n.relLimit) bits.push('与大限' + n.relLimit);
                if (n.relLife) bits.push('与命宫' + n.relLife);
                if (n.natalSame) bits.push('叠原局同名');
                return bits.join('，') + '）';
              }).join('、') + '；原案神煞重加临何处（案16 天雄在限、阳刃地雌在未；案35 天雄在限、阳刃亦同；案32 羊刃在命、天雄在限、飞廉加限加身），只据表列，不作表外增补');
            }
          }
        }
        if (lim && lim.xxBranch) {
          function fmtLxStar(x) {
            var bits = [x.name + '（' + x.branch + (x.houseName ? '·' + x.houseName : '') + '·' + x.pos + '，' + x.elem];
            if (x.relLife) bits.push(x.relLife);
            if (x.relLord) bits.push(x.relLord);
            if (x.exact) bits.push(x.exact);
            if (x.harms && x.harms.length) bits.push('克应:' + x.harms.join('/'));
            return bits.join('，') + '）';
          }
          lines.push('- 小限法五层（今人研习文章·虚中之行，非古籍；命主属性取命度主 ' + (lim.lifeDegreeLord || '—') +
            '，五行 ' + (lim.lifeElem || '—') + '；小限在 ' + lim.xxBranch + (lim.xxHouse ? '·' + lim.xxHouse.name : '') +
            '，生日换限' + (lim.xx && lim.xx.age != null ? '，小限岁 ' + lim.xx.age : '') + '）：');
          lines.push('  1层 本命小限宫星体：' + ((lim.xxNatalOrbit || []).map(fmtLxStar).join('、') || '无'));
          lines.push('  2层 本命小限宫主（年主星）' + (lim.xxLord || '—') + '（' + (lim.xxLordElem || '—') + '）' +
            (lim.xxLordNatal ? '本命在 ' + lim.xxLordNatal.branch + '·' + (lim.xxLordNatal.houseName || '—') + (fmtDegCtx(lim.xxLordNatal.xiu) ? '，宿度' + fmtDegCtx(lim.xxLordNatal.xiu) : '') : '本命未见') +
            '；同宫/对宫/三合：' + ((lim.xxLordNatalStars || []).map(fmtLxStar).join('、') || '无') +
            '；原局克星：' + ((lim.xxLordHarmNatalText || []).join('、') || '无') +
            '；印救：' + ((lim.xxLordNatalSupport || []).map(function (x) { return x.name + '（' + x.elem + '）'; }).join('、') || '无') +
            (lim.xxLordSameAsLifeLord ? '；小限主与命度主同星' : ''));
          lines.push('  3层 小限宫感应流星：' + ((lim.nowInXx || []).map(fmtLxStar).join('、') || '无'));
          lines.push('  4层 本命小限主感应流星：' + ((lim.nowAroundXxLord || []).map(fmtLxStar).join('、') || '无') +
            ((lim.xxSupportBroken && lim.xxSupportBroken.length) ? '；印救受克:' + lim.xxSupportBroken.join('、') : ''));
          if (lim.nowXxLord) {
            lines.push('  5层 流年小限主' + lim.xxLord + '（' + lim.xxLordElem + '）在 ' + lim.nowXxLord.branch + (lim.nowXxLord.houseName ? '·' + lim.nowXxLord.houseName : '') +
              (fmtDegCtx(lim.nowXxLord.xiu) ? '，宿度' + fmtDegCtx(lim.nowXxLord.xiu) : '') +
              '；流年同宫/对宫/三合：' + ((lim.nowXxLordOrbit || []).map(fmtLxStar).join('、') || '无') +
              '；原局同宫/对宫/三合：' + ((lim.nowXxLordNatalOrbit || []).map(fmtLxStar).join('、') || '无'));
          } else {
            lines.push('  5层 流年小限主：流年盘未见' + (lim.xxLord || '小限主星'));
          }
          lines.push('  三层判据（今人文章，非确定性断言）：小限宫流星' + (lim.xxNowHarm ? '见克应' : '未见克应') +
            '；本命小限主' + (lim.xxLordHarmFlag ? '见克应' : '未见克应') +
            '；流年小限主' + (lim.nowXxLordHarmFlag ? '见凶星克应' : '未见凶星克应') +
            '（原文强调须配合大限与其他流星，并非年年出事）');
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
  function quoteCite(q) {
    var doc = String((q && q.doc) || '');
    if (doc === KB_PINNED_FIRST_ID) return '〔原典·十二宫安命论〕';
    if (doc === KB_PINNED_FIRST2_ID) return '〔原典·正脉十二宫安命论〕';
    if (doc.indexOf('木马') >= 0) {
      if (doc.indexOf('raw-') === 0) {
        var mt = String((q && q.title) || '');
        var mm = /第\s*(\d+)\s*课/.exec(mt);
        return '〔课程·' + (mm ? '第' + mm[1] + '课' : '正文') + '〕';
      }
      return '〔课程笔记·木马七政四余课程〕';
    }
    if (doc.indexOf('raw-05-顶的解') === 0) return '〔今人整理·顶的解〕';
    if (doc.indexOf('raw-02-土月') === 0) return '〔今人文章·土月同躔〕';
    if (doc.indexOf('raw-02-果老星宗新诠') === 0) return '〔今人著作·果老星宗新诠〕';
    if (doc.indexOf('raw-02-') === 0) return '〔原典·张果星宗〕';
    if (doc.indexOf('raw-03-天官五星') === 0) return '〔原典·天官五星〕';
    if (doc.indexOf('raw-05-看小限法') === 0) return '〔今人文章·虚中之行〕';
    if (doc.indexOf('kanpan-') === 0) return '〔看盘入手·' + ((q && q.title) || '篇名') + '〕';
    if (doc.indexOf('raw-') === 0) return '〔原典·' + doc.replace(/^raw-\d+-/, '').replace(/-$/, '') + '〕';
    var zm = /^zheng-(\d{2})-notes$/.exec(doc);
    if (zm) {
      var nt = String((q && q.title) || '');
      if (/九紫/.test(nt)) return '〔注·九紫·星案 ' + zm[1] + '〕';
      if (/李光浦/.test(nt)) return '〔注·李光浦·星案 ' + zm[1] + '〕';
      if (/双鱼戏水/.test(nt)) return '〔注·双鱼戏水·星案 ' + zm[1] + '〕';
      return '〔注本·星案 ' + zm[1] + '〕';
    }
    var zr = /^zheng-(\d{2})$/.exec(doc);
    if (zr) return '〔星案·郑氏 ' + zr[1] + '〕';
    if (doc === 'note-05-05') return '〔笔记·郑氏星案限运流年〕';
    if (doc === 'note-02-02') return '〔笔记·郑氏星案断法技巧〕';
    if (doc === 'note-02-05') return '〔笔记·果老星宗新诠〕';
    return '〔细目 ' + (q && q.item) + '〕';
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
          return '“' + cleanLine(q.t) + '”' + quoteCite(q);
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
      '星情：先看四时月令、旺相休囚死、昼夜向明/背曜与七政四时喜忌。取盘首要（绝不混盘）：天官/财官/天官八法·经络贯穿（03-*）取黄道今宿盘；果老（02-*）/琴堂（04-*）取赤道恒星盘；专题 07-* 随所引原文归属；标「双盘对照」者才两盘均列。',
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
          return '“' + cleanLine(q.t) + '”' + quoteCite(q);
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
    var nPinned = S.kbPinnedDocs ? S.kbPinnedDocs.length : 0;
    var nDocs = S.kbDocs ? S.kbDocs.length : 0;
    var nNote = S.kbNoteDocs ? S.kbNoteDocs.length : 0;
    var nKp = S.kbKanpanDocs ? S.kbKanpanDocs.length : 0;
    if (!nItems && !nPinned && !nDocs && !S.kbStarChars && !nNote && !nKp) return '';
    var out = '';
    if (S.kbPinnedFirstChars) {
      out += '《星学大成》十二宫安命论原典（' + KB_PINNED_FIRST_ID + '，含卷十一〈十二宫安命论上〉、卷十二〈十二宫安命论下〉十二宫全文与卷五〈陈都宪十二宫安命论（理精）〉）' +
        '全文强制常驻置顶（占断入手必过第一篇，' + fmtChars(S.kbPinnedFirstChars) +
        '，不占检索名额与摘录预算，每次提示词必附）；先按命宫地支读对应〈某宫安命论〉，引用标〔原典·十二宫安命论〕。';
    }
    if (S.kbPinnedFirst2Chars) {
      out += '《星学正脉》十二宫安命论（' + KB_PINNED_FIRST2_ID + '，徐伟刚今人著作，非古籍；第十三、十四章十二宫取用歌、定数赋、喜忌论、安命＋方位格）' +
        '全文强制常驻置顶（占断入手必过第一篇·正脉补篇，' + fmtChars(S.kbPinnedFirst2Chars) +
        '，不占检索名额与摘录预算，每次提示词必附）；先读大成本命宫，再以正脉本宫取用歌、喜忌论互参，引用标〔原典·正脉十二宫安命论〕。';
    }
    if (S.kbPinnedChars) {
      out += '郑氏星案断法技巧笔记 note-02-02 全文强制常驻（' + fmtChars(S.kbPinnedChars) +
        '，占断入手必看，不占检索名额与摘录预算，每次提示词必附）；引用标〔笔记·郑氏星案断法技巧〕。';
    }
    if (S.kbPinnedNote2Chars) {
      out += '李光浦《果老星宗新诠》学习笔记 note-02-05 全文强制常驻（' + fmtChars(S.kbPinnedNote2Chars) +
        '，占断入手必看·续编，与 note-02-02 并列，不占检索名额与摘录预算，每次提示词必附；今人著作，非古籍、非郑氏原断，转引《果老星宗》页码为武陵 1999 版）；引用标〔笔记·果老星宗新诠〕。';
    }
    if (S.kbPinnedKanpanChars) {
      var kpn = (S.kbPinnedKanpanDocs || []).length;
      out += '《看盘入手》起手必读 ' + kpn + ' 篇今人汇编（01/02/04/08/09/12/13/14/23/34）全文强制常驻（' +
        fmtChars(S.kbPinnedKanpanChars) + '，看盘必须、不占检索名额与摘录预算，每次提示词必附）；' +
        '先读此十篇作看盘次第与行限流年之必看内容，其余篇目仍见文末 34 篇索引与节录；引用标〔看盘入手·篇名〕（今人汇编，非古籍）。';
    }
    if (nItems) {
      var parts = (S.kbItems || []).map(function (it) {
        return it.id + '（' + (it.why || '相关') + '）';
      });
      out += '本次节录纳入 ' + nItems + ' 条细目详解（' + fmtChars(S.kbChars) +
        '，预算 ' + fmtChars(KB_CHAR_LIMIT) + '；按「离线触发规则 → 用户所问 → 盘面关键词（命主/十神/神煞/宿度/大限流年等）」评分排序）：' +
        parts.slice(0, 16).join('；') + (parts.length > 16 ? '；…等共 ' + parts.length + ' 条' : '') + '。';
    }
    if (nDocs) {
      out += ' 另从学习笔记与原典全文按同一组关键词检索命中 ' + nDocs + ' 篇补充摘录（' + fmtChars(S.kbDocChars) +
        '）：' + S.kbDocs.map(function (d) {
          return d.label + '《' + d.title + '》（' + (d.why || '相关') + '）';
        }).join('；') + '。';
    }
    if (S.kbStarChars) {
      out += ' 郑氏星案原案全录（郑氏 ' + (S.kbStarCount || 40) + ' 案 + 杜氏星案，' + fmtChars(S.kbStarChars) +
        '，预算 ' + fmtChars(KB_STAR_CHAR_LIMIT) + '）：原案全文随附，供按盘检索并标〔星案·郑氏 XX〕或〔星案·杜氏〕引用。';
    }
    if (nNote) {
      out += ' 今人注释本按同一组关键词命中 ' + nNote + ' 案注释（' + fmtChars(S.kbNoteChars) +
        '，预算 ' + fmtChars(KB_NOTE_CHAR_LIMIT) + '）：' + S.kbNoteDocs.map(function (d) {
          return '《' + d.title + '》（' + (d.why || '注释本') + '）';
        }).join('；') + '。';
    }
    if (nKp) {
      var kpTopics = S.kbKanpanTopics || [];
      var kpTopicOk = kpTopics.filter(function (t) { return t.covered; }).length;
      var kpTopicMiss = kpTopics.filter(function (t) { return !t.covered; }).map(function (t) { return t.tag; });
      var kpTopicTxt = kpTopics.length
        ? ('；主题覆盖 ' + kpTopicOk + '/' + kpTopics.length + (kpTopicMiss.length ? '（未覆盖：' + kpTopicMiss.join('、') + '）' : ''))
        : '';
      if (S.kbKanpanMode === 'full') {
        out += ' 《看盘入手》今人文章汇编 34 篇全篇索引 + 34 篇原文全文（全库模式；原文覆盖 ' + nKp + '/34 篇，索引+全文 ' +
          fmtChars(S.kbKanpanChars) + '，预算 ' + fmtChars(KB_KANPAN_FULL_CHAR_LIMIT) +
          '；篇目见下方全篇索引，引号引文须逐字取自所附原文全文并标〔看盘入手·篇名〕' + kpTopicTxt + '）。';
      } else {
        out += ' 《看盘入手》今人文章汇编 34 篇全篇索引 + 逐篇原文节选（核心库模式；原文覆盖 ' + nKp + '/34 篇，索引+节录 ' +
          fmtChars(S.kbKanpanChars) + '，预算 ' + fmtChars(KB_KANPAN_CHAR_LIMIT) +
          '；核心起手篇 01/02/04/05 优先，按所问/盘面主题覆盖原文段并跳过近似重复' + kpTopicTxt + '）：' +
          S.kbKanpanDocs.map(function (d) {
            return '《' + d.title + '》（' + (d.why || '起手次第') + '）';
          }).join('；') + '。';
      }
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
        (meta.xiaoXian && meta.xiaoXian.age != null ? '（小限岁 ' + meta.xiaoXian.age + '，生日换限）' : '') +
        '；月限：' + ((meta.yueXian && meta.yueXian.branch) || '—'));
    } else {
      lines.push('流年：未提供流年数据，不得编造流年。');
    }
    lines.push('用户所问：' + (S.question ? S.question : '（未限定，请作全面断课）'));
    if (inp.sex === 'female') {
      lines.push('女命提醒：本次命主为女命（坤造），须以身为重——加重身宫、身度、身主月与身度主的权重（今人汇编《看盘入手》〈七政四余技法篇——女命论注解〉有「女命重身」之说；九紫注谓「女命以身为紧，夜生更加要以之为命之要点」，并重身度主）；夜生女命更须加重；仍兼看命宫命度，不因重身而废命，并保持现代中性、尊重的表达，不照搬古代夫权、男尊女卑论断。');
    }
    lines.push('');
    lines.push('【尽三要求（固定；只取赤道恒星盘，不取黄道今宿盘）】');
    lines.push('尽三专取赤道恒星盘（今人课程讲义《木马七政四余课程》第13～14课，非古籍；正文引文标〔课程·第X课〕；离线占断「尽三」栏已按赤道恒星盘列出三步、三度、余奴、喜忌/用神与层次初判）。三步论宫：第一步命宫及对宫、三方（同组先近后远，如巳酉丑先巳后丑）；第二步命主星所在宫及对宫、三方（本宫自星先忽视）；第三步月亮所在宫及对宫、三方（本宫月亮先忽视）；首星定用神，后步围绕第一位星护喜、制忌（护喜者喜、制忌者喜、伤喜者忌、生忌者忌），喜忌只在尽三定、月令为五行力量基础。三度调整：命度、命主星所在度、身度，各取同五行四度相通之星（论宫当论宫、论度当论度，不可混合）。余奴相犯（火罗、水孛、木气、土计）为独立原则：论宫三方四正见即犯、论度同五行四度见即犯；无第三者在场为犯死（犯死不参与尽三生克、仍有气场影响层次），有第三者在场为犯不尽（仍参与生克）；先见杀则余奴抗杀为喜，先见余奴则余奴为忌；余奴犯限主挫折（限如路，不喜被克被犯）。断课须令尽三喜忌参与定层次、余奴相犯、神煞取舍、行限与流年：神煞以尽三喜忌为主；限宫主、限度主、小限主、流年星皆按尽三喜忌衡助忌。');
    lines.push('');
    lines.push('【双盘盘面摘要】');
    lines.push(a ? buildChartDigest(a) : '资料未载：盘面尚未生成。');
    lines.push('');
    lines.push('【占断入手必过第一篇·十二宫安命论常驻全文（《星学大成》卷十一/十二原典全文 + 卷五陈都宪本，强制常驻置顶、每次提示词必附；先按命宫地支读对应〈某宫安命论〉再起手断盘；引用标〔原典·十二宫安命论〕，与郑氏原断〔星案·郑氏 XX〕及今人注家严格分层）】');
    lines.push(S.kbPinnedFirstText || '资料未载：十二宫安命论常驻全文尚未加载。');
    lines.push('');
    lines.push('【占断入手必过第一篇·十二宫安命论正脉补篇（《星学正脉》第十三、十四章原典全文，徐伟刚今人著作，非古籍；强制常驻置顶、每次提示词必附；含十二宫取用歌、定数赋、喜忌论、安命＋方位格＋120 例实例索引；先读大成本命宫，再以正脉本宫取用歌、喜忌论互参；引用标〔原典·正脉十二宫安命论〕，与古本及郑氏原断严格分层）】');
    lines.push(S.kbPinnedFirst2Text || '资料未载：正脉十二宫安命论常驻全文尚未加载。');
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
    lines.push('【郑氏星案断法技巧常驻全文（note-02-02《郑氏星案断法技巧 · 学习笔记》，占断入手必看，强制常驻、每次提示词必附全文；引用标〔笔记·郑氏星案断法技巧〕，与郑氏原断〔星案·郑氏 XX〕及今人注家严格分层）】');
    lines.push(S.kbPinnedText || '资料未载：常驻笔记尚未加载。');
    lines.push('');
    lines.push('【果老星宗新诠常驻全文（note-02-05《果老星宗新诠》学习笔记，占断入手必看·续编，与 note-02-02 并列，强制常驻、每次提示词必附全文；李光浦今人著作，非古籍、非郑氏原断；书中转引《果老星宗》原文页码为武陵 1999 版，案号为李氏自编 36 案（缺 6/23/24/31），与郑氏 40 案编号独立；引用标〔笔记·果老星宗新诠〕，转引原典标〔原典·张果星宗〕并注转引）】');
    lines.push(S.kbPinnedNote2Text || '资料未载：第二常驻笔记尚未加载。');
    lines.push('');
    lines.push('【郑氏星案原案全录（《张果星宗》卷十郑氏 40 案原断 + 杜氏星案；引用标〔星案·郑氏 XX〕或〔星案·杜氏〕，不得与今人注释混同）】');
    lines.push(S.kbStarText || '资料未载：星案全录尚未加载。');
    lines.push('');
    lines.push('【看盘入手·起手必看补句（固定随每次提示词附送，核心库/全库模式均必看不漏；今补口诀，原篇未载，见《看盘入手》〈七政四余技法篇——天官经论命主旨〉补录）】');
    lines.push('贵人之命，以日月为一，天官为二，生星为三。');
    lines.push('三层检核：先看日月（日月明净、得地、得时、昼夜向明背曜、日月拱夹）→次看天官（天官化曜得地、得度、居强宫、与命身经络貫串填冲守钓、成格清纯）→再看生星（生扶命主/命度主之星，得时得地、同经同度或躔恩度、不被犯混）；每层均须看本宫、对宫、三方，兼及经络贯通（经络貫串、填冲守钓）与从阳（日从阳、夜从阴，向明不背；忌日从阴、夜从阳之背）等等，不可只看本宫或只看一星，仍合全盘强弱喜忌通看。引原句标〔看盘入手·七政四余技法篇——天官经论命主旨〕（补录）。');
    lines.push('');
    lines.push('【看盘入手·起手必读十篇常驻全文（看盘必须；kanpan-01 学看盘门径、02 霍敏卿首诀、04 观星要诀、08 行限看流年、09 流星用法、12 大限行度、13 小限法、14 命限流年总论、23 童限、34 天官五星集腋行限；今人文章汇编，非古籍；每次提示词必附全文；引用标〔看盘入手·篇名〕）】');
    lines.push(S.kbPinnedKanpanText || '资料未载：看盘入手起手必读十篇常驻全文尚未加载。');
    lines.push('');
    var kpMode = normalizeKanpanMode(S.kbKanpanMode);
    var kpModeNote = kpMode === 'full'
      ? '本次《看盘入手》为 12 万字全库模式：文末先列 34 篇全篇索引（仅作定位），其后随附 34 篇原文全文，引号引文须逐字取自所附原文全文并标〔看盘入手·篇名〕，不得把索引要旨当原文'
      : '本次《看盘入手》为 2 万字核心库模式：文末先列 34 篇全篇索引（仅作定位），其后随附逐篇原文节录，引号引文须取自原文节录并标〔看盘入手·篇名〕，不得把索引要旨当原文或虚构未节录内容';
    lines.push('【星案注释与看盘入手检索摘录（' + kanpanModeLabel(kpMode) + '；注释本：所喜/所忌与注释本所录郑氏原文标〔注本·星案 XX〕；九紫注标〔注·九紫·星案 XX〕；李光浦新诠/续注标〔注·李光浦·星案 XX〕；双鱼戏水标〔注·双鱼戏水·星案 XX〕。《看盘入手》为今人文章汇编，非古籍，标〔看盘入手·篇名〕；' + kpModeNote + '）】');
    lines.push((S.kbNoteText || '（本次无注释本摘录）') + '\n\n' + (S.kbKanpanText || '（本次无《看盘入手》摘录）'));
    lines.push('');
    lines.push('说明：知识库中标 ○/✗ 的细目只表示原始整理资料在该专题有缺口，不等于不能推算；请依据已载原理与完整盘面自行推演并标注〔推演·细目 XX-X〕或〔推演·星案 XX〕，不要动辄写「资料未载」。郑氏原断（〔星案·郑氏 XX〕/〔星案·杜氏〕）、今人注释本（〔注本·星案 XX〕/〔注·九紫·星案 XX〕/〔注·李光浦·星案 XX〕/〔注·双鱼戏水·星案 XX〕）、《看盘入手》今人汇编（〔看盘入手·篇名〕，非古籍）、今人研习文章《看小限法在七政四余中的深入应用》（〔今人文章·虚中之行〕，非古籍）与李光浦《果老星宗新诠》（今人著作，非古籍、非郑氏原断；转引《果老星宗》须注明转引）须分清史料层次；流年推演请运用小限法五层流星（生日换限、命度主、五行生克、五层与三层判据），不作确定性宿命或死亡断言。');
    lines.push('');
    lines.push('请严格按系统指示，依据以上盘面、离线占断与知识库资料（含占断入手必过第一篇十二宫安命论全文与正脉补篇全文、强制常驻的郑氏星案断法技巧全文、郑氏星案原案全录、看盘入手起手必看补句、看盘入手起手必读十篇常驻全文、星案注释与看盘入手摘录）写一篇断课，固定四节；原文明载按来源标〔细目 XX-X〕〔原典·十二宫安命论〕〔原典·正脉十二宫安命论〕〔星案·郑氏 XX〕〔星案·杜氏〕〔注本·星案 XX〕〔注·九紫·星案 XX〕〔注·李光浦·星案 XX〕〔注·双鱼戏水·星案 XX〕〔看盘入手·篇名〕（补充摘录标〔笔记·标题〕/〔原典·标题〕，常驻笔记标〔笔记·郑氏星案断法技巧〕〔笔记·果老星宗新诠〕），据盘面与原理推演标〔推演·细目 XX-X〕或〔推演·星案 XX〕；主动运用盘面事实与知识库原理推演，不要动辄写「资料未载」；今人研习文章标〔今人文章·虚中之行〕（非古籍）；优先采用【知识库检索依据】所列与本次盘面线索直接相关的判据，并先过占断入手必过第一篇十二宫安命论（按命宫地支取对应宫原文：先读《星学大成》本，再读《星学正脉》本正脉补篇，分别标〔原典·十二宫安命论〕〔原典·正脉十二宫安命论〕）、每次按固定补句「贵人之命，以日月为一，天官为二，生星为三。」核看日月、天官、生星三层次第（必看不漏；须看本宫、对宫、三方，兼及经络贯通、从阳等等）、按常驻的《看盘入手》起手必读十篇起手次第与行限流年法看盘（必看不漏）、通篇参用常驻的郑氏星案断法技巧与常驻的《果老星宗新诠》续编（度主为量度［果老一脉非四派通例；天官、琴堂重宫主］、看造化不看星格、岁差校盘［依流派：果老恒星盘不讲岁差、天官黄道今盘自带岁差］、罗计以盘面为准不互换、但逢克限之星便是兴灾之日、限强宫强、宫限俱伤才大凶、大象小象与飞星破禄客曜临朝），不必把所附细目全部写入正文；断课开头先列尽三（只取赤道恒星盘）三步、三度、喜忌/用神，再定格局并把尽三喜忌用于定层次、余奴相犯、神煞、行限流年；仿《郑氏星案》断案结构并参《看盘入手》起手次第，根据盘面信息充分展开，不设硬性字数上限。');
    return lines.join('\n');
  }

  // ---------- markdown rendering ----------
  function inlineMd(s) {
    s = esc(s);
    s = s.replace(/`([^`]+)`/g, '<code>$1</code>');
    s = s.replace(/\*\*([^*]+)\*\*/g, '<strong>$1</strong>');
    s = s.replace(/〔((?:推演·)?细目\s*[0-9]{2}-[0-9]+)〕/g, '<span class="ai-cite">〔$1〕</span>');
    s = s.replace(/〔((?:笔记|原典)·[^〔〕]{1,40})〕/g, '<span class="ai-cite">〔$1〕</span>');
    s = s.replace(/〔((?:课程|课程笔记|推演·课程)·[^〔〕]{1,40})〕/g, '<span class="ai-cite">〔$1〕</span>');
    s = s.replace(/〔((?:推演·)?(?:星案·(?:郑氏\s*[0-9]{1,2}(?:案)?|杜氏)|星案\s*[0-9]{1,2}(?:案)?))〕/g, '<span class="ai-cite">〔$1〕</span>');
    s = s.replace(/〔((?:注本|注)·(?:[^〔〕·]{1,8}·)?星案\s*[0-9]{1,2}(?:案)?)〕/g, '<span class="ai-cite">〔$1〕</span>');
    s = s.replace(/〔(看盘入手·[^〔〕]{1,60})〕/g, '<span class="ai-cite">〔$1〕</span>');
    s = s.replace(/〔(今人文章·[^〔〕]{1,40})〕/g, '<span class="ai-cite">〔$1〕</span>');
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
    S.chat = [];
    S.dQuestion = '';
    S.dAnswer = '';
    S.dReasoning = '';
    S.mode = '';
    S.basePrompt = '';
    S.archiveId = '';
    S.review = null;
    S.reviewBaseId = '';
    S.reviewBasePrompt = '';
    S.dReviewId = '';
    var ans = $('aiAnswer'), think = $('aiThink'), thinkTxt = $('aiThinkText'), meta = $('aiResultMeta');
    if (ans) { ans.innerHTML = ''; ans.className = 'ai-answer'; }
    if (think) think.hidden = true;
    if (thinkTxt) thinkTxt.textContent = '';
    if (meta) meta.textContent = '';
    var banner = $('aiReviewBanner');
    if (banner) { banner.hidden = true; banner.textContent = ''; }
    updateResultButtons();
    renderDiscussView();
    renderArchives();
  }
  function sanitizeChatForStore(chat) {
    var out = [];
    (chat || []).forEach(function (m) {
      if (!m || (m.role !== 'user' && m.role !== 'assistant')) return;
      var item = { role: m.role, content: String(m.content == null ? '' : m.content), ts: m.ts || 0 };
      var lim = m.role === 'assistant' ? STORE_CHAT_MSG_LIMIT : STORE_CHAT_USER_LIMIT;
      if (item.content.length > lim) item.content = item.content.slice(0, lim) + '…（存盘时截断）';
      if (m.role === 'assistant') {
        if (m.reasoning) {
          var rs = String(m.reasoning);
          item.reasoning = rs.length > STORE_REASON_LIMIT ? rs.slice(0, STORE_REASON_LIMIT) + '…（存盘时截断）' : rs;
        }
        if (m.meta) item.meta = String(m.meta);
        if (m.cancelled) item.cancelled = true;
        if (m.truncated) item.truncated = true;
        if (m.error) item.error = String(m.error);
      }
      out.push(item);
    });
    var total = 0;
    out.forEach(function (m) { total += m.content.length + (m.reasoning ? m.reasoning.length : 0); });
    while (total > STORE_CHAT_TOTAL_LIMIT && out.length > 2) {
      var rm = out.shift();
      total -= rm.content.length + (rm.reasoning ? rm.reasoning.length : 0);
    }
    return out;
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
    S.renderTimer = setTimeout(function () {
      S.renderTimer = null;
      if (S.mode === 'discuss') renderDiscussStreaming();
      else renderStreaming();
    }, 60);
  }
  function renderReviewBanner(d) {
    var b = $('aiReviewBanner');
    if (!b) return;
    if (d.reviewing) {
      b.hidden = false;
      var rounds = chatRoundsOf(d.chat);
      b.textContent = '复盘模式：展示 ' + fmtTime(d.ts) + ' 存盘的案例断课与 ' + rounds +
        ' 轮研讨记录；可在下方直接继续与 AI 对话，新增对话会保存回本案例；点击「返回当前断课」退出复盘。';
    } else {
      b.hidden = true;
      b.textContent = '';
    }
  }
  function renderFinal() {
    if (S.renderTimer) { clearTimeout(S.renderTimer); S.renderTimer = null; }
    var d = currentData();
    ensureResultCardVisible(d.reviewing || !!(d.answer || d.reasoning || (!d.reviewing && (S.lastError || S.running))));
    var think = $('aiThink'), thinkTxt = $('aiThinkText');
    if (think && thinkTxt) {
      if (d.reasoning) {
        think.hidden = false;
        thinkTxt.textContent = d.reasoning;
      } else {
        think.hidden = true;
      }
    }
    var ans = $('aiAnswer');
    if (ans) {
      ans.className = 'ai-answer rendered';
      if (d.answer) {
        ans.innerHTML = mdToHtml(d.answer);
        if (!d.reviewing && S.lastError) {
          var box = document.createElement('div');
          box.className = 'ai-err-box';
          box.textContent = '生成中断：' + S.lastError;
          ans.appendChild(box);
        }
      } else if (!d.reviewing && S.lastError) {
        ans.innerHTML = '<div class="ai-err-box">' + esc(S.lastError) + '</div>';
      } else {
        ans.innerHTML = '<div class="empty-note">（未返回正文）</div>';
      }
    }
    var meta = $('aiResultMeta');
    if (meta) {
      if (d.reviewing) meta.textContent = '复盘 · 存盘于 ' + fmtTime(d.ts) + (d.meta ? ' · ' + d.meta : '');
      else meta.textContent = S.resultMeta || '';
    }
    renderReviewBanner(d);
    updateResultButtons();
    renderDiscussView();
  }
  function saveLast() {
    if (!S.sig || !S.answer) return;
    var payload = {
      sig: S.sig, model: S.model, question: S.question,
      answer: S.answer, reasoning: S.reasoning,
      meta: S.resultMeta, ts: S.lastTs || Date.now(),
      chat: sanitizeChatForStore(S.chat),
      archiveId: S.archiveId || '',
      basePrompt: S.basePrompt || ''
    };
    try { localStorage.setItem(LAST_KEY, JSON.stringify(payload)); return; } catch (e) { }
    try {
      payload.basePrompt = '';
      localStorage.setItem(LAST_KEY, JSON.stringify(payload));
    } catch (e2) { }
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
    S.chat = Array.isArray(r.chat) ? sanitizeChatForStore(r.chat) : [];
    S.basePrompt = typeof r.basePrompt === 'string' ? r.basePrompt : '';
    S.archiveId = typeof r.archiveId === 'string' ? r.archiveId : '';
    S.review = null;
    S.mode = '';
    ensureResultCardVisible(true);
    renderFinal();
    renderArchives();
    setStatus('ok', '已恢复上次断课（' + fmtTime(r.ts) + '）；点击「重新生成」可再问，或继续研讨/存盘复盘。');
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
    renderArchives();
    setStatus('', '已清空断课结果（存盘案例仍保留在复盘区）。');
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
    if (S.mode === 'discuss') { finishDiscuss(reason); return; }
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
    S.mode = '';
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
    S.mode = 'duanke';
    S.basePrompt = '';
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
      S.basePrompt = user;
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
    if (S.mode === 'discuss') {
      if (kind === 'reasoning') S.dReasoning += text;
      else S.dAnswer += text;
    } else {
      if (kind === 'reasoning') S.reasoning += text;
      else S.answer += text;
    }
    scheduleStreamRender();
  }
  function onDone(requestId, reason) {
    if (!S.running || requestId !== S.reqId) return;
    finishRequest(reason || 'stop');
  }
  function onError(requestId, message) {
    if (!S.running || requestId !== S.reqId) return;
    if (S.mode === 'discuss') { discussError(message); return; }
    S.running = false;
    clearRequestTimers();
    S.controller = null;
    S.transport = '';
    S.reqId = '';
    S.lastError = friendlyError(message);
    S.finishReason = 'error';
    S.lastDuration = Math.max(0, Date.now() - S.startedAt);
    S.resultMeta = (S.model || '') + ' · 生成失败';
    S.mode = '';
    setRunningUi(false);
    renderFinal();
    setStatus('err', S.lastError);
  }

  // ---------- discussion ----------
  function makeArchiveSnapshot(data, charts, kanpanMode) {
    if (!data && !charts) return null;
    var trop = (charts && charts.tropical) || null;
    var sid = (charts && charts.sidereal) || null;
    if (trop && sid && trop === sid) sid = null;
    var snap = { kanpanMode: normalizeKanpanMode(kanpanMode) };
    if (trop) snap.tropical = trop;
    if (sid) snap.sidereal = sid;
    if (data) {
      if (trop && data === trop) snap.dataMode = 'tropical';
      else if (sid && data === sid) snap.dataMode = 'sidereal';
      else snap.data = data;
    }
    if (!snap.data && !snap.tropical && !snap.sidereal) return null;
    return snap;
  }
  function contextFromSnapshot(snap) {
    if (!snap || typeof snap !== 'object') return null;
    var trop = snap.tropical || null;
    var sid = snap.sidereal || null;
    var charts = null;
    if (trop || sid) {
      charts = {};
      if (trop) charts.tropical = trop;
      if (sid) charts.sidereal = sid;
    }
    var data = snap.data || null;
    if (!data) {
      if (snap.dataMode === 'sidereal' && sid) data = sid;
      else if (snap.dataMode === 'tropical' && trop) data = trop;
      else data = trop || sid || null;
    }
    if (!data && charts) data = charts.tropical || charts.sidereal;
    if (!data && !charts) return null;
    return { data: data, charts: charts, kanpanMode: normalizeKanpanMode(snap.kanpanMode) };
  }
  function reviewChartContext(rec) {
    if (rec && rec.snapshot && typeof rec.snapshot === 'object') {
      var ctx = contextFromSnapshot(rec.snapshot);
      if (ctx) return ctx;
    }
    if (rec && rec.sig && S.sig && rec.sig === S.sig && (S.data || S.charts)) {
      return {
        data: S.data,
        charts: S.charts,
        kanpanMode: normalizeKanpanMode(S.kbKanpanMode || (S.config && S.config.kanpanMode)),
        fromLive: true
      };
    }
    return null;
  }
  function buildLegacyReviewBase(rec) {
    var lines = [
      '【存盘案例复盘（旧存档）】',
      '本案例来自旧版存盘，未随档保存生成断课时的完整盘面原始数据、离线占断与知识库节录。以下仅提供存盘时记录的盘面概要与所问；已给断课正文随后以 assistant 消息提供。本节说明优先于系统说明中关于「所附盘面与知识库资料」的假定。',
      '盘面标题：' + (rec.title || '未命名案例'),
      '盘面概要：' + (rec.chartBrief || '（未保存）'),
      '用户所问：' + (rec.question || '（未限定）'),
      '',
      '研讨边界（必须遵守）：',
      '1. 可依据已给断课正文中的盘面事实、结论与推理继续解释、梳理与延伸，并沿用其口径。',
      '2. 本条消息未附详细盘面原始数据、离线占断与知识库节录，不存在可引用的所附原文；若追问需要这些资料，须明确说明「该旧存盘未保存相应原始资料」，不得编造盘面数据、星度、引文、古籍、案号、篇名或出处。',
      '3. 不得新增引号引文与出处标注；可作一般传统星命原理层面的审慎说明，并标明为推演或常识性说明，不得冒充原断或古籍原文。',
      '4. 流年缺项不得编造；不作确定性宿命断言，不推算具体死期，不作医疗诊断、法律意见或投资建议。',
      '5. 保持审慎措辞与史料分层（郑氏原断、今人注释本、《看盘入手》今人文章汇编与今人研习文章均不得混同）。'
    ];
    return lines.join('\n');
  }
  function buildReviewPromptFromContext(rec, ctx) {
    var keys = ['data', 'charts', 'analysis', 'question', 'kbKanpanMode',
      'kbItems', 'kbText', 'kbChars', 'kbDocs', 'kbDocText', 'kbDocChars',
      'kbPinnedDocs', 'kbPinnedFirstText', 'kbPinnedFirstChars', 'kbPinnedFirst2Text', 'kbPinnedFirst2Chars', 'kbPinnedText', 'kbPinnedChars', 'kbPinnedNote2Text', 'kbPinnedNote2Chars',
      'kbPinnedKanpanText', 'kbPinnedKanpanChars', 'kbPinnedKanpanDocs',
      'kbStarText', 'kbStarChars', 'kbStarCount', 'kbNoteDocs', 'kbNoteText', 'kbNoteChars',
      'kbKanpanDocs', 'kbKanpanText', 'kbKanpanChars', 'kbKanpanTopics', 'kbExtraDocs', 'kbExtraChars'];
    var saved = {};
    keys.forEach(function (k) { saved[k] = S[k]; });
    if (!S.config) S.config = loadConfig();
    var oldCfgMode = S.config.kanpanMode;
    var mode = normalizeKanpanMode(ctx.kanpanMode);
    try {
      S.data = ctx.data || null;
      S.charts = ctx.charts || null;
      S.question = rec.question || '';
      S.config.kanpanMode = mode;
      S.kbKanpanMode = mode;
      var a = window.MoiraInterpret ? window.MoiraInterpret.analyze(S.data, S.charts) : null;
      if (!a || !a.aspects) return buildLegacyReviewBase(rec);
      S.analysis = a;
      buildKbSelection(a);
      var prompt = buildUserPrompt();
      if (ctx.fromLive && !rec.snapshot) {
        var snap = makeArchiveSnapshot(ctx.data, ctx.charts, S.kbKanpanMode);
        if (snap) rec.snapshot = snap;
      }
      return prompt;
    } catch (e) {
      return buildLegacyReviewBase(rec);
    } finally {
      keys.forEach(function (k) { S[k] = saved[k]; });
      if (S.config) S.config.kanpanMode = oldCfgMode;
      renderKbCard();
    }
  }
  function ensureReviewBase(reqId, rec) {
    if (S.reviewBaseId === rec.id && S.reviewBasePrompt) return Promise.resolve(S.reviewBasePrompt);
    var ctx = reviewChartContext(rec);
    if (!ctx) {
      var legacy = buildLegacyReviewBase(rec);
      S.reviewBaseId = rec.id;
      S.reviewBasePrompt = legacy;
      return Promise.resolve(legacy);
    }
    return ensureKB().then(function () {
      if (!S.running || S.reqId !== reqId) throw new Error('已取消');
      S.kbReady = true;
      var prompt = buildReviewPromptFromContext(rec, ctx);
      S.reviewBaseId = rec.id;
      S.reviewBasePrompt = prompt;
      return prompt;
    });
  }
  function ensureDiscussBase(reqId, reviewRec) {
    if (reviewRec) return ensureReviewBase(reqId, reviewRec);
    if (S.basePrompt) return Promise.resolve(S.basePrompt);
    return ensureKB().then(function () {
      if (!S.running || S.reqId !== reqId) throw new Error('已取消');
      S.kbReady = true;
      var a = S.analysis || (window.MoiraInterpret ? window.MoiraInterpret.analyze(S.data, S.charts) : null);
      if (!a) throw new Error('盘面分析失败');
      S.analysis = a;
      buildKbSelection(a);
      S.basePrompt = buildUserPrompt();
      return S.basePrompt;
    });
  }
  function buildDiscussMessages(q, basePrompt, answer, chat) {
    var msgs = [
      { role: 'system', content: DISCUSS_SYSTEM_PROMPT },
      { role: 'user', content: basePrompt || S.basePrompt || '' },
      { role: 'assistant', content: answer || '' }
    ];
    (chat || []).forEach(function (m) {
      if (!m) return;
      if (m.role === 'user' || m.role === 'assistant') {
        msgs.push({ role: m.role, content: String(m.content || '') });
      }
    });
    msgs.push({ role: 'user', content: q });
    return msgs;
  }
  function restoreDiscussDraft(q) {
    var input = $('aiDiscussInput');
    if (input && q && !input.value.trim()) input.value = q;
  }
  function startDiscuss() {
    ensureBound();
    if (S.running) { setStatus('busy', 'AI 正在响应，请稍候或先点击「停止」。'); return; }
    var reviewRec = S.review || null;
    var answer = reviewRec ? (reviewRec.answer || '') : (S.answer || '');
    var chat = reviewRec ? (Array.isArray(reviewRec.chat) ? reviewRec.chat.slice() : []) : (S.chat || []).slice();
    if (!answer.trim()) {
      setStatus('err', reviewRec ? '该存盘案例缺少断课正文，无法继续研讨。' : '请先生成 AI 断课，再进行研讨。');
      return;
    }
    if (chatRoundsOf(chat) >= MAX_DISCUSS_ROUNDS) {
      setStatus('err', '研讨已达 ' + MAX_DISCUSS_ROUNDS + ' 轮上限；可存盘复盘或重新生成断课。');
      return;
    }
    var input = $('aiDiscussInput');
    var q = input ? String(input.value || '').trim() : '';
    if (!q) { setStatus('err', '请输入要研讨的问题。'); if (input) input.focus(); return; }
    if (q.length > 1000) q = q.slice(0, 1000);
    var cfg = syncConfigFromUi();
    var key = (cfg.apiKey || '').trim();
    if (!key) { setStatus('err', '请先填写 DeepSeek API Key。'); var ki = $('aiKey'); if (ki) ki.focus(); return; }
    var endpoint;
    try { endpoint = normalizeEndpoint(cfg.endpoint); }
    catch (e) { setStatus('err', e.message); var ep = $('aiEndpoint'); if (ep) ep.focus(); return; }
    S.model = normalizeModel(cfg.model);
    S.endpoint = endpoint;
    S.mode = 'discuss';
    S.dReviewId = reviewRec ? reviewRec.id : '';
    S.dQuestion = q;
    S.dAnswer = '';
    S.dReasoning = '';
    S.finishReason = '';
    S.startedAt = Date.now();
    S.running = true;
    S.reqId = makeId();
    var reqId = S.reqId;
    if (input) input.value = '';
    setRunningUi(true);
    renderDiscussView();
    renderDiscussStreaming();
    setStatus('busy', reviewRec ? '正在准备复盘存档的研讨上下文…' : '正在准备研讨上下文…');
    ensureDiscussBase(reqId, reviewRec).then(function (basePrompt) {
      if (!S.running || S.reqId !== reqId) return;
      var bodyObj = {
        model: AI_MODEL,
        messages: buildDiscussMessages(q, basePrompt, answer, chat),
        stream: true,
        max_tokens: AI_MAX_TOKENS,
        thinking: { type: 'enabled' },
        reasoning_effort: AI_EFFORT,
        temperature: AI_TEMPERATURE
      };
      var body = JSON.stringify(bodyObj);
      setStatus('busy', 'DeepSeek 正在研讨（' + S.model + ' · 思考 ' + AI_EFFORT + '）…');
      S.timer = setTimeout(function () {
        if (S.running && S.reqId === reqId) {
          cancelTransport();
          onError(reqId, '请求超时（超过 ' + Math.round(REQUEST_TIMEOUT_MS / 1000) + ' 秒）');
        }
      }, REQUEST_TIMEOUT_MS);
      sendRequest(reqId, endpoint, key, body);
    }).catch(function (e) {
      if (S.running && S.reqId === reqId) discussError(e && e.message ? e.message : String(e));
    });
  }
  function chatBubbleHtml(m, isPending) {
    if (!m) return '';
    if (m.role === 'user') {
      return '<div class="ai-chat-item user">' +
        '<div class="ai-chat-role">问</div>' +
        '<div class="ai-chat-content">' + esc(m.content || '').replace(/\n/g, '<br>') + '</div>' +
        (m.ts ? '<div class="ai-chat-meta">' + esc(fmtTime(m.ts)) + '</div>' : '') +
        '</div>';
    }
    var think = '';
    if (m.reasoning || isPending) {
      think = '<details class="ai-chat-think"' + (isPending ? ' id="aiDiscussPendingThink"' : '') +
        ((!m.reasoning && isPending) ? ' hidden' : '') + '>' +
        '<summary>深度思考</summary><pre' + (isPending ? ' id="aiDiscussPendingThinkText"' : '') + '>' +
        esc(m.reasoning || '') + '</pre></details>';
    }
    var bodyInner = isPending
      ? ((m.content ? esc(m.content) : '<span class="ai-stream-hint">正在思考并回应…</span>') +
          '<span class="ai-cur" aria-hidden="true"></span>')
      : mdToHtml(m.content || '');
    var body = '<div class="ai-answer ' + (isPending ? 'streaming' : 'rendered') + ' ai-chat-body"' +
      (isPending ? ' id="aiDiscussPendingText"' : '') + '>' + bodyInner + '</div>';
    var flags = '';
    if (m.cancelled) flags += '<span class="ai-chat-flag">已停止，内容可能未完</span>';
    if (m.truncated) flags += '<span class="ai-chat-flag">达到 max_tokens 上限</span>';
    var errBox = m.error ? '<div class="ai-err-box">研讨中断：' + esc(m.error) + '</div>' : '';
    var metaText = m.meta || (m.ts ? fmtTime(m.ts) : '');
    var meta = '<div class="ai-chat-meta"' + (isPending ? ' id="aiDiscussPendingMeta"' : '') + '>' + esc(metaText) + '</div>';
    return '<div class="ai-chat-item assistant"' + (isPending ? ' id="aiDiscussPending"' : '') + '>' +
      '<div class="ai-chat-role">答</div>' + think + body + errBox + flags + meta + '</div>';
  }
  function buildDiscussListHtml(chat, pending) {
    if (!chat.length && !pending) {
      return '<div class="empty-note">尚无研讨。可在下方输入追问（最多 ' + MAX_DISCUSS_ROUNDS + ' 轮），AI 会沿用当前断课、盘面与知识库。</div>';
    }
    var html = '';
    chat.forEach(function (m) { html += chatBubbleHtml(m, false); });
    if (pending) {
      html += chatBubbleHtml({ role: 'user', content: S.dQuestion || '', ts: S.startedAt }, false);
      html += chatBubbleHtml({ role: 'assistant', content: S.dAnswer || '', reasoning: S.dReasoning || '', ts: 0, meta: '' }, true);
    }
    return html;
  }
  function renderDiscussView() {
    var card = $('aiDiscussCard');
    if (!card) return;
    var d = currentData();
    var reviewing = !!S.review;
    var list = $('aiDiscussList');
    var badge = $('aiDiscussBadge');
    var note = $('aiDiscussNote');
    var compose = $('aiDiscussCompose');
    var input = $('aiDiscussInput');
    var send = $('aiDiscussSend');
    var stopBtn = $('aiDiscussStop');
    var hint = $('aiDiscussHint');
    var chat = reviewing ? d.chat : (S.chat || []);
    var rounds = chatRoundsOf(chat);
    var hasAnswer = !!(d.answer || '').trim();
    var pending = S.running && S.mode === 'discuss';
    var show = hasAnswer || chat.length > 0 || pending;
    card.hidden = !show;
    if (!show) return;
    if (badge) {
      badge.textContent = reviewing
        ? ('复盘 · ' + rounds + '/' + MAX_DISCUSS_ROUNDS + ' 轮')
        : ('研讨 ' + rounds + '/' + MAX_DISCUSS_ROUNDS + ' 轮');
      badge.className = 'ai-badge' + (rounds >= MAX_DISCUSS_ROUNDS ? ' warn' : '');
    }
    if (note) {
      if (reviewing) {
        note.textContent = '复盘模式：以下为存档中的断课研讨记录（共 ' + rounds +
          ' 轮）；可直接继续追问，AI 会沿用该存档的盘面、知识库与已给断课，新增对话会自动保存回本案例。';
        renderReviewBanner(d);
      } else if (hasAnswer) {
        note.textContent = '可就本次断课继续追问，AI 会沿用当前盘面、知识库与已给断课；最多 ' +
          MAX_DISCUSS_ROUNDS + ' 轮，当前已用 ' + rounds + ' 轮。';
      } else {
        note.textContent = '';
      }
    }
    if (list) list.innerHTML = buildDiscussListHtml(chat, pending);
    if (compose) compose.hidden = !hasAnswer;
    if (input) input.disabled = S.running || rounds >= MAX_DISCUSS_ROUNDS || !hasAnswer;
    if (send) send.disabled = S.running || rounds >= MAX_DISCUSS_ROUNDS || !hasAnswer;
    if (stopBtn) {
      stopBtn.hidden = !pending;
      stopBtn.disabled = !pending;
    }
    if (hint) {
      if (rounds >= MAX_DISCUSS_ROUNDS) hint.textContent = reviewing
        ? ('已达 ' + MAX_DISCUSS_ROUNDS + ' 轮上限')
        : ('已达 ' + MAX_DISCUSS_ROUNDS + ' 轮上限；可存盘复盘或重新生成断课');
      else if (pending) hint.textContent = 'AI 正在研讨，可点击「停止」中断';
      else if (S.running) hint.textContent = 'AI 正在生成断课，请稍候';
      else hint.textContent = '剩余 ' + (MAX_DISCUSS_ROUNDS - rounds) + ' 轮 · Ctrl+Enter 发送';
    }
  }
  function renderDiscussStreaming() {
    if (!S.running || S.mode !== 'discuss') return;
    var pend = $('aiDiscussPending');
    if (!pend) { renderDiscussView(); pend = $('aiDiscussPending'); }
    if (!pend) return;
    var think = $('aiDiscussPendingThink'), thinkTxt = $('aiDiscussPendingThinkText');
    if (think && thinkTxt) {
      if (S.dReasoning) {
        think.hidden = false;
        thinkTxt.textContent = S.dReasoning;
      } else {
        think.hidden = true;
      }
    }
    var txt = $('aiDiscussPendingText');
    if (txt) {
      txt.className = 'ai-answer streaming ai-chat-body';
      if (S.dAnswer) {
        txt.textContent = S.dAnswer;
      } else {
        txt.innerHTML = '<span class="ai-stream-hint">正在思考并回应…</span>';
      }
      var cur = document.createElement('span');
      cur.className = 'ai-cur';
      cur.setAttribute('aria-hidden', 'true');
      txt.appendChild(cur);
    }
    var elapsed = Math.max(1, Math.round((Date.now() - S.startedAt) / 1000));
    var pm = $('aiDiscussPendingMeta');
    if (pm) {
      pm.textContent = (S.model || '') + ' · 思考 ' + AI_EFFORT + ' · 已生成 ' + S.dAnswer.length + ' 字（' + elapsed + ' 秒）';
    }
    setStatus('busy', 'DeepSeek 正在研讨…已生成 ' + S.dAnswer.length + ' 字（' + elapsed + ' 秒）' +
      (S.dReasoning ? '，思考 ' + S.dReasoning.length + ' 字' : ''));
  }
  function archiveById(id) {
    if (!id) return null;
    if (!S.archives) S.archives = loadArchives();
    for (var i = 0; i < S.archives.length; i++) {
      if (S.archives[i] && S.archives[i].id === id) return S.archives[i];
    }
    if (S.review && S.review.id === id) return S.review;
    return null;
  }
  function persistReviewArchive(rec) {
    if (!S.archives) S.archives = loadArchives();
    var found = false;
    for (var i = 0; i < S.archives.length; i++) {
      if (S.archives[i] && S.archives[i].id === rec.id) { S.archives[i] = rec; found = true; break; }
    }
    if (!found) S.archives = [rec].concat(S.archives).slice(0, ARCHIVE_MAX);
    var ok = writeArchives(S.archives);
    var pruned = 0;
    while (!ok && S.archives.length > 1) {
      var idx = -1;
      for (var j = S.archives.length - 1; j >= 0; j--) {
        if (S.archives[j] && S.archives[j].id !== rec.id) { idx = j; break; }
      }
      if (idx < 0) break;
      S.archives.splice(idx, 1);
      pruned++;
      ok = writeArchives(S.archives);
    }
    return { ok: ok, pruned: pruned };
  }
  function commitDiscussMessages(q, am) {
    var userMsg = { role: 'user', content: q, ts: S.startedAt || Date.now() };
    if (S.dReviewId) {
      var rec = archiveById(S.dReviewId);
      if (rec) {
        var chat = Array.isArray(rec.chat) ? rec.chat.slice() : [];
        chat.push(userMsg, am);
        var stored = sanitizeChatForStore(chat);
        rec.chat = stored;
        rec.rounds = chatRoundsOf(stored);
        rec.updatedTs = Date.now();
        var res = persistReviewArchive(rec);
        if (S.archiveId === rec.id && S.answer && S.answer === rec.answer) {
          S.chat.push(userMsg, am);
          saveLast();
        }
        renderArchives();
        return { review: true, saved: res.ok, pruned: res.pruned };
      }
      return { review: true, saved: false, missing: true };
    }
    S.chat.push(userMsg, am);
    saveLast();
    return { review: false, saved: true };
  }
  function finishDiscuss(reason) {
    if (!S.running) return;
    S.running = false;
    clearRequestTimers();
    S.controller = null;
    S.transport = '';
    S.reqId = '';
    S.finishReason = reason || 'stop';
    var dur = Math.max(0, Date.now() - S.startedAt);
    var secs = Math.max(1, Math.round(dur / 1000));
    var q = S.dQuestion || '';
    var ans = S.dAnswer || '';
    var reas = S.dReasoning || '';
    S.dQuestion = ''; S.dAnswer = ''; S.dReasoning = ''; S.mode = '';
    var committed = false;
    var commitInfo = null;
    if (ans.trim()) {
      var meta = (S.model || '') + ' · 思考 ' + AI_EFFORT + ' · ' + secs + ' 秒 · ' + ans.length + ' 字' +
        (S.finishReason === 'cancelled' ? ' · 已停止' : '') +
        (S.finishReason === 'length' ? ' · 达到 max_tokens 上限' : '');
      var am = { role: 'assistant', content: ans, ts: Date.now(), meta: meta };
      if (reas) am.reasoning = reas;
      if (S.finishReason === 'cancelled') am.cancelled = true;
      if (S.finishReason === 'length') am.truncated = true;
      commitInfo = commitDiscussMessages(q, am);
      committed = true;
    } else if (q) {
      restoreDiscussDraft(q);
    }
    S.dReviewId = '';
    setRunningUi(false);
    renderDiscussView();
    updateResultButtons();
    var savedNote = '';
    if (commitInfo && commitInfo.review) {
      if (commitInfo.saved) {
        savedNote = ' · 已保存回存盘案例';
        if (commitInfo.pruned) savedNote += '（存储空间不足，已移除最早 ' + commitInfo.pruned + ' 条旧存盘）';
      } else {
        setStatus('err', '研讨已生成，但保存回存盘失败：本机存储空间不足，请删除旧存盘后重试。');
        return;
      }
    }
    if (S.finishReason === 'cancelled') {
      setStatus('', committed ? ('已停止研讨，保留已生成 ' + ans.length + ' 字' + savedNote + '。') : '已停止研讨。');
    } else if (!committed) {
      setStatus('err', '模型未返回研讨正文，请重试。');
    } else if (S.finishReason === 'length') {
      setStatus('ok', '研讨回复达到 max_tokens 上限（可能未完）· 第 ' + currentDiscussRounds() + '/' + MAX_DISCUSS_ROUNDS + ' 轮' + savedNote);
    } else {
      setStatus('ok', '研讨完成（第 ' + currentDiscussRounds() + '/' + MAX_DISCUSS_ROUNDS + ' 轮）· ' +
        (S.model || '') + ' · ' + secs + ' 秒 · ' + ans.length + ' 字' + savedNote);
    }
  }
  function discussError(message) {
    if (!S.running) return;
    S.running = false;
    clearRequestTimers();
    S.controller = null;
    S.transport = '';
    S.reqId = '';
    S.finishReason = 'error';
    var q = S.dQuestion || '';
    var ans = S.dAnswer || '';
    var reas = S.dReasoning || '';
    var msg = friendlyError(message);
    S.dQuestion = ''; S.dAnswer = ''; S.dReasoning = ''; S.mode = '';
    var committed = false;
    var commitInfo = null;
    if (ans.trim()) {
      var am = { role: 'assistant', content: ans, ts: Date.now(), meta: (S.model || '') + ' · 研讨中断', error: msg };
      if (reas) am.reasoning = reas;
      commitInfo = commitDiscussMessages(q, am);
      committed = true;
    } else if (q) {
      restoreDiscussDraft(q);
    }
    S.dReviewId = '';
    setRunningUi(false);
    renderDiscussView();
    updateResultButtons();
    if (committed && commitInfo && commitInfo.review && !commitInfo.saved) {
      setStatus('err', msg + '；且保存回存盘失败：本机存储空间不足。');
      return;
    }
    var suffix = committed && commitInfo && commitInfo.review ? '（已保存回存盘案例）' : '';
    setStatus('err', msg + suffix);
  }

  // ---------- archives ----------
  function loadArchives() {
    var list = null;
    try { list = parseJsonSafe(localStorage.getItem(ARCHIVE_KEY)); } catch (e) { list = null; }
    if (!Array.isArray(list)) return [];
    return list.filter(function (r) {
      return r && typeof r === 'object' && typeof r.id === 'string' && typeof r.answer === 'string';
    }).slice(0, ARCHIVE_MAX);
  }
  function writeArchives(list) {
    try { localStorage.setItem(ARCHIVE_KEY, JSON.stringify(list)); return true; } catch (e) { return false; }
  }
  function buildChartBrief() {
    var inp = (S.data && S.data.input) || {};
    var meta = (S.data && S.data.meta) || {};
    var name = (inp.name || '').trim() || '未填姓名';
    var dt = [(inp.date || ''), (inp.time || '')].filter(Boolean).join(' ') || '时间未填';
    var sex = inp.sex === 'female' ? '女' : (inp.sex === 'male' ? '男' : '');
    var title = name + (sex ? '（' + sex + '）' : '') + ' · ' + dt;
    var brief = [];
    var ps = fmtPillars(meta.pillars || []);
    if (ps) brief.push('四柱 ' + ps);
    if (meta.zodiac) brief.push(meta.zodiac);
    if (meta.nowDate) brief.push('流年 ' + meta.nowDate);
    if (inp.city) brief.push(inp.city);
    return { title: title, brief: brief.join(' · ') };
  }
  function saveArchive() {
    if (S.review) { setStatus('', '复盘模式中新增研讨会自动保存回该案例；如需另存当前断课，请先「返回当前断课」。'); return; }
    if (!S.answer || !S.answer.trim()) { setStatus('err', '暂无断课内容可存盘。'); return; }
    if (!S.archives) S.archives = loadArchives();
    var now = Date.now();
    var brief = buildChartBrief();
    var idx = -1;
    if (S.archiveId) {
      for (var i = 0; i < S.archives.length; i++) {
        if (S.archives[i] && S.archives[i].id === S.archiveId) { idx = i; break; }
      }
    }
    var old = idx >= 0 ? S.archives[idx] : null;
    var id = old ? old.id : makeId();
    var reason = S.reasoning || '';
    var snap = makeArchiveSnapshot(S.data, S.charts, normalizeKanpanMode(S.kbKanpanMode || (S.config && S.config.kanpanMode)));
    var rec = {
      id: id,
      ts: now,
      updatedTs: now,
      createdTs: old && old.createdTs ? old.createdTs : now,
      sig: S.sig || '',
      title: (S.data ? brief.title : (old ? old.title : brief.title)),
      chartBrief: (S.data ? brief.brief : (old ? old.chartBrief : brief.brief)),
      question: S.question || '',
      model: S.model || AI_MODEL,
      answer: S.answer,
      reasoning: reason.length > STORE_REASON_LIMIT ? reason.slice(0, STORE_REASON_LIMIT) + '…（存盘时截断）' : reason,
      resultMeta: S.resultMeta || '',
      chat: sanitizeChatForStore(S.chat),
      rounds: chatRounds()
    };
    if (snap) rec.snapshot = snap;
    else if (old && old.snapshot) rec.snapshot = old.snapshot;
    var rest = S.archives.filter(function (r) { return r && r.id !== id; });
    var next = [rec].concat(rest);
    var trimmed = 0;
    if (next.length > ARCHIVE_MAX) {
      trimmed = next.length - ARCHIVE_MAX;
      next = next.slice(0, ARCHIVE_MAX);
    }
    var ok = writeArchives(next);
    var autoPruned = 0;
    while (!ok && next.length > 1) {
      next.pop();
      autoPruned++;
      ok = writeArchives(next);
    }
    if (!ok) {
      setStatus('err', '存盘失败：本机存储空间不足，请删除旧存盘后重试。');
      return;
    }
    S.archives = next;
    S.archiveId = id;
    renderArchives();
    updateResultButtons();
    var note = [old ? '已更新存盘' : '已存盘'];
    if (rec.chat.length) note.push('含研讨 ' + rec.rounds + ' 轮');
    if (trimmed) note.push('已移除最早 ' + trimmed + ' 条（最多保留 ' + ARCHIVE_MAX + ' 条）');
    if (autoPruned) note.push('存储空间不足，已移除最早 ' + autoPruned + ' 条旧存盘以腾出空间');
    setStatus('ok', note.join('；') + '。可在下方「案例存盘与复盘」中复盘，并可直接继续与 AI 研讨。');
  }
  function deleteArchive(id) {
    var target = null;
    (S.archives || []).forEach(function (r) { if (r && r.id === id) target = r; });
    if (!target) return;
    if (S.review && S.review.id === id && S.running && S.mode === 'discuss') startStop();
    var next = (S.archives || []).filter(function (r) { return r && r.id !== id; });
    if (!writeArchives(next)) {
      setStatus('err', '删除失败：无法写入本机存储。');
      return;
    }
    S.archives = next;
    if (S.archiveId === id) S.archiveId = '';
    pendingDelId = '';
    if (pendingDelTimer) { clearTimeout(pendingDelTimer); pendingDelTimer = null; }
    var wasReviewing = !!(S.review && S.review.id === id);
    if (wasReviewing) {
      S.review = null;
      S.reviewBaseId = '';
      S.reviewBasePrompt = '';
      renderFinal();
      setStatus('', '已删除复盘中的存盘记录，已返回当前断课。');
    } else {
      setStatus('', '已删除存盘记录。');
    }
    renderArchives();
    updateResultButtons();
    renderDiscussView();
  }
  function openReview(id) {
    var rec = null;
    (S.archives || []).forEach(function (r) { if (r && r.id === id) rec = r; });
    if (!rec) { setStatus('err', '未找到该存盘记录。'); return; }
    if (S.running) startStop();
    S.review = rec;
    if (S.reviewBaseId !== rec.id) {
      S.reviewBaseId = '';
      S.reviewBasePrompt = '';
    }
    ensureResultCardVisible(true);
    renderFinal();
    updateResultButtons();
    renderArchives();
    var card = $('aiResultCard');
    if (card && card.scrollIntoView) {
      try { card.scrollIntoView({ behavior: 'smooth', block: 'start' }); } catch (e) { card.scrollIntoView(); }
    }
    setStatus('', '正在复盘「' + (rec.title || '未命名案例') + '」（可在下方直接继续与 AI 研讨，新增对话会保存回本案例）；点击「返回当前断课」退出。');
  }
  function exitReview() {
    if (S.running && S.mode === 'discuss') startStop();
    S.review = null;
    S.reviewBaseId = '';
    S.reviewBasePrompt = '';
    renderFinal();
    renderArchives();
    setStatus('', S.answer ? '已返回当前断课。' : '已退出复盘；当前没有实时断课结果。');
  }
  function renderArchives() {
    var card = $('aiArchiveCard'), list = $('aiArchiveList'), badge = $('aiArchiveCount');
    if (!card || !list) return;
    var arr = S.archives || [];
    if (badge) badge.textContent = arr.length + '/' + ARCHIVE_MAX;
    if (!arr.length) {
      list.innerHTML = '<div class="empty-note">尚无存盘案例。生成断课（可附研讨）后点击结果区「存盘」，即可在此复盘并继续与 AI 研讨。</div>';
      return;
    }
    var html = '';
    arr.forEach(function (rec) {
      if (!rec) return;
      var rounds = rec.rounds != null ? rec.rounds : chatRoundsOf(rec.chat);
      var isCur = !!(S.archiveId && S.archiveId === rec.id);
      var isRev = !!(S.review && S.review.id === rec.id);
      var delConfirm = pendingDelId === rec.id;
      var upd = rec.updatedTs && rec.updatedTs > (rec.ts || 0) ? '（更新 ' + esc(fmtTime(rec.updatedTs)) + '）' : '';
      html += '<div class="ai-archive-item' + (isRev ? ' reviewing' : '') + '" data-id="' + esc(rec.id) + '">' +
        '<div class="ai-archive-main">' +
          '<div class="ai-archive-title">' + esc(rec.title || '未命名案例') +
            (isCur ? '<em class="ai-archive-cur">当前</em>' : '') +
            (isRev ? '<em class="ai-archive-cur">复盘中</em>' : '') + '</div>' +
          (rec.chartBrief ? '<div class="ai-archive-brief">' + esc(rec.chartBrief) + '</div>' : '') +
          '<div class="ai-archive-q">' + (rec.question ? '所问：' + esc(rec.question) : '所问：未限定') + '</div>' +
          '<div class="ai-archive-meta">存盘 ' + esc(fmtTime(rec.ts)) + upd + ' · 研讨 ' + rounds + ' 轮 · 断课 ' +
            String(rec.answer || '').length + ' 字' + (rec.model ? ' · ' + esc(rec.model) : '') + '</div>' +
        '</div>' +
        '<div class="ai-archive-acts">' +
          '<button type="button" class="mini" data-act="review">' + (isRev ? '复盘中' : '复盘') + '</button>' +
          '<button type="button" class="mini ai-archive-del" data-act="del">' + (delConfirm ? '确认删除' : '删除') + '</button>' +
        '</div>' +
      '</div>';
    });
    list.innerHTML = html;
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
    var d = currentData();
    if (!d.answer) { setStatus('err', '暂无断课内容可导出。'); return; }
    var lines = [];
    lines.push('星海琼林 · AI 断课' + (d.reviewing ? '（复盘）' : ''));
    if (d.reviewing) lines.push('复盘存盘时间：' + fmtTime(d.ts));
    else lines.push('生成时间：' + fmtTime(S.lastTs || Date.now()));
    lines.push('模型：' + (d.model || '—') + '（thinking enabled，reasoning_effort=' + AI_EFFORT + '）');
    if (d.question) lines.push('所问：' + d.question);
    var inp = (S.data && S.data.input) || {};
    if (d.reviewing && d.chartBrief) lines.push('盘面：' + d.chartBrief);
    else lines.push('盘面：' + (inp.date || '—') + ' ' + (inp.time || '—') + ' ' + ((S.data && S.data.meta && S.data.meta.zodiac) || ''));
    lines.push('');
    lines.push('【AI 断课】');
    lines.push(d.answer);
    if (d.reasoning) {
      lines.push('');
      lines.push('【深度思考（模型输出，仅供参考）】');
      lines.push(d.reasoning);
    }
    var chat = d.chat || [];
    if (chat.length) {
      lines.push('');
      lines.push('【与 AI 研讨（' + chatRoundsOf(chat) + ' 轮）】');
      chat.forEach(function (m) {
        if (!m) return;
        if (m.role === 'user') {
          lines.push('');
          lines.push('问：' + (m.content || ''));
        } else if (m.role === 'assistant') {
          lines.push('答：' + (m.content || ''));
          if (m.cancelled) lines.push('（已停止，内容可能未完）');
          if (m.truncated) lines.push('（达到 max_tokens 上限）');
          if (m.error) lines.push('（研讨中断：' + m.error + '）');
        }
      });
    }
    lines.push('');
    lines.push('说明：AI 生成内容可能有误，请以知识库原文与离线占断页为准；仅作传统文化研究参考，不作确定性宿命断言。');
    var text = lines.join('\n');
    var dnow = new Date();
    var name = 'xinghai-ai-duanke-' + dnow.getFullYear() + pad2(dnow.getMonth() + 1) + pad2(dnow.getDate()) +
      '-' + pad2(dnow.getHours()) + pad2(dnow.getMinutes()) + '.txt';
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
    S.archives = loadArchives();
    setRunningUi(false);
    updateRunButton();
    renderArchives();
    renderDiscussView();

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
    ['aiModel', 'aiQuestion', 'aiEndpoint', 'aiKbMode'].forEach(function (id) {
      var el = $(id);
      if (!el) return;
      function applyCfg() {
        if (!S.config) S.config = loadConfig();
        if (id === 'aiModel') S.config.model = normalizeModel(el.value);
        else if (id === 'aiQuestion') S.config.question = el.value.trim();
        else if (id === 'aiEndpoint') S.config.endpoint = el.value.trim();
        else if (id === 'aiKbMode') {
          S.config.kanpanMode = normalizeKanpanMode(el.value);
          saveConfig();
          if (!S.running && S.kbRequested) refreshKb();
          return;
        }
        saveConfig();
      }
      el.addEventListener('input', applyCfg);
      el.addEventListener('change', applyCfg);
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
      var d = currentData();
      if (!d.answer) return;
      copyText(d.answer, (d.reviewing ? '已复制复盘断课内容（' : '已复制断课内容（') + d.answer.length + ' 字）');
    });
    var exp = $('aiExport');
    if (exp) exp.addEventListener('click', exportText);
    var saveBtn = $('aiSave');
    if (saveBtn) saveBtn.addEventListener('click', saveArchive);
    var backBtn = $('aiBackLive');
    if (backBtn) backBtn.addEventListener('click', exitReview);
    var discussSend = $('aiDiscussSend');
    if (discussSend) discussSend.addEventListener('click', startDiscuss);
    var discussStop = $('aiDiscussStop');
    if (discussStop) discussStop.addEventListener('click', startStop);
    var discussInput = $('aiDiscussInput');
    if (discussInput) discussInput.addEventListener('keydown', function (e) {
      if (e.key === 'Enter' && (e.ctrlKey || e.metaKey)) {
        e.preventDefault();
        startDiscuss();
      }
    });
    var archList = $('aiArchiveList');
    if (archList) archList.addEventListener('click', function (e) {
      var item = e.target.closest('.ai-archive-item');
      if (!item) return;
      var btn = e.target.closest('button[data-act]');
      if (!btn) return;
      var id = item.getAttribute('data-id');
      if (!id) return;
      var act = btn.getAttribute('data-act');
      if (act === 'review') {
        if (pendingDelTimer) { clearTimeout(pendingDelTimer); pendingDelTimer = null; }
        pendingDelId = '';
        openReview(id);
      } else if (act === 'del') {
        if (pendingDelId === id) {
          deleteArchive(id);
        } else {
          pendingDelId = id;
          if (pendingDelTimer) clearTimeout(pendingDelTimer);
          pendingDelTimer = setTimeout(function () {
            pendingDelId = '';
            pendingDelTimer = null;
            renderArchives();
          }, 4000);
          renderArchives();
          setStatus('', '再次点击「确认删除」将删除该存盘记录（4 秒内有效）。');
        }
      }
    });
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
      renderArchives();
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
    renderArchives();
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
    _discussPrompt: DISCUSS_SYSTEM_PROMPT,
    _maxDiscussRounds: MAX_DISCUSS_ROUNDS,
    _state: S
  };

  if (document.readyState === 'loading')
    document.addEventListener('DOMContentLoaded', bind);
  else bind();
})();
