package org.athomeprojects.android;

import java.lang.reflect.Field;
import java.util.ArrayList;
import java.util.Arrays;
import java.util.HashMap;
import java.util.Hashtable;
import java.util.LinkedHashMap;
import java.util.LinkedList;
import java.util.List;
import java.util.Map;

import org.athomeprojects.base.BaseCalendar;
import org.athomeprojects.base.BaseTab;
import org.athomeprojects.base.Calculate;
import org.athomeprojects.base.ChartData;
import org.athomeprojects.base.ChartMode;
import org.athomeprojects.base.City;
import org.athomeprojects.base.DataEntry;
import org.athomeprojects.base.DiagramTip;
import org.athomeprojects.base.FileIO;
import org.athomeprojects.base.Resource;

/**
 * Headless wrapper around Moira's ChartData. All computations are serialized
 * on one lock because Moira keeps substantial static state.
 */
public class ChartEngine {
    public static class StubTab extends BaseTab {
    }

    private final Object lock = new Object();
    private ChartData data;
    private StubTab tab;
    private String root;

    // city search index
    private String[] idxCountry, idxCity, idxZone, idxSearch;
    private double[] idxLon, idxLat;

    public void init(String rootPath) throws Exception {
        root = rootPath.endsWith("/") ? rootPath : rootPath + "/";
        FileIO.setBaseIO(new MoiraIO(root));
        new Resource(ChartEngine.class, "simplified", null, null, null);
        ChartMode.setChartMode(ChartMode.TRADITIONAL_MODE);
        ChartMode.setAstroMode(ChartMode.NATAL_MODE);
        City.loadCities("cities.prop");
        tab = new StubTab();
        data = new ChartData(tab, tab, tab);
        buildCityIndex();
    }

    @SuppressWarnings("unchecked")
    private void buildCityIndex() throws Exception {
        Field f = City.class.getDeclaredField("cities");
        f.setAccessible(true);
        Object obj = f.get(null);
        if (!(obj instanceof City[]))
            return;
        City[] cities = (City[]) obj;
        int n = cities.length;
        idxCountry = new String[n];
        idxCity = new String[n];
        idxZone = new String[n];
        idxSearch = new String[n];
        idxLon = new double[n];
        idxLat = new double[n];
        for (int i = 0; i < n; i++) {
            City c = cities[i];
            idxCountry[i] = c.getCountryName();
            idxCity[i] = c.getCityName();
            idxZone[i] = c.getZoneName();
            idxLon[i] = c.getLongitude();
            idxLat[i] = c.getLatitude();
            idxSearch[i] = (idxCountry[i] + " " + idxCity[i] + " " + idxZone[i])
                    .toLowerCase();
        }
    }

    public List<Map<String, Object>> searchCities(String q, int limit) {
        List<Map<String, Object>> out = new ArrayList<>();
        if (q == null)
            q = "";
        q = q.trim().toLowerCase();
        if (idxCity == null)
            return out;
        if (q.isEmpty()) {
            // default suggestions: capital-ish well known entries
            String[] wanted = { "北京", "上海", "广州", "深圳", "成都", "杭州",
                    "南京", "武汉", "西安", "重庆", "香港", "台北", "东京",
                    "伦敦", "纽约", "巴黎" };
            for (String w : wanted) {
                for (int i = 0; i < idxCity.length && out.size() < limit; i++) {
                    if (idxCity[i].equals(w) && idxCountry[i].equals("中国")) {
                        out.add(cityMap(i));
                        break;
                    }
                }
            }
            return out;
        }
        // pass 1: city name starts with q, pass 2: contains q
        List<Integer> hits = new ArrayList<>();
        for (int i = 0; i < idxCity.length; i++) {
            if (idxCity[i].toLowerCase().startsWith(q))
                hits.add(i);
        }
        for (int i = 0; i < idxCity.length && hits.size() < limit * 3; i++) {
            if (!idxCity[i].toLowerCase().startsWith(q)
                    && (idxCity[i].toLowerCase().contains(q)
                            || idxSearch[i].contains(q)))
                hits.add(i);
        }
        for (int i = 0; i < hits.size() && out.size() < limit; i++)
            out.add(cityMap(hits.get(i)));
        return out;
    }

    private Map<String, Object> cityMap(int i) {
        Map<String, Object> m = new LinkedHashMap<>();
        m.put("country", idxCountry[i]);
        m.put("city", idxCity[i]);
        m.put("zone", idxZone[i]);
        m.put("lon", idxLon[i]);
        m.put("lat", idxLat[i]);
        return m;
    }

    public List<String> getZones() {
        return new ArrayList<>(Arrays.asList(City.getAllZoneNames()));
    }

    // ------------------------------------------------------------------
    // reflection helpers
    // ------------------------------------------------------------------
    private static final Map<String, Field> chartFields = new HashMap<>();
    private static final Map<String, Field> calFields = new HashMap<>();

    private static Object f(Object o, Map<String, Field> cache, Class<?> cls,
            String name) throws Exception {
        Field fld = cache.get(name);
        if (fld == null) {
            fld = cls.getDeclaredField(name);
            fld.setAccessible(true);
            cache.put(name, fld);
        }
        return fld.get(o);
    }

    private Object cf(String name) throws Exception {
        return f(data, chartFields, ChartData.class, name);
    }

    private Object lf(Calculate cal, String name) throws Exception {
        return f(cal, calFields, Calculate.class, name);
    }

    // ------------------------------------------------------------------
    // compute
    // ------------------------------------------------------------------
    public Map<String, Object> compute(Map<String, String> p) throws Exception {
        synchronized (lock) {
            return doCompute(p);
        }
    }

    private static int parseInt(String s, int def) {
        try {
            return Integer.parseInt(s.trim());
        } catch (Exception e) {
            return def;
        }
    }

