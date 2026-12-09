package ai.muse.numberquest.twa;

import android.app.Activity;
import android.app.PendingIntent;
import android.content.Intent;
import android.content.pm.PackageInstaller;
import android.net.Uri;
import android.os.Build;
import android.provider.Settings;
import android.webkit.JavascriptInterface;
import android.webkit.WebView;

import org.json.JSONObject;

import java.io.IOException;
import java.io.InputStream;
import java.io.OutputStream;
import java.net.HttpURLConnection;
import java.net.URL;

/**
 * In-app updates from this project's GitHub Releases. Android itself refuses
 * an APK that is not signed with the same key as the installed app.
 */
public class Updater {
    static final String ACTION_STATUS = "ai.muse.numberquest.UPDATE_STATUS";
    private static final String RELEASES =
            "https://github.com/muhammadanas702/Number-Quest/releases/";

    private final Activity activity;
    private final WebView web;
    private volatile String apkUrl;
    private volatile boolean busy;

    Updater(Activity activity, WebView web) {
        this.activity = activity;
        this.web = web;
    }

    /**
     * manual = the player pressed "Check for updates", so always answer.
     * Reads the redirect of github.com/.../releases/latest, which needs no API
     * call (so no rate limit) and works wherever github.com itself works.
     */
    @JavascriptInterface
    public void check(boolean manual) {
        new Thread(() -> {
            try {
                HttpURLConnection c = open(RELEASES + "latest");
                c.setInstanceFollowRedirects(false);
                int code = c.getResponseCode();
                String loc = c.getHeaderField("Location");
                if (code < 300 || code > 399 || loc == null) throw new IOException("HTTP " + code);
                int at = loc.lastIndexOf("/tag/");
                if (at < 0) {                       // no release published yet
                    if (manual) js("nqUpdateStatus", "You have the latest version");
                    return;
                }
                String tag = java.net.URLDecoder.decode(loc.substring(at + 5), "UTF-8");
                if (!tag.matches("v?\\d+(\\.\\d+)*")) throw new IOException("Bad tag");
                String latest = tag.replaceFirst("^v", "");
                String current = activity.getPackageManager()
                        .getPackageInfo(activity.getPackageName(), 0).versionName;
                if (newer(latest, current)) {
                    apkUrl = RELEASES + "download/" + tag + "/number-quest.apk";
                    js("nqUpdate", latest);
                } else if (manual) {
                    js("nqUpdateStatus", "You have the latest version");
                }
            } catch (Exception e) {
                if (manual) js("nqUpdateStatus",
                        "Could not check (" + e.getClass().getSimpleName() + ": " + e.getMessage() + ")");
            }
        }).start();
    }

    @JavascriptInterface
    public void install() {
        if (apkUrl == null || busy) return;
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.O
                && !activity.getPackageManager().canRequestPackageInstalls()) {
            js("nqUpdateStatus", "Allow installs for Number Quest, then tap Update again");
            activity.startActivity(new Intent(Settings.ACTION_MANAGE_UNKNOWN_APP_SOURCES,
                    Uri.parse("package:" + activity.getPackageName())));
            return;
        }
        busy = true;
        new Thread(this::downloadAndInstall).start();
    }

    private void downloadAndInstall() {
        PackageInstaller installer = activity.getPackageManager().getPackageInstaller();
        int id = -1;
        try {
            HttpURLConnection c = open(apkUrl);
            if (c.getResponseCode() != 200) throw new IOException("HTTP " + c.getResponseCode());
            long total = c.getContentLength();
            id = installer.createSession(new PackageInstaller.SessionParams(
                    PackageInstaller.SessionParams.MODE_FULL_INSTALL));
            try (PackageInstaller.Session session = installer.openSession(id)) {
                try (InputStream in = c.getInputStream();
                     OutputStream out = session.openWrite("update.apk", 0, -1)) {
                    byte[] buf = new byte[32768];
                    long done = 0;
                    int last = -1;
                    for (int n; (n = in.read(buf)) > 0; ) {
                        out.write(buf, 0, n);
                        done += n;
                        int pct = total > 0 ? (int) (done * 100 / total) : 0;
                        if (pct != last) js("nqUpdateStatus", "Downloading " + (last = pct) + "%");
                    }
                    if (total > 0 && done != total) throw new IOException("Download incomplete");
                    session.fsync(out);
                }
                Intent status = new Intent(activity, MainActivity.class).setAction(ACTION_STATUS);
                int flags = PendingIntent.FLAG_UPDATE_CURRENT;
                if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.S) flags |= PendingIntent.FLAG_MUTABLE;
                session.commit(PendingIntent.getActivity(activity, id, status, flags).getIntentSender());
            }
        } catch (Exception e) {
            if (id >= 0) {
                try { installer.abandonSession(id); } catch (Exception ignored) { }
            }
            js("nqUpdateStatus", "Update failed. Check your internet and try again");
        } finally {
            busy = false;
        }
    }

    /** Result of the install session, delivered to MainActivity. */
    @SuppressWarnings("deprecation")
    void onStatus(Intent intent) {
        int status = intent.getIntExtra(PackageInstaller.EXTRA_STATUS, PackageInstaller.STATUS_FAILURE);
        if (status == PackageInstaller.STATUS_PENDING_USER_ACTION) {
            Intent confirm = intent.getParcelableExtra(Intent.EXTRA_INTENT);
            if (confirm != null) activity.startActivity(confirm);
        } else if (status != PackageInstaller.STATUS_SUCCESS) {
            js("nqUpdateStatus", "Update was not installed");
        }
    }

    private static HttpURLConnection open(String url) throws IOException {
        HttpURLConnection c = (HttpURLConnection) new URL(url).openConnection();
        c.setConnectTimeout(10000);
        c.setReadTimeout(20000);
        c.setRequestProperty("User-Agent", "NumberQuest");
        return c;
    }

    static boolean newer(String a, String b) {
        String[] x = a.split("\\."), y = b.split("\\.");
        for (int i = 0; i < Math.max(x.length, y.length); i++) {
            int m = i < x.length ? Integer.parseInt(x[i]) : 0;
            int n = i < y.length ? Integer.parseInt(y[i]) : 0;
            if (m != n) return m > n;
        }
        return false;
    }

    private void js(String fn, String arg) {
        activity.runOnUiThread(() -> web.evaluateJavascript(
                "window." + fn + " && window." + fn + "(" + JSONObject.quote(arg) + ")", null));
    }
}
