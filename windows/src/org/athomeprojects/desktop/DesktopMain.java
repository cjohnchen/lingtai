package org.athomeprojects.desktop;

import org.athomeprojects.android.ChartEngine;

import javax.imageio.ImageIO;
import javax.swing.JOptionPane;
import java.awt.Desktop;
import java.awt.GraphicsEnvironment;
import java.awt.Image;
import java.awt.MenuItem;
import java.awt.PopupMenu;
import java.awt.SystemTray;
import java.awt.TrayIcon;
import java.io.BufferedReader;
import java.io.File;
import java.io.FileOutputStream;
import java.io.IOException;
import java.io.InputStream;
import java.io.InputStreamReader;
import java.net.HttpURLConnection;
import java.net.InetAddress;
import java.net.InetSocketAddress;
import java.net.ServerSocket;
import java.net.URI;
import java.net.URL;
import java.nio.channels.FileChannel;
import java.nio.channels.FileLock;
import java.nio.charset.StandardCharsets;
import java.nio.file.Files;
import java.nio.file.StandardOpenOption;
import java.text.SimpleDateFormat;
import java.util.Date;
import java.util.Locale;
import java.util.concurrent.CountDownLatch;
import java.util.concurrent.atomic.AtomicBoolean;

/**
 * 星海琼林 Windows 桌面版入口：启动本地 HTTP 服务（复用 Android 版同一前端与
 * 排盘引擎），用系统默认浏览器打开界面，并在系统托盘提供打开/退出菜单。
 */
public final class DesktopMain {
    public static final String APP_NAME = "星海琼林";
    public static final String VERSION = "1.15.0";
    public static final int DEFAULT_PORT = 17654;
    private static final int MAX_PORT_TRIES = 11;

    private static final Object LOG_LOCK = new Object();
    private static File logFile;
    private static File stateDir;

    private static TrayIcon trayIcon;
    private static FileChannel lockChannel;
    private static FileLock instanceLock;

    private DesktopMain() {
    }

    public static void main(final String[] args) {
        int code = 0;
        try {
            code = run(args);
        } catch (Throwable t) {
            log(LOG_LOCK, "启动失败: " + stackTrace(t));
            showErrorDialog("启动失败：" + messageOf(t)
                    + "\n\n日志：" + (logFile == null ? "(无)" : logFile.getAbsolutePath()));
            code = 1;
        }
        if (code != 0 || "true".equals(System.getProperty("xinghai.exitOnReturn")))
            System.exit(code);
    }