    private static int[] parseDateTime(String date, String time) {
        if (date == null)
            return null;
        String[] d = date.trim().split("[-/]");
        if (d.length != 3)
            return null;
        int y = parseInt(d[0], Integer.MIN_VALUE);
        int mo = parseInt(d[1], Integer.MIN_VALUE);
        int da = parseInt(d[2], Integer.MIN_VALUE);
        if (y == Integer.MIN_VALUE || mo == Integer.MIN_VALUE
                || da == Integer.MIN_VALUE)
            return null;
        int h = 0, mi = 0;
        if (time != null && !time.trim().isEmpty()) {
            String[] t = time.trim().split("[:：]");
            if (t.length >= 1)
                h = parseInt(t[0], 0);
            if (t.length >= 2)
                mi = parseInt(t[1], 0);
        }
        return new int[] { y, mo, da, h, mi };
    }

    private static int[] parseNow(String s) {
        if (s == null || s.trim().isEmpty())
            return null;
        s = s.trim().replace('T', ' ');
        String[] parts = s.split("\\s+");
        if (parts.length == 0)
            return null;
        return parseDateTime(parts[0], parts.length > 1 ? parts[1] : "0:0");
    }

    private Map<String, Object> doCompute(Map<String, String> p) throws Exception {
        Map<String, Object> out = new LinkedHashMap<>();
        int[] birthDay = parseDateTime(p.get("date"), p.get("time"));
        if (birthDay == null)
            throw new IllegalArgumentException("日期格式应为 YYYY-MM-DD，时间 HH:MM");
        if (birthDay[0] < -5400 || birthDay[0] > 5400)
            throw new IllegalArgumentException("年份超出星历范围");

        String name = p.getOrDefault("name", "");
        boolean male = !"female".equalsIgnoreCase(p.getOrDefault("sex", "male"));

        String city = p.getOrDefault("city", "");
        String country = p.getOrDefault("country", "");
        String zone = p.getOrDefault("zone", "");
        boolean customLoc = false;
        double customLon = 0, customLat = 0;
        String lonS = p.get("lon"), latS = p.get("lat");
        if (lonS != null && latS != null && !lonS.trim().isEmpty()
                && !latS.trim().isEmpty()) {
            try {
                customLon = Double.parseDouble(lonS.trim());
                customLat = Double.parseDouble(latS.trim());
                customLoc = true;
            } catch (NumberFormatException e) {
                customLoc = false;
            }
        }
        if (customLoc) {
            city = trimNum(customLon) + "," + trimNum(customLat);
            country = "";
            if (zone.isEmpty())
                zone = "Asia/Shanghai";
        } else {
            if (city.isEmpty())
                throw new IllegalArgumentException("请选择出生地点");
            if (zone.isEmpty()) {
                // look up zone from city index
                for (int i = 0; i < idxCity.length; i++) {
                    if (idxCity[i].equals(city) && idxCountry[i].equals(country)) {
                        zone = idxZone[i];
                        break;
                    }
                }
            }
            if (zone.isEmpty())
                zone = "Asia/Shanghai";
        }

        int[] nowDay = parseNow(p.get("now"));
        if (nowDay == null)
            nowDay = birthDay;

        DataEntry birth = new DataEntry();
        birth.setName(name);
        birth.setSex(male);
        birth.setBirthDay(birthDay);
        birth.setCountry(country);
        birth.setCity(city);
        birth.setZone(zone);

        DataEntry now = new DataEntry();
        now.setName(name);
        now.setSex(male);
        now.setBirthDay(birthDay);
        now.setNowDay(nowDay);
        now.setCountry(country);
        now.setCity(city);
        now.setZone(zone);

        boolean sidereal = "sidereal".equalsIgnoreCase(p.getOrDefault("zodiac", ""));
        int childPeriodYears = parseInt(p.getOrDefault("childPeriod", "10"), 10) == 9
                ? 9 : 10;
        data.setChildLimitBaseYear(childPeriodYears);
        ChartMode.setChartMode(sidereal ? ChartMode.SIDEREAL_MODE
                : ChartMode.TRADITIONAL_MODE);

        data.setOverrideString(null);
        data.compute(birth, now, birth, new DiagramTip());

        Calculate cal = data.getCal();
        double[] birthPos = (double[]) cf("birth_sign_pos");
        double[] nowPos = (double[]) cf("now_sign_pos");
        int[] birthState = (int[]) cf("birth_sign_state");
        int[] nowState = (int[]) cf("now_sign_state");
        String[] birthStatus = (String[]) cf("birth_sign_status");
        String[] nowStatus = (String[]) cf("now_sign_status");
        String[] signs = (String[]) cf("signs");
        String[] poles = (String[]) cf("birth_poles");
        String[] nowPoles = (String[]) cf("now_poles");
        double[] stellarPos = (double[]) cf("stellar_sign_pos");
        String[] fullStellar = (String[]) cf("full_stellar_signs");
        String[] halfStellar = (String[]) cf("half_stellar_signs");
        double life = ((Number) cf("life_sign_pos")).doubleValue();
        double self = ((Number) cf("self_sign_pos")).doubleValue();
        String dayNight = (String) cf("day_or_night");
        Hashtable bt = (Hashtable) cf("birth_table");
        String[] cuspsName = (String[]) cf("cusps_name");
        String[] zodiac = Resource.getStringArray("zodiac");
        String[] fullZodiac = Resource.getStringArray("full_zodiac");
        String[] statusSeq = Resource.getStringArray("sign_status_seq");
        double[] solarTerms = (double[]) cf("solar_terms");

        int mingIdx = branchIndex(life);

        // ---- meta ----
        Map<String, Object> meta = new LinkedHashMap<>();
        meta.put("dayNight", "昼".equals(dayNight) ? "昼生" : "夜生");
        meta.put("day", "昼".equals(dayNight));
        meta.put("mode", ChartMode.getComputationMethod());
        meta.put("method", ChartMode.getSystemName(""));
        meta.put("zodiac", sidereal ? "赤道恒星制" : "黄道今宿制");
        meta.put("zodiacMode", sidereal ? "sidereal" : "tropical");
        Map<String, Object> lifeMap = degreeMap(cal, life, stellarPos, fullStellar,
                zodiac, fullZodiac);
        lifeMap.put("house", cuspsName[0]);
        lifeMap.put("branchIndex", mingIdx);
        meta.put("life", lifeMap);
        Map<String, Object> selfMap = degreeMap(cal, self, stellarPos, fullStellar,
                zodiac, fullZodiac);
        selfMap.put("house", houseNameOf(self, mingIdx, cuspsName));
        meta.put("self", selfMap);

        // four pillars + 纳音
        String[] pillarLabels = { "年柱", "月柱", "日柱", "时柱" };
        List<Object> pillars = new ArrayList<>();
        for (int i = 0; i < 4; i++) {
            String gz = poles[ChartData.YEAR_POLE + i];
            Map<String, Object> pm = new LinkedHashMap<>();
            pm.put("label", pillarLabels[i]);
            pm.put("ganzhi", gz == null ? "" : gz);
            String ny = gz == null ? null : Resource.getString("纳音" + gz);
            pm.put("nayin", ny == null ? "" : ny);
            pillars.add(pm);
        }
        meta.put("pillars", pillars);
        meta.put("nowPillars", Arrays.asList(
                nowPoles[ChartData.YEAR_POLE], nowPoles[ChartData.MONTH_POLE],
                nowPoles[ChartData.DAY_POLE], nowPoles[ChartData.HOUR_POLE]));

        // moon phase
        double sunPos = birthPos[ChartData.SUN];
        double moonPos = birthPos[ChartData.MOON];
        double elong = norm(moonPos - sunPos);
        String[] phaseNames = { "新月", "蛾眉月", "上弦", "盈凸", "满月", "亏凸", "下弦", "残月" };
        String phaseName = phaseNames[(int) (((elong + 22.5) % 360) / 45.0)];
        Map<String, Object> phase = new LinkedHashMap<>();
        phase.put("name", phaseName);
        phase.put("angle", elong);
        meta.put("moonPhase", phase);

        meta.put("nowDate", formatDateArr(nowDay));

        // ---- classic chart extras: lunar / true solar / rise-set / limits ----
        try {
            int[] lunarDate = (int[]) cf("lunar_date");
            boolean lunarLeap = Boolean.TRUE.equals(cf("lunar_leap_month"));
            if (lunarDate != null && lunarDate.length >= 3) {
                String yearGZ = poles[ChartData.YEAR_POLE];
                String hourBranch = poles[ChartData.HOUR_POLE] != null
                        && poles[ChartData.HOUR_POLE].length() > 1
                                ? poles[ChartData.HOUR_POLE].substring(1)
                                : "";
                String monthText = (lunarLeap ? "闰" : "")
                        + BaseCalendar.chineseNumber(lunarDate[1], !lunarLeap, false)
                        + "月";
                String dayText = BaseCalendar.chineseNumber(lunarDate[2], false, true)
                        + "日";
                int lunarYear = birthDay[0];
                if (birthDay[1] <= 2 && lunarDate[1] >= 11)
                    lunarYear--;
                Map<String, Object> lm = new LinkedHashMap<>();
                lm.put("year", lunarYear);
                lm.put("month", lunarDate[1]);
                lm.put("day", lunarDate[2]);
                lm.put("leap", lunarLeap);
                lm.put("monthText", monthText);
                lm.put("dayText", dayText);
                lm.put("hourBranch", hourBranch);
                lm.put("yearGanzhi", yearGZ == null ? "" : yearGZ);
                lm.put("text", lunarYear + "年" + monthText + dayText
                        + hourBranch + "时");
                lm.put("full", (yearGZ == null ? "" : yearGZ + "年") + monthText
                        + dayText + hourBranch + "时");
                meta.put("lunar", lm);
            }
        } catch (Exception ignored) {
        }

        try {
            double[] birthLoc = (double[]) cf("birth_loc");
            if (birthLoc != null && birthLoc.length >= 2) {
                Map<String, Object> loc = new LinkedHashMap<>();
                loc.put("lon", birthLoc[0]);
                loc.put("lat", birthLoc[1]);
                loc.put("city", city);
                loc.put("country", country);
                loc.put("zone", zone);
                meta.put("location", loc);

                int[] ut = birthDay.clone();
                BaseCalendar.addZoneOffset(zone, ut, 0, false);
                int[] latDate = new int[5];
                double eot = cal.getLATDateFromDate(ut);
                BaseCalendar.formatDate(birthLoc[0], ut, latDate, eot, false,
                        false);
                meta.put("trueSolar", String.format(java.util.Locale.ROOT,
                        "%04d-%02d-%02d %02d:%02d", latDate[0], latDate[1],
                        latDate[2], latDate[3], latDate[4]));
            }
        } catch (Exception ignored) {
        }

        try {
            String[] rise = (String[]) cf("birth_rise_time");
            String[] set = (String[]) cf("birth_set_time");
            Map<String, Object> rs = new LinkedHashMap<>();
            rs.put("sunRise", to24h(rise != null && rise.length > 0 ? rise[0] : ""));
            rs.put("sunSet", to24h(set != null && set.length > 0 ? set[0] : ""));
            rs.put("moonRise",
                    to24h(rise != null && rise.length > 1 ? rise[1] : ""));
            rs.put("moonSet", to24h(set != null && set.length > 1 ? set[1] : ""));
            meta.put("riseSet", rs);
        } catch (Exception ignored) {
        }

        try {
            String[] solid = (String[]) cf("solid_house");
            String[] weak = (String[]) cf("weak_house");
            List<String> sh = new ArrayList<>(), wh = new ArrayList<>();
            int[] pidx = { ChartData.YEAR_POLE, ChartData.MONTH_POLE,
                    ChartData.DAY_POLE, ChartData.HOUR_POLE };
            for (int idx : pidx) {
                if (solid != null && idx < solid.length && solid[idx] != null)
                    sh.add(solid[idx]);
                if (weak != null && idx < weak.length && weak[idx] != null)
                    wh.add(weak[idx]);
            }
            meta.put("solidHouses", sh);
            meta.put("weakHouses", wh);
        } catch (Exception ignored) {
        }

        try {
            int childDays = data.getChildLimit(false);
            int childYears = data.getChildLimit(true);
            int cy = childDays / 365;
            int crem = childDays % 365;
            int cm = crem / 30;
            int cd = crem % 30;
            java.util.Calendar cc = java.util.Calendar
                    .getInstance(java.util.TimeZone.getTimeZone("GMT"));
            cc.clear();
            cc.set(birthDay[0], birthDay[1] - 1, birthDay[2], 0, 0, 0);
            cc.add(java.util.Calendar.DAY_OF_YEAR, childDays);
            Map<String, Object> cl = new LinkedHashMap<>();
            cl.put("days", childDays);
            cl.put("years", childYears);
            cl.put("baseYears", childPeriodYears);
            cl.put("text", cy + "年" + cm + "个月" + cd + "天");
            cl.put("endDate", String.format(java.util.Locale.ROOT, "%04d-%02d-%02d",
                    cc.get(java.util.Calendar.YEAR), cc.get(java.util.Calendar.MONTH) + 1,
                    cc.get(java.util.Calendar.DAY_OF_MONTH)));
            meta.put("childLimit", cl);

            double[] limitSeq = (double[]) cf("limit_seq");
            String[] yearSigns = Resource.getStringArray("birth_year_signs");
            // 洞微大限（原版 Moira / 经典十二限）：命宫限自出生起算，年数由命度定
            // （童限）；出童限后依次行相貌10、福德11、官禄15、迁移8、疾厄7、
            // 夫妻11、奴仆4.5、男女4.5、田宅4.5、兄弟5、财帛5，共十二段。
            final long DAY_MS = 86400000L;
            java.util.Calendar cal0 = java.util.Calendar
                    .getInstance(java.util.TimeZone.getTimeZone("GMT"));
            cal0.clear();
            cal0.set(birthDay[0], birthDay[1] - 1, birthDay[2], 0, 0, 0);
            long birthMs = cal0.getTimeInMillis();
            long[] bounds = new long[13];
            bounds[0] = birthMs;
            bounds[1] = birthMs + (long) childDays * DAY_MS;
            for (int i = 1; i < 12; i++) {
                double yy = (limitSeq != null && i < limitSeq.length) ? limitSeq[i] : 5.0;
                int dd = (int) (yy * 365.25);
                bounds[i + 1] = bounds[i] + (long) dd * DAY_MS;
            }
            List<Object> dx = new ArrayList<>();
            for (int i = 0; i < 12; i++) {
                long sMs = bounds[i], eMs = bounds[i + 1];
                java.util.Calendar cs = java.util.Calendar
                        .getInstance(java.util.TimeZone.getTimeZone("GMT"));
                cs.setTimeInMillis(sMs);
                java.util.Calendar ce = java.util.Calendar
                        .getInstance(java.util.TimeZone.getTimeZone("GMT"));
                ce.setTimeInMillis(eMs);
                int bIdx = (mingIdx - i + 1200) % 12;
                Map<String, Object> dm = new LinkedHashMap<>();
                dm.put("index", i);
                String nm = (yearSigns != null && i < yearSigns.length) ? yearSigns[i] : "";
                if (nm == null || nm.isEmpty())
                    nm = (i == 0) ? "命宫" : "";
                dm.put("name", nm);
                dm.put("child", i == 0);
                dm.put("branch", zodiac[bIdx]);
                dm.put("branchIndex", bIdx);
                double yearsVal = (eMs - sMs) / (DAY_MS * 365.25);
                dm.put("years", Math.round(yearsVal * 10) / 10.0);
                int sY = cs.get(java.util.Calendar.YEAR);
                int eY = ce.get(java.util.Calendar.YEAR);
                dm.put("startDate", String.format(java.util.Locale.ROOT,
                        "%04d-%02d-%02d", sY, cs.get(java.util.Calendar.MONTH) + 1,
                        cs.get(java.util.Calendar.DAY_OF_MONTH)));
                dm.put("endDate", String.format(java.util.Locale.ROOT,
                        "%04d-%02d-%02d", eY, ce.get(java.util.Calendar.MONTH) + 1,
                        ce.get(java.util.Calendar.DAY_OF_MONTH)));
                dm.put("startYear", sY);
                dm.put("endYear", eY);
                int sa = sY - birthDay[0] + 1;
                int ea = eY - birthDay[0];
                if (ea < sa)
                    ea = sa;
                dm.put("startAge", sa);
                dm.put("endAge", ea);
                dx.add(dm);
            }
            meta.put("daXian", dx);

            // 流年限度（原版 limit：流年岁首在限环上的度数）与太岁/小限/月限/躔月
            if (!Arrays.equals(nowDay, birthDay)) {
                java.util.Calendar tc = java.util.Calendar
                        .getInstance(java.util.TimeZone.getTimeZone("GMT"));
                final long[] tms = new long[3];
                tc.clear();
                tc.set(nowDay[0], 0, 1, 0, 0, 0);
                tms[0] = tc.getTimeInMillis();
                tc.clear();
                tc.set(nowDay[0], nowDay[1] - 1, nowDay[2],
                        nowDay.length > 3 ? nowDay[3] : 0,
                        nowDay.length > 4 ? nowDay[4] : 0);
                tms[1] = tc.getTimeInMillis();
                tc.clear();
                tc.set(nowDay[0] + 1, 0, 1, 0, 0, 0);
                tms[2] = tc.getTimeInMillis();
                double lifeFloor = Math.floor(life / 30.0) * 30.0;
                double[] vals = new double[3];
                for (int k = 0; k < 3; k++) {
                    int i = 0;
                    while (i < 11 && tms[k] >= bounds[i + 1])
                        i++;
                    double f = (tms[k] - bounds[i])
                            / (double) (bounds[i + 1] - bounds[i]);
                    if (f < 0)
                        f = 0;
                    if (f > 1)
                        f = 1;
                    double local = 30.0 * f + i * 30.0;
                    double val = lifeFloor - local + 30.0;
                    val = ((val % 360.0) + 360.0) % 360.0;
                    vals[k] = val;
                }
                meta.put("limitStart", limitDegreeInfo(vals[0], stellarPos,
                        halfStellar, fullStellar));
                meta.put("limitNow", limitDegreeInfo(vals[1], stellarPos,
                        halfStellar, fullStellar));
                meta.put("limitEnd", limitDegreeInfo(vals[2], stellarPos,
                        halfStellar, fullStellar));
                int age = nowDay[0] - birthDay[0] + 1;
                meta.put("nowAge", age);
                if (nowPoles != null && nowPoles.length > ChartData.YEAR_POLE
                        && nowPoles[ChartData.YEAR_POLE] != null)
                    meta.put("taiSui", nowPoles[ChartData.YEAR_POLE]);
                // 小限按生日换限：生日之前仍守上一宫，生日（含时刻）之后才进一宫；
                // 不按公历元旦切换。nowAge 仍为虚岁，小限岁另记 xiaoAge。
                int xiaoAge = age;
                boolean beforeBirthday = false;
                if (nowDay[1] < birthDay[1]) {
                    beforeBirthday = true;
                } else if (nowDay[1] == birthDay[1]) {
                    if (nowDay[2] < birthDay[2]) {
                        beforeBirthday = true;
                    } else if (nowDay[2] == birthDay[2]) {
                        int nowMin = (nowDay.length > 3 ? nowDay[3] : 0) * 60
                                + (nowDay.length > 4 ? nowDay[4] : 0);
                        int birthMin = (birthDay.length > 3 ? birthDay[3] : 0) * 60
                                + (birthDay.length > 4 ? birthDay[4] : 0);
                        if (nowMin < birthMin)
                            beforeBirthday = true;
                    }
                }
                if (beforeBirthday && xiaoAge > 1)
                    xiaoAge--;
                double smallLon = norm(life + (xiaoAge - 1) * 30.0);
                Map<String, Object> xm = new LinkedHashMap<>();
                int sb = branchIndex(smallLon);
                xm.put("lon", smallLon);
                xm.put("branch", zodiac[sb]);
                xm.put("branchIndex", sb);
                xm.put("age", xiaoAge);
                xm.put("birthdayBased", true);
                meta.put("xiaoXian", xm);
                try {
                    int[] nowLunar = (int[]) cf("now_lunar_date");
                    int[] birthLunar = (int[]) cf("lunar_date");
                    if (nowLunar != null && birthLunar != null
                            && nowLunar.length >= 2 && birthLunar.length >= 2) {
                        int idx = nowLunar[1] - birthLunar[1];
                        if (idx < 0) {
                            idx += 12;
                            idx += age - 2;
                        } else {
                            idx += age - 1;
                        }
                        double monthLon = norm(life + idx * 30.0);
                        Map<String, Object> mm = new LinkedHashMap<>();
                        int mb = branchIndex(monthLon);
                        mm.put("lon", monthLon);
                        mm.put("branch", zodiac[mb]);
                        mm.put("branchIndex", mb);
                        meta.put("yueXian", mm);
                    }
                } catch (Exception ignored) {
                }
                double moonLon = birthPos[ChartData.MOON];
                if (nowPos != null && nowPos.length > ChartData.MOON
                        && Calculate.isValid(nowPos[ChartData.MOON]))
                    moonLon = nowPos[ChartData.MOON];
                Map<String, Object> chm = new LinkedHashMap<>();
                int cb = branchIndex(moonLon);
                chm.put("lon", moonLon);
                chm.put("branch", zodiac[cb]);
                chm.put("branchIndex", cb);
                chm.put("element", fullZodiac[cb].length() > 1
                        ? fullZodiac[cb].substring(1) : "");
                chm.put("xiu", cal.formatDegree(moonLon, stellarPos, fullStellar, true));
                meta.put("chanYue", chm);
            }
        } catch (Exception ignored) {
        }

        // 月将/节气上下文
        if (solarTerms != null) {
            String[] seasonNames = Resource.getStringArray("season_starts");
            List<Object> terms = new ArrayList<>();
            int[] d = new int[5];
            for (int i = 0; i < solarTerms.length; i++) {
                Calculate.getDateFromJulianDayUT(solarTerms[i] + 8.0 / 24.0, d);
                Map<String, Object> tm = new LinkedHashMap<>();
                tm.put("name", seasonNames[(i + 23) % 24]);
                tm.put("time", String.format(java.util.Locale.ROOT, "%02d-%02d %02d:%02d", d[1], d[2],
                        d[3], d[4]));
                terms.add(tm);
            }
            meta.put("solarTerms", terms);
        }

        out.put("meta", meta);

        // ---- planets ----
        String[] tenGodNames = { "比肩", "劫财", "食神", "伤官", "偏财", "正财",
                "七杀", "正官", "偏印", "正印" };
        Map<String, String> tenGodMap = new HashMap<>();
        tenGodMap.put("比", "比肩");
        tenGodMap.put("劫", "劫财");
        tenGodMap.put("食", "食神");
        tenGodMap.put("伤", "伤官");
        tenGodMap.put("偏", "偏财");
        tenGodMap.put("财", "正财");
        tenGodMap.put("杀", "七杀");
        tenGodMap.put("官", "正官");
        tenGodMap.put("枭", "偏印");
        tenGodMap.put("印", "正印");

        final int[] MAIN = { 0, 1, 2, 3, 4, 5, 6, 10, 11, 12, 13 };
        List<Object> planets = new ArrayList<>();
        for (int idx : MAIN) {
            if (!Calculate.isValid(birthPos[idx]))
                continue;
            planets.add(planetMap(cal, idx, signs[idx], birthPos[idx], birthState[idx],
                    birthStatus[idx], statusSeq, stellarPos, fullStellar, zodiac,
                    fullZodiac, mingIdx, cuspsName, bt, tenGodMap, false));
        }
        out.put("planets", planets);

        // auxiliary points (福 升 顶)
        List<Object> aux = new ArrayList<>();
        for (int idx = 14; idx <= 16; idx++) {
            if (!Calculate.isValid(birthPos[idx]))
                continue;
            aux.add(planetMap(cal, idx, signs[idx], birthPos[idx], birthState[idx],
                    birthStatus[idx], statusSeq, stellarPos, fullStellar, zodiac,
                    fullZodiac, mingIdx, cuspsName, bt, tenGodMap, true));
        }
        out.put("auxPoints", aux);

        // 流年星曜
        List<Object> nowPlanets = new ArrayList<>();
        boolean hasNow = !Arrays.equals(nowDay, birthDay);
        if (hasNow) {
            for (int idx : MAIN) {
                if (!Calculate.isValid(nowPos[idx]))
                    continue;
                Map<String, Object> pm = planetMap(cal, idx, signs[idx], nowPos[idx],
                        nowState[idx], nowStatus[idx], statusSeq, stellarPos,
                        fullStellar, zodiac, fullZodiac, mingIdx, cuspsName, null,
                        tenGodMap, false);
                nowPlanets.add(pm);
            }
        }
        out.put("nowPlanets", nowPlanets);
        out.put("hasNow", hasNow);

        // ---- 流年神煞（按支） ----
        Hashtable nt = hasNow ? (Hashtable) cf("now_table") : null;
        List<String> nowShenshaAllowed = Arrays.asList(
                Resource.getStringArray("now_master_display_list"));
        Map<String, Object> nowShenshaMap = new LinkedHashMap<>();
        for (int i = 0; i < zodiac.length; i++) {
            String br = zodiac[i];
            Object nv = nt != null ? nt.get(br) : null;
            nowShenshaMap.put(br, extractShenshaNames(nv, nowShenshaAllowed));
        }
        out.put("nowShensha", nowShenshaMap);

        // ---- branches / xiu / houses ----
        List<Object> branches = new ArrayList<>();
        for (int i = 0; i < 12; i++) {
            Map<String, Object> bm = new LinkedHashMap<>();
            bm.put("index", i);
            bm.put("name", zodiac[i]);
            bm.put("full", fullZodiac[i]);
            bm.put("element", fullZodiac[i].length() > 1
                    ? fullZodiac[i].substring(1) : "");
            bm.put("lon", i * 30.0);
            branches.add(bm);
        }
        out.put("branches", branches);

        List<Object> xiu = new ArrayList<>();
        for (int i = 0; i < stellarPos.length; i++) {
            Map<String, Object> xm = new LinkedHashMap<>();
            xm.put("name", i < halfStellar.length ? halfStellar[i] : "");
            xm.put("full", i < fullStellar.length ? fullStellar[i] : "");
            xm.put("lon", stellarPos[i]);
            xiu.add(xm);
        }
        out.put("xiu", xiu);

        List<Object> houses = new ArrayList<>();
        for (int i = 0; i < 12; i++) {
            int bIdx = (mingIdx + i) % 12;
            String branch = zodiac[bIdx];
            String hName = cuspsName[i];
            Map<String, Object> hm = new LinkedHashMap<>();
            hm.put("index", i);
            hm.put("name", hName);
            hm.put("branch", branch);
            hm.put("branchIndex", bIdx);
            hm.put("element", fullZodiac[bIdx].length() > 1
                    ? fullZodiac[bIdx].substring(1) : "");
            hm.put("lon", bIdx * 30.0);

            // description
            Object dv = bt != null ? bt.get(hName) : null;
            String desc = dv instanceof String ? (String) dv : "";
            hm.put("desc", desc.replaceAll("\\s*\\r?\\n\\s*", " ").trim());
            parseHouseDesc(desc, hm);

            // shensha (by branch)
            Object sv = bt != null ? bt.get(branch) : null;
            List<String> shensha = new ArrayList<>();
            String stage = null;
            if (sv instanceof Object[]) {
                Object[] arr = (Object[]) sv;
                String[] stages = { "长生", "沐浴", "冠带", "临官", "帝旺", "衰",
                        "病", "死", "墓", "绝", "胎", "养" };
                for (Object o : arr) {
                    if (o == null)
                        break;
                    String s = o.toString();
                    if (shensha.isEmpty()
                            && Arrays.asList(stages).contains(s)) {
                        stage = s;
                    }
                    shensha.add(s);
                }
            }
            hm.put("stage", stage);
            hm.put("shensha", shensha);

            @SuppressWarnings("unchecked")
            List<String> nowSs = (List<String>) nowShenshaMap.get(branch);
            hm.put("nowShensha", nowSs != null ? new ArrayList<>(nowSs)
                    : new ArrayList<>());

            // planets in this house
            List<String> hPlanets = new ArrayList<>();
            for (int idx : MAIN) {
                if (Calculate.isValid(birthPos[idx])
                        && houseIndex(birthPos[idx], mingIdx) == i)
                    hPlanets.add(signs[idx]);
            }
            hm.put("planets", hPlanets);
            houses.add(hm);
        }
        out.put("houses", houses);

        // patterns
        Map<String, Object> patterns = new LinkedHashMap<>();
        patterns.put("good", toStringList(cf("good_styles")));
        patterns.put("bad", toStringList(cf("bad_styles")));
        out.put("patterns", patterns);

        out.put("ok", true);
        out.put("input", inputEcho(p, birthDay, zone, city, country, customLoc,
                customLon, customLat, name, male, hasNow, nowDay));

        return out;
    }

