package org.athomeprojects.desktop;

import org.eclipse.swt.SWT;
import org.eclipse.swt.browser.Browser;
import org.eclipse.swt.browser.WindowEvent;
import org.eclipse.swt.graphics.Image;
import org.eclipse.swt.graphics.Point;
import org.eclipse.swt.graphics.Rectangle;
import org.eclipse.swt.layout.FillLayout;
import org.eclipse.swt.widgets.Display;
import org.eclipse.swt.widgets.MessageBox;
import org.eclipse.swt.widgets.Shell;

import java.io.File;
import java.io.InputStream;

/**
 * 内嵌 WebView2 窗口（SWT Browser，SWT.EDGE）：不打开外部浏览器，
 * 直接显示本地服务的前端界面。
 */
final class DesktopWindow {
    private Display display;
    private Shell shell;
    private Browser browser;
    private Image icon;
    private String lastError = "";

    boolean open(final String url, final String version, final File webViewDir) {
        try {
            if (webViewDir != null) {
                if (!webViewDir.isDirectory())
                    webViewDir.mkdirs();
                System.setProperty("org.eclipse.swt.browser.EdgeDataDir",
                        webViewDir.getAbsolutePath());
            }
            display = new Display();
            shell = new Shell(display);
            shell.setText(DesktopMain.APP_NAME + " " + version);
            shell.setLayout(new FillLayout());
            try (InputStream in = DesktopWindow.class
                    .getResourceAsStream("/xinghai-icon.png")) {
                if (in != null) {
                    icon = new Image(display, in);
                    shell.setImage(icon);
                }
            } catch (Throwable t) {
                DesktopMain.log(DesktopWindow.class, "加载窗口图标失败：" + t);
            }
            try {
                browser = new Browser(shell, SWT.EDGE);
            } catch (Throwable t) {
                lastError = "无法启动内嵌窗口：需要 Microsoft Edge WebView2 运行时。\n"
                        + "Windows 11 通常已内置；若缺失请安装 WebView2 Runtime 后重试。\n"
                        + "详细信息：" + t.getMessage();
                showError(lastError);
                disposeQuietly();
                return false;
            }
            browser.addTitleListener(e -> {
                if (!shell.isDisposed() && e.title != null
                        && !e.title.trim().isEmpty())
                    shell.setText(e.title);
            });
            browser.addOpenWindowListener(this::openChildWindow);
            browser.setUrl(url);
            shell.setSize(1320, 900);
            center(shell);
            shell.open();
            browser.setFocus();
            return true;
        } catch (Throwable t) {
            lastError = t.getMessage() == null ? t.toString() : t.getMessage();
            showError("无法启动应用窗口：" + lastError);
            disposeQuietly();
            return false;
        }
    }

    void runLoop(Runnable onClosed) {
        try {
            while (shell != null && !shell.isDisposed()) {
                if (!display.readAndDispatch())
                    display.sleep();
            }
        } finally {
            disposeQuietly();
            if (onClosed != null)
                onClosed.run();
        }
    }

    void activate() {
        if (display == null || display.isDisposed())
            return;
        try {
            display.asyncExec(() -> {
                if (shell == null || shell.isDisposed())
                    return;
                if (shell.getMinimized())
                    shell.setMinimized(false);
                if (!shell.isVisible())
                    shell.setVisible(true);
                shell.forceActive();
            });
        } catch (Throwable ignored) {
        }
    }

    String getLastError() {
        return lastError == null ? "" : lastError;
    }

    private void openChildWindow(WindowEvent e) {
        try {
            Shell child = new Shell(display);
            child.setText(DesktopMain.APP_NAME);
            child.setLayout(new FillLayout());
            if (icon != null && !icon.isDisposed())
                child.setImage(icon);
            Browser childBrowser = new Browser(child, SWT.EDGE);
            childBrowser.addTitleListener(te -> {
                if (!child.isDisposed() && te.title != null
                        && !te.title.trim().isEmpty())
                    child.setText(te.title);
            });
            childBrowser.addCloseWindowListener(ce -> child.close());
            child.setSize(980, 720);
            child.open();
            e.browser = childBrowser;
        } catch (Throwable t) {
            DesktopMain.log(DesktopWindow.class, "无法打开子窗口：" + t);
        }
    }

    private void center(Shell s) {
        try {
            Rectangle area = display.getPrimaryMonitor().getClientArea();
            Point size = s.getSize();
            s.setLocation(area.x + Math.max(0, (area.width - size.x) / 2),
                    area.y + Math.max(0, (area.height - size.y) / 2));
        } catch (Throwable ignored) {
        }
    }

    private void showError(String msg) {
        try {
            if (shell != null && !shell.isDisposed()) {
                MessageBox box = new MessageBox(shell,
                        SWT.ICON_ERROR | SWT.OK);
                box.setText(DesktopMain.APP_NAME);
                box.setMessage(msg);
                box.open();
                return;
            }
        } catch (Throwable ignored) {
        }
        DesktopMain.showErrorDialog(msg);
    }

    private void disposeQuietly() {
        try {
            if (icon != null && !icon.isDisposed())
                icon.dispose();
        } catch (Throwable ignored) {
        }
        icon = null;
        try {
            if (display != null && !display.isDisposed())
                display.dispose();
        } catch (Throwable ignored) {
        }
        display = null;
        shell = null;
        browser = null;
    }
}