    private static int run(String[] args) throws Exception {
        Locale.setDefault(Locale.SIMPLIFIED_CHINESE);
        boolean openBrowser = true;
        boolean noTray = false;
        int basePort = DEFAULT_PORT;
        for (int i = 0; i < args.length; i++) {
            String a = args[i];
            if ("--no-browser".equals(a)) {
                openBrowser = false;
            } else if ("--no-tray".equals(a)) {
                noTray = true;
            } else if ("--port".equals(a) && i + 1 < args.length) {
                basePort = Integer.parseInt(args[++i]);
            } else if ("--version".equals(a)) {
                System.out.println(APP_NAME + " " + VERSION);
                return 0;
            } else if ("--help".equals(a) || "-h".equals(a)) {
                System.out.println(APP_NAME + " " + VERSION + " Windows 版");
                System.out.println("用法：XinghaiQionglin.exe [--port 17654] [--no-browser] [--no-tray]");
                return 0;
            }
        }
        initLogging();
        log(LOG_LOCK, "启动 " + APP_NAME + " " + VERSION + "（Java "
                + System.getProperty("java.version") + "，"
                + System.getProperty("os.name") + " "
                + System.getProperty("os.arch") + "）");

        final File home = resolveHome();
        log(LOG_LOCK, "程序目录：" + home.getAbsolutePath());
        File webDir = new File(home, "web");
        File dataDir = new File(home, "data");
        if (!new File(webDir, "app.html").isFile()
                || !new File(dataDir, "cities.prop").isFile()) {
            throw new IllegalStateException("程序文件不完整，缺少 web/app.html 或 data/cities.prop："
                    + home.getAbsolutePath());
        }

        stateDir = resolveStateDir();
        if (!stateDir.isDirectory() && !stateDir.mkdirs())
            log(LOG_LOCK, "无法创建状态目录：" + stateDir);

        // 单实例：已有实例在运行时直接打开浏览器。
        if (!acquireInstanceLock()) {
            int existing = waitForExistingPort(basePort);
            String url = "http://127.0.0.1:" + existing + "/app.html";
            log(LOG_LOCK, "已有实例在运行，打开 " + url);
            if (openBrowser)
                openBrowser(url);
            return 0;
        }
        if (openBrowser && probeHealth(basePort)) {
            String url = "http://127.0.0.1:" + basePort + "/app.html";
            log(LOG_LOCK, "端口已有星海琼林实例，打开 " + url);
            releaseInstanceLock();
            openBrowser(url);
            return 0;
        }

        long t0 = System.currentTimeMillis();
        ChartEngine engine = new ChartEngine();
        engine.init(dataDir.getAbsolutePath());
        log(LOG_LOCK, "排盘引擎初始化完成（" + (System.currentTimeMillis() - t0) + " ms）");

        final AtomicBoolean exiting = new AtomicBoolean(false);
        final WebServer[] serverRef = new WebServer[1];
        final Runnable shutdown = new Runnable() {
            @Override
            public void run() {
                if (!exiting.compareAndSet(false, true))
                    return;
                log(LOG_LOCK, "正在退出…");
                try {
                    if (serverRef[0] != null)
                        serverRef[0].stop();
                } catch (Throwable t) {
                    log(LOG_LOCK, "停止服务失败：" + t);
                }
                removePortFile();
                removeTray();
                releaseInstanceLock();
                log(LOG_LOCK, "已退出");
                System.exit(0);
            }
        };

        WebServer server = null;
        int port = -1;
        for (int i = 0; i < MAX_PORT_TRIES; i++) {
            int p = basePort + i;
            if (i > 0 && probeHealth(p)) {
                String url = "http://127.0.0.1:" + p + "/app.html";
                log(LOG_LOCK, "发现已有实例端口 " + p + "，打开 " + url);
                releaseInstanceLock();
                if (openBrowser)
                    openBrowser(url);
                return 0;
            }
            if (!isPortFree(p))
                continue;
            WebServer candidate = new WebServer(webDir, engine, VERSION,
                    shutdown, LOG_LOCK);
            try {
                candidate.start(p);
                server = candidate;
                port = p;
                break;
            } catch (IOException e) {
                log(LOG_LOCK, "端口 " + p + " 启动失败：" + e);
            }
        }
        if (server == null) {
            releaseInstanceLock();
            throw new IllegalStateException("无法绑定本地端口（" + basePort + "–"
                    + (basePort + MAX_PORT_TRIES - 1) + "）");
        }
        serverRef[0] = server;
        writePortFile(port);
        final String url = "http://127.0.0.1:" + port + "/app.html";
        log(LOG_LOCK, "服务已启动：" + url);

        if (!noTray)
            setupTray(url, shutdown);
        if (openBrowser)
            openBrowser(url);
        else
            System.out.println("星海琼林已启动：" + url);

        // 非守护 HTTP/托盘线程保持进程；主线程等待退出。
        new CountDownLatch(1).await();
        return 0;
    }

    // ---------- 路径与状态 ----------

    private static File resolveHome() {
        String prop = System.getProperty("xinghai.home");
        if (prop != null && !prop.trim().isEmpty()) {
            File f = new File(prop).getAbsoluteFile();
            if (isAppHome(f))
                return f;
        }
        try {
            File f = new File(DesktopMain.class.getProtectionDomain()
                    .getCodeSource().getLocation().toURI());
            if (f.isFile())
                f = f.getParentFile();
            if (f != null && f.getName().equals("app"))
                f = f.getParentFile();
            if (f != null && isAppHome(f))
                return f;
        } catch (Throwable ignored) {
        }
        File cwd = new File(System.getProperty("user.dir", ".")).getAbsoluteFile();
        if (isAppHome(cwd))
            return cwd;
        return cwd;
    }

    private static boolean isAppHome(File dir) {
        return new File(dir, "web/app.html").isFile()
                && new File(dir, "data/cities.prop").isFile();
    }

    private static File resolveStateDir() {
        String local = System.getenv("LOCALAPPDATA");
        File base;
        if (local != null && !local.trim().isEmpty())
            base = new File(local, "XinghaiQionglin");
        else
            base = new File(System.getProperty("user.home", "."), ".xinghai-qionglin");
        return new File(base, "state");
    }

