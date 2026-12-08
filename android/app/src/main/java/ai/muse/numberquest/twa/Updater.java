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

import org.json.JSONArray;
import org.json.JSONObject;

import java.io.ByteArrayOutputStream;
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
    private static final String LATEST =
            "https://api.github.com/repos/muhammadanas702/Number-Quest/releases/latest";
    private static final String TRUSTED =
            "https://github.com/muhammadanas702/number-quest/releases/download/";

    private final Activity activity;
    private final WebView web;
    private volatile String apkUrl;
    private volatile boolean busy;

    Updater(Activity activity, WebView web) {
        this.activity = activity;
        this.web = web;
    }

    /** manual = the player pressed "Check for updates", so always answer. */
    @JavascriptInterface
    public void check(boolean manual) {
        new Thread(() -> {
            try {
                HttpURLConnection c = open(LATEST);
                if (c.getResponseCode() == 404) {
                    if (manual) js("nqUpdateStatus", "You have the latest version");
                    return;
                }
                if (c.getResponseCode() != 200) throw new IOException("HTTP " + c.getResponseCode());
                ByteArrayOutputStream body = new ByteArrayOutputStream();
                try (InputStream in = c.getInputStream()) {
                    byte[] buf = new byte[8192];
                    for (int n; (n = in.read(buf)) > 0; ) body.write(buf, 0, n);
                }
                JSONObject release = new JSONObject(body.toString("UTF-8"));
                String latest = release.getString("tag_name").replaceFirst("^v", "");
                String current = activity.getPackageManager()
                        .getPackageInfo(activity.getPackageName(), 0).versionName;
                String url = null;
                JSONArray assets = release.getJSONArray("assets");
                for (int i = 0; i < assets.length(); i++) {
                    String u = assets.getJSONObject(i).getString("browser_download_url");
                    if (u.endsWith(".apk") && u.toLowerCase(java.util.Locale.ROOT).startsWith(TRUSTED)) url = u;
                }
                if (url != null && newer(latest, current)) {
                    apkUrl = url;
                    js("nqUpdate", latest);
                } else if (manual) {
                    js("nqUpdateStatus", "You have the latest version");
                }
            } catch (Exception e) {
                if (manual) js("nqUpdateStatus", "Could not check. Are you online?");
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