    private static String to24h(String s) {
        if (s == null)
            return "";
        s = s.trim();
        if (s.isEmpty() || s.startsWith("*"))
            return "";
        boolean pm = s.endsWith("PM");
        boolean am = s.endsWith("AM");
        if (!pm && !am)
            return s;
        s = s.substring(0, s.length() - 2).trim();
        String[] parts = s.split(":");
        int h = parseInt(parts.length > 0 ? parts[0] : "0", 0);
        int mi = parseInt(parts.length > 1 ? parts[1] : "0", 0);
        if (h == 12)
            h = 0;
        if (pm)
            h += 12;
        return String.format(java.util.Locale.ROOT, "%02d:%02d", h, mi);
    }

    private Map<String, Object> inputEcho(Map<String, String> p, int[] birthDay,
            String zone, String city, String country, boolean customLoc,
            double lon, double lat, String name, boolean male, boolean hasNow,
            int[] nowDay) {
        Map<String, Object> m = new LinkedHashMap<>();
        m.put("date", String.format(java.util.Locale.ROOT, "%04d-%02d-%02d", birthDay[0], birthDay[1],
                birthDay[2]));
        m.put("time", String.format(java.util.Locale.ROOT, "%02d:%02d", birthDay[3], birthDay[4]));
        m.put("zone", zone);
        m.put("city", city);
        m.put("country", country);
        m.put("customLoc", customLoc);
        if (customLoc) {
            m.put("lon", lon);
            m.put("lat", lat);
        }
        m.put("name", name);
        m.put("sex", male ? "male" : "female");
        m.put("zodiac", "sidereal".equalsIgnoreCase(p.getOrDefault("zodiac", ""))
                ? "sidereal" : "tropical");
        m.put("hasNow", hasNow);
        if (hasNow)
            m.put("now", formatDateTimeArr(nowDay));
        return m;
    }