    private static void initLogging() {
        try {
            String dir = System.getProperty("xinghai.logdir");
            File base = dir != null && !dir.trim().isEmpty()
                    ? new File(dir)
                    : (System.getenv("LOCALAPPDATA") != null
                            && !System.getenv("LOCALAPPDATA").trim().isEmpty()
                                    ? new File(System.getenv("LOCALAPPDATA"), "XinghaiQionglin")
                                    : new File(System.getProperty("user.home", "."),
                                            ".xinghai-qionglin"));
            File logDir = new File(base, "logs");
            if (!logDir.isDirectory())
                logDir.mkdirs();
            logFile = new File(logDir, "desktop.log");
            if (logFile.isFile() && logFile.length() > 4L * 1024 * 1024) {
                File old = new File(logDir, "desktop.old.log");
                if (old.exists())
                    old.delete();
                logFile.renameTo(old);
                logFile = new File(logDir, "desktop.log");
            }
        } catch (Throwable t) {
            logFile = null;
        }
    }

    public static void log(Object lock, String msg) {
        String ts = new SimpleDateFormat("yyyy-MM-dd HH:mm:ss", Locale.ROOT)
                .format(new Date());
        String line = "[" + ts + "] " + msg;
        synchronized (LOG_LOCK) {
            try {
                System.out.println(line);
            } catch (Throwable ignored) {
            }
            if (logFile != null) {
                try (FileOutputStream out = new FileOutputStream(logFile, true)) {
                    out.write((line + "\n").getBytes(StandardCharsets.UTF_8));
                } catch (Throwable ignored) {
                }
            }
        }
    }

    private static void writePortFile(int port) {
        try {
            if (stateDir != null && stateDir.isDirectory())
                Files.write(new File(stateDir, "port.txt").toPath(),
                        String.valueOf(port).getBytes(StandardCharsets.UTF_8));
        } catch (Throwable ignored) {
        }
    }

    private static void removePortFile() {
        try {
            if (stateDir != null)
                new File(stateDir, "port.txt").delete();
        } catch (Throwable ignored) {
        }
    }

    // ---------- 单实例锁 ----------

    private static boolean acquireInstanceLock() {
        try {
            if (stateDir == null || !stateDir.isDirectory())
                return true;
            lockChannel = FileChannel.open(new File(stateDir, "instance.lock").toPath(),
                    StandardOpenOption.CREATE, StandardOpenOption.WRITE);
            try {
                instanceLock = lockChannel.tryLock();
            } catch (Throwable t) {
                instanceLock = null;
            }
            if (instanceLock == null) {
                lockChannel.close();
                lockChannel = null;
                return false;
            }
            return true;
        } catch (Throwable t) {
            log(LOG_LOCK, "无法创建实例锁：" + t);
            return true;
        }
    }

    private static void releaseInstanceLock() {
        try {
            if (instanceLock != null) {
                instanceLock.release();
                instanceLock = null;
            }
            if (lockChannel != null) {
                lockChannel.close();
                lockChannel = null;
            }
        } catch (Throwable ignored) {
        }
    }

    private static int waitForExistingPort(int basePort) {
        for (int attempt = 0; attempt < 40; attempt++) {
            int fromFile = readPortFile();
            if (fromFile > 0 && probeHealth(fromFile))
                return fromFile;
            for (int i = 0; i < MAX_PORT_TRIES; i++) {
                if (probeHealth(basePort + i))
                    return basePort + i;
            }
            try {
                Thread.sleep(250);
            } catch (InterruptedException ignored) {
                break;
            }
        }
        return basePort;
    }

    private static int readPortFile() {
        try {
            if (stateDir == null)
                return -1;
            File f = new File(stateDir, "port.txt");
            if (!f.isFile())
                return -1;
            String s = new String(Files.readAllBytes(f.toPath()),
                    StandardCharsets.UTF_8).trim();
            return Integer.parseInt(s);
        } catch (Throwable t) {
            return -1;
        }
    }

    private static boolean isPortFree(int port) {
        try (ServerSocket s = new ServerSocket()) {
            s.setReuseAddress(false);
            s.bind(new InetSocketAddress(InetAddress.getByName("127.0.0.1"), port));
            return true;
        } catch (IOException e) {
            return false;
        }
    }