    // ------------------------------------------------------------------
    // helpers
    // ------------------------------------------------------------------
    private static double norm(double d) {
        d = d % 360.0;
        if (d < 0)
            d += 360.0;
        return d;
    }

    private static String trimNum(double v) {
        String s = String.format(java.util.Locale.ROOT, "%.4f", v);
        while (s.endsWith("0"))
            s = s.substring(0, s.length() - 1);
        if (s.endsWith("."))
            s = s.substring(0, s.length() - 1);
        return s;
    }

    private static int branchIndex(double lon) {
        int b = (int) (lon / 30.0);
        b %= 12;
        if (b < 0)
            b += 12;
        return b;
    }

    private static int houseIndex(double lon, int mingIdx) {
        int b = branchIndex(lon);
        return (b - mingIdx + 12) % 12;
    }

    private static String houseNameOf(double lon, int mingIdx, String[] cuspsName) {
        return cuspsName[houseIndex(lon, mingIdx)];
    }

    private static Map<String, Object> limitDegreeInfo(double lon,
            double[] stellarPos, String[] halfStellar, String[] fullStellar) {
        Map<String, Object> m = new LinkedHashMap<>();
        int n = stellarPos != null ? stellarPos.length : 0;
        int idx = 0;
        double start = 0;
        if (n > 0) {
            idx = n - 1;
            for (int i = 0; i < n; i++) {
                double s0 = stellarPos[i];
                double e0 = (i + 1 < n) ? stellarPos[i + 1] : stellarPos[0] + 360.0;
                double v = lon;
                if (v < s0)
                    v += 360.0;
                if (v >= s0 && v < e0) {
                    idx = i;
                    start = s0;
                    break;
                }
            }
        }
        String nm = "";
        if (halfStellar != null && idx < halfStellar.length
                && halfStellar[idx] != null && !halfStellar[idx].isEmpty())
            nm = halfStellar[idx];
        else if (fullStellar != null && idx < fullStellar.length
                && fullStellar[idx] != null && !fullStellar[idx].isEmpty())
            nm = fullStellar[idx].substring(0, 1);
        double diff = lon - start;
        if (diff < 0)
            diff += 360.0;
        double rd = Math.round(diff * 10) / 10.0;
        m.put("xiu", nm);
        m.put("deg", rd);
        m.put("text", nm + String.format(java.util.Locale.ROOT, "%.1f", rd));
        m.put("lon", Math.round(lon * 1000) / 1000.0);
        return m;
    }

    private static String formatDateArr(int[] d) {
        return String.format(java.util.Locale.ROOT, "%04d-%02d-%02d", d[0], d[1], d[2]);
    }

    private static String formatDateTimeArr(int[] d) {
        return String.format(java.util.Locale.ROOT, "%04d-%02d-%02dT%02d:%02d", d[0], d[1], d[2],
                d[3], d[4]);
    }

    private Map<String, Object> degreeMap(Calculate cal, double pos,
            double[] stellarPos, String[] fullStellar, String[] zodiac,
            String[] fullZodiac) throws Exception {
        Map<String, Object> m = new LinkedHashMap<>();
        int b = branchIndex(pos);
        m.put("lon", pos);
        m.put("xiu", cal.formatDegree(pos, stellarPos, fullStellar, true));
        m.put("palace", cal.formatDegree(pos, true, true));
        m.put("branch", zodiac[b]);
        m.put("element", fullZodiac[b].length() > 1 ? fullZodiac[b].substring(1)
                : "");
        m.put("branchIndex", b);
        return m;
    }

    private Map<String, Object> planetMap(Calculate cal, int idx, String name,
            double pos, int state, String status, String[] statusSeq,
            double[] stellarPos, String[] fullStellar, String[] zodiac,
            String[] fullZodiac, int mingIdx, String[] cuspsName, Hashtable bt,
            Map<String, String> tenGodMap, boolean aux) throws Exception {
        Map<String, Object> m = new LinkedHashMap<>();
        m.put("key", planetKey(idx));
        m.put("index", idx);
        m.put("name", name);
        m.put("lon", pos);
        m.put("xiu", cal.formatDegree(pos, stellarPos, fullStellar, true));
        m.put("palace", cal.formatDegree(pos, true, true));
        int b = branchIndex(pos);
        m.put("branch", zodiac[b]);
        m.put("element", fullZodiac[b].length() > 1 ? fullZodiac[b].substring(1)
                : "");
        m.put("houseIndex", houseIndex(pos, mingIdx));
        m.put("house", houseNameOf(pos, mingIdx, cuspsName));
        String st = cal.getSpeedStateName(state, "");
        m.put("state", st == null || st.isEmpty() ? "顺" : st);
        m.put("stateCode", state);
        List<String> sts = new ArrayList<>();
        if (status != null) {
            // birth_sign_status/now_sign_status 在 showData() 中已按「命中的类别顺序」
            // 压缩成含状态字与 '@' 占位的字符串，不能再按位置对应 statusSeq，
            // 须逐字识别，否则前面类别缺失时（如本盘无「殿」）会整体错位而漏掉「垣」。
            for (int j = 0; j < status.length(); j++) {
                char sc = status.charAt(j);
                for (int k = 0; k < statusSeq.length; k++) {
                    if (statusSeq[k].charAt(0) == sc) {
                        if (!sts.contains(statusSeq[k]))
                            sts.add(statusSeq[k]);
                        break;
                    }
                }
            }
        }
        m.put("status", sts);
        m.put("aux", aux);

        if (!aux && bt != null) {
            // 天星化曜 + 十神
            List<String> huayao = new ArrayList<>();
            Object hv = bt.get(name);
            if (hv instanceof String) {
                String[] parts = ((String) hv).split(",");
                if (parts.length >= 1 && !parts[0].trim().isEmpty())
                    huayao.add("天" + parts[0].trim().charAt(0));
                if (parts.length >= 2 && !parts[1].trim().isEmpty()) {
                    String k = parts[1].trim();
                    huayao.add(tenGodMap.getOrDefault(k.substring(0, 1), k));
                }
            }
            List<String> extra = new ArrayList<>();
            List<String> houseTags = new ArrayList<>();
            Object sv = bt.get(name + "神煞");
            if (sv instanceof LinkedList) {
                for (Object o : (LinkedList<?>) sv) {
                    if (o == null)
                        continue;
                    String s = o.toString();
                    if (s.startsWith("[") && s.endsWith("]"))
                        houseTags.add(s.substring(1, s.length() - 1));
                    else if (!extra.contains(s))
                        extra.add(s);
                }
            } else if (sv instanceof Object[]) {
                for (Object o : (Object[]) sv) {
                    if (o == null)
                        continue;
                    String s = o.toString();
                    if (s.startsWith("[") && s.endsWith("]"))
                        houseTags.add(s.substring(1, s.length() - 1));
                    else if (!extra.contains(s))
                        extra.add(s);
                }
            }
            m.put("huayao", huayao);
            m.put("shensha", extra);
            m.put("houseTags", houseTags);
        }
        return m;
    }