    private static boolean probeHealth(int port) {
        HttpURLConnection conn = null;
        try {
            URL u = new URL("http://127.0.0.1:" + port + "/api/health");
            conn = (HttpURLConnection) u.openConnection();
            conn.setConnectTimeout(400);
            conn.setReadTimeout(800);
            conn.setRequestMethod("GET");
            if (conn.getResponseCode() != 200)
                return false;
            StringBuilder sb = new StringBuilder();
            try (BufferedReader br = new BufferedReader(new InputStreamReader(
                    conn.getInputStream(), StandardCharsets.UTF_8))) {
                char[] buf = new char[512];
                int n;
                while ((n = br.read(buf)) > 0 && sb.length() < 2048)
                    sb.append(buf, 0, n);
            }
            return sb.toString().contains("\"app\":\"xinghai-qionglin\"");
        } catch (Throwable t) {
            return false;
        } finally {
            if (conn != null)
                conn.disconnect();
        }
    }

    // ---------- 托盘与浏览器 ----------

    private static void setupTray(final String url, final Runnable shutdown) {
        try {
            if (!SystemTray.isSupported()) {
                log(LOG_LOCK, "系统托盘不可用");
                return;
            }
            Image img = null;
            try (InputStream in = DesktopMain.class.getResourceAsStream(
                    "/xinghai-icon.png")) {
                if (in != null)
                    img = ImageIO.read(in);
            } catch (Throwable t) {
                log(LOG_LOCK, "加载托盘图标失败：" + t);
            }
            if (img == null) {
                log(LOG_LOCK, "缺少托盘图标资源");
                return;
            }
            PopupMenu menu = new PopupMenu();
            MenuItem open = new MenuItem("打开星海琼林");
            open.addActionListener(e -> openBrowserAsync(url));
            MenuItem exitItem = new MenuItem("退出");
            exitItem.addActionListener(e -> new Thread(shutdown, "xinghai-tray-exit").start());
            menu.add(open);
            menu.addSeparator();
            menu.add(exitItem);
            trayIcon = new TrayIcon(img, APP_NAME + " " + VERSION + "（点击打开）", menu);
            trayIcon.setImageAutoSize(true);
            trayIcon.addActionListener(e -> openBrowserAsync(url));
            SystemTray.getSystemTray().add(trayIcon);
            log(LOG_LOCK, "系统托盘已启用");
        } catch (Throwable t) {
            log(LOG_LOCK, "系统托盘初始化失败：" + t);
        }
    }

    private static void removeTray() {
        try {
            if (trayIcon != null) {
                SystemTray.getSystemTray().remove(trayIcon);
                trayIcon = null;
            }
        } catch (Throwable ignored) {
        }
    }

    private static void openBrowserAsync(final String url) {
        Thread t = new Thread(new Runnable() {
            @Override
            public void run() {
                openBrowser(url);
            }
        }, "xinghai-open-browser");
        t.setDaemon(true);
        t.start();
    }

    private static void openBrowser(String url) {
        try {
            if (Desktop.isDesktopSupported()
                    && Desktop.getDesktop().isSupported(Desktop.Action.BROWSE)) {
                Desktop.getDesktop().browse(URI.create(url));
                return;
            }
        } catch (Throwable t) {
            log(LOG_LOCK, "Desktop.browse 失败：" + t);
        }
        try {
            String os = System.getProperty("os.name", "").toLowerCase(Locale.ROOT);
            if (os.contains("win")) {
                new ProcessBuilder("rundll32", "url.dll,FileProtocolHandler", url).start();
            } else if (os.contains("mac")) {
                new ProcessBuilder("open", url).start();
            } else {
                new ProcessBuilder("xdg-open", url).start();
            }
        } catch (Throwable t) {
            log(LOG_LOCK, "打开浏览器失败：" + t);
            showErrorDialog("请在浏览器中打开：\n" + url);
        }
    }

    private static void showErrorDialog(String msg) {
        try {
            if (GraphicsEnvironment.isHeadless()) {
                System.err.println(msg);
                return;
            }
            JOptionPane.showMessageDialog(null, msg, APP_NAME,
                    JOptionPane.ERROR_MESSAGE);
        } catch (Throwable t) {
            System.err.println(msg);
        }
    }

    private static String messageOf(Throwable t) {
        String m = t.getMessage();
        if (m == null || m.trim().isEmpty())
            m = t.getClass().getSimpleName();
        return m;
    }

    private static String stackTrace(Throwable t) {
        java.io.StringWriter sw = new java.io.StringWriter();
        t.printStackTrace(new java.io.PrintWriter(sw));
        return sw.toString();
    }
}