    private static String planetKey(int idx) {
        switch (idx) {
        case 0:
            return "sun";
        case 1:
            return "moon";
        case 2:
            return "venus";
        case 3:
            return "jupiter";
        case 4:
            return "mercury";
        case 5:
            return "mars";
        case 6:
            return "saturn";
        case 10:
            return "ketu";
        case 11:
            return "rahu";
        case 12:
            return "ziqi";
        case 13:
            return "yuebei";
        case 14:
            return "fortune";
        case 15:
            return "asc";
        case 16:
            return "mc";
        default:
            return "p" + idx;
        }
    }

    private static void parseHouseDesc(String desc, Map<String, Object> hm) {
        if (desc == null || desc.isEmpty())
            return;
        int l = desc.indexOf('(');
        int r = desc.indexOf(')');
        int c = desc.indexOf(':', r + 1);
        if (l >= 0 && r > l && c > r) {
            String inside = desc.substring(l + 1, r);
            String[] parts = inside.split(",");
            if (parts.length >= 2) {
                hm.put("purity", parts[0].trim());
                hm.put("ruler", parts[1].trim());
            } else {
                hm.put("ruler", parts[0].trim());
            }
            hm.put("strength", desc.substring(c + 1).split("\\s+")[0].trim()
                    .replaceAll("[。，,].*$", ""));
        }
    }

    private static List<String> extractShenshaNames(Object value,
            List<String> allowed) {
        List<String> out = new ArrayList<>();
        if (value == null)
            return out;
        List<String> raw = new ArrayList<>();
        if (value instanceof Object[]) {
            for (Object o : (Object[]) value)
                raw.add(o == null ? null : o.toString());
        } else if (value instanceof List) {
            for (Object o : (List<?>) value)
                raw.add(o == null ? null : o.toString());
        }
        int count = raw.size();
        if (value instanceof Object[] && count > 0 && count % 2 == 0)
            count = count / 2;
        for (int i = 0; i < count; i++) {
            String s = raw.get(i);
            if (s == null || s.isEmpty())
                continue;
            if (allowed != null && !allowed.isEmpty()
                    && !allowed.contains(s))
                continue;
            if (!out.contains(s))
                out.add(s);
        }
        return out;
    }

    private static List<String> toStringList(Object o) {
        List<String> out = new ArrayList<>();
        if (o instanceof List) {
            for (Object x : (List<?>) o)
                out.add(x == null ? "" : x.toString());
        } else if (o instanceof Object[]) {
            for (Object x : (Object[]) o)
                out.add(x == null ? "" : x.toString());
        }
        return out;
    }
}
