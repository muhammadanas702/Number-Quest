package ai.muse.numberquest.twa;

import android.app.Activity;
import android.content.ContentResolver;
import android.content.ContentValues;
import android.content.Intent;
import android.provider.DocumentsContract;
import android.net.Uri;
import android.graphics.Rect;
import android.view.WindowInsets;
import android.os.Build;
import android.os.Bundle;
import android.os.Environment;
import android.provider.MediaStore;
import android.util.Base64;
import android.view.View;
import android.view.WindowManager;
import android.view.DisplayCutout;
import android.webkit.DownloadListener;
import android.webkit.JavascriptInterface;
import android.webkit.ValueCallback;
import android.webkit.WebChromeClient;
import android.webkit.WebResourceRequest;
import android.webkit.WebSettings;
import android.webkit.WebView;
import android.webkit.WebViewClient;
import android.widget.Toast;

import java.io.File;
import java.io.FileOutputStream;
import java.io.OutputStream;

/**
 * Number Quest — standalone wrapper.
 * Loads the game from files bundled inside the APK (android_asset/index.html).
 * No remote URL is ever loaded, so the app works offline and never shows
 * a browser address bar or muse.ai.
 */
public class MainActivity extends Activity {

    private WebView webView;
    private Updater updater;
    private int topInset;
    private int bottomInset;
    private int leftInset;
    private int rightInset;
    private int cameraStart;
    private int cameraEnd;
    private int visibleTop;
    private ValueCallback<Uri[]> fileChooserCallback;
    private static final int FILE_CHOOSER_REQUEST = 1001;

    @Override
    protected void onCreate(Bundle savedInstanceState) {
        super.onCreate(savedInstanceState);

        // Draw into the notch / camera area instead of leaving a black strip.
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.P) {
            WindowManager.LayoutParams lp = getWindow().getAttributes();
            lp.layoutInDisplayCutoutMode =
                    WindowManager.LayoutParams.LAYOUT_IN_DISPLAY_CUTOUT_MODE_SHORT_EDGES;
            getWindow().setAttributes(lp);
        }
        getWindow().getDecorView().setBackgroundColor(0xFF111854);
        hideSystemBars();

        webView = new WebView(this);
        setContentView(webView);
        webView.setBackgroundColor(0xFF111854);
        webView.setOnApplyWindowInsetsListener((v, insets) -> {
            readInsets(insets);
            applyInsets();
            return v.onApplyWindowInsets(insets);
        });

        WebSettings s = webView.getSettings();
        s.setJavaScriptEnabled(true);
        s.setUseWideViewPort(true);
        s.setLoadWithOverviewMode(false);
        s.setSupportZoom(false);
        s.setBuiltInZoomControls(false);
        s.setDisplayZoomControls(false);
        s.setTextZoom(100);                    // layout is sized by the page itself
        s.setDomStorageEnabled(true);          // localStorage / sessionStorage
        s.setDatabaseEnabled(true);
        s.setAllowFileAccess(true);
        s.setAllowContentAccess(true);
        s.setCacheMode(WebSettings.LOAD_DEFAULT);
        s.setMediaPlaybackRequiresUserGesture(false);

        // Bridge used to save the game's blob downloads (Save File) into Downloads.
        webView.addJavascriptInterface(new SaveBridge(), "AndroidSave");

        updater = new Updater(this, webView);
        webView.addJavascriptInterface(updater, "AndroidUpdate");

        webView.setWebViewClient(new WebViewClient() {
            @Override
            public void onPageFinished(WebView view, String url) {
                applyInsets();
                updater.check(false);
            }

            @Override
            public boolean shouldOverrideUrlLoading(WebView view, WebResourceRequest request) {
                String url = request.getUrl().toString();
                // Stay inside the app for local files; block any remote navigation.
                if (url.startsWith("file://") || url.startsWith("data:") || url.startsWith("blob:")) {
                    return false;
                }
                return true;
            }
        });

        webView.setWebChromeClient(new WebChromeClient() {
            @Override
            public boolean onShowFileChooser(WebView w, ValueCallback<Uri[]> filePathCallback,
                                             FileChooserParams params) {
                if (fileChooserCallback != null) fileChooserCallback.onReceiveValue(null);
                fileChooserCallback = filePathCallback;
                // Open the picker in the folder used last time (the Downloads folder the first time),
                // which is where Save Files are written.
                Intent intent = new Intent(Intent.ACTION_OPEN_DOCUMENT);
                intent.addCategory(Intent.CATEGORY_OPENABLE);
                intent.setType("*/*");
                if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.O) {
                    try {
                        String last = getSharedPreferences("nq", MODE_PRIVATE).getString("pickDir", null);
                        Uri start = last != null ? Uri.parse(last)
                                : DocumentsContract.buildDocumentUri(
                                        "com.android.externalstorage.documents", "primary:Download");
                        intent.putExtra(DocumentsContract.EXTRA_INITIAL_URI, start);
                    } catch (Exception ignored) { }
                }
                startActivityForResult(intent, FILE_CHOOSER_REQUEST);
                return true;
            }
        });

        webView.setDownloadListener(new DownloadListener() {
            @Override
            public void onDownloadStart(String url, String userAgent,
                                        String contentDisposition, String mimetype,
                                        long contentLength) {
                String fileName = parseFileName(contentDisposition);
                if (fileName == null) fileName = "number-quest-save.json";
                if (url.startsWith("blob:")) {
                    // WebView/DownloadManager cannot fetch blob: URLs directly.
                    // Read the blob in-page and hand the data to the Java bridge.
                    String js = "fetch('" + url + "').then(function(r){return r.blob();})"
                            + ".then(function(b){var fr=new FileReader();"
                            + "fr.onload=function(){AndroidSave.saveFile(fr.result,'"
                            + fileName.replace("'", "") + "');};"
                            + "fr.readAsDataURL(b);})"
                            + ".catch(function(e){AndroidSave.saveFailed(String(e));});";
                    webView.evaluateJavascript(js, null);
                } else {
                    Toast.makeText(MainActivity.this,
                            "Download not supported for: " + url, Toast.LENGTH_LONG).show();
                }
            }
        });

        // Always load: progress is kept in localStorage by the game itself.
        webView.loadUrl("file:///android_asset/index.html");
    }

    private static String parseFileName(String contentDisposition) {
        if (contentDisposition == null) return null;
        int i = contentDisposition.indexOf("filename=");
        if (i < 0) return null;
        String f = contentDisposition.substring(i + 9).trim();
        if (f.startsWith("\"") && f.endsWith("\"") && f.length() > 1) {
            f = f.substring(1, f.length() - 1);
        }
        return f.isEmpty() ? null : f;
    }

    @Override
    protected void onActivityResult(int requestCode, int resultCode, Intent data) {
        super.onActivityResult(requestCode, resultCode, data);
        if (requestCode == FILE_CHOOSER_REQUEST && fileChooserCallback != null) {
            Uri[] uris = null;
            if (resultCode == RESULT_OK && data != null && data.getData() != null) {
                uris = new Uri[]{data.getData()};
                // Remember this location so the next restore opens in the same folder.
                getSharedPreferences("nq", MODE_PRIVATE).edit()
                        .putString("pickDir", data.getData().toString()).apply();
            }
            fileChooserCallback.onReceiveValue(uris);
            fileChooserCallback = null;
        }
    }

    @Override
    public void onBackPressed() {
        webView.evaluateJavascript("window.nqBack ? window.nqBack() : false", handled -> {
            if (!"true".equals(handled)) finish();
        });
    }

    @Override
    protected void onNewIntent(Intent intent) {
        super.onNewIntent(intent);
        if (Updater.ACTION_STATUS.equals(intent.getAction())) updater.onStatus(intent);
    }

    @SuppressWarnings("deprecation")
    private void hideSystemBars() {
        getWindow().getDecorView().setSystemUiVisibility(
                View.SYSTEM_UI_FLAG_IMMERSIVE_STICKY
                        | View.SYSTEM_UI_FLAG_FULLSCREEN
                        | View.SYSTEM_UI_FLAG_HIDE_NAVIGATION
                        | View.SYSTEM_UI_FLAG_LAYOUT_STABLE
                        | View.SYSTEM_UI_FLAG_LAYOUT_FULLSCREEN
                        | View.SYSTEM_UI_FLAG_LAYOUT_HIDE_NAVIGATION);
    }

    /** The system brings its bars back after dialogs and app switches; hide them again. */
    @Override
    public void onWindowFocusChanged(boolean hasFocus) {
        super.onWindowFocusChanged(hasFocus);
        if (hasFocus) {
            hideSystemBars();
            if (webView != null) webView.requestApplyInsets();
        }
    }

    // All values cross the bridge in CSS pixels. The mandatory swipe region
    // can equal a full three-button bar even while immersive mode hides it.
    private void readInsets(WindowInsets insets) {
        float density = getResources().getDisplayMetrics().density;
        int top = 0, bottom = 0, left = 0, right = 0;
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.R) {
            android.graphics.Insets bars = insets.getInsets(WindowInsets.Type.systemBars());
            top = bars.top;
            bottom = bars.bottom;
            left = bars.left;
            right = bars.right;
        }
        visibleTop = (int) Math.ceil(top / density);
        cameraStart = cameraEnd = 0;
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.P) {
            DisplayCutout cut = insets.getDisplayCutout();
            if (cut != null) {
                top = Math.max(top, cut.getSafeInsetTop());
                bottom = Math.max(bottom, cut.getSafeInsetBottom());
                left = Math.max(left, cut.getSafeInsetLeft());
                right = Math.max(right, cut.getSafeInsetRight());
                for (Rect bounds : cut.getBoundingRects()) {
                    if (bounds.isEmpty() || bounds.top >= cut.getSafeInsetTop()) continue;
                    int start = (int) Math.floor(bounds.left / density);
                    cameraStart = cameraEnd == 0 ? start : Math.min(start, cameraStart);
                    cameraEnd = Math.max(cameraEnd, (int) Math.ceil(bounds.right / density));
                }
            }
        }
        topInset = (int) Math.ceil(top / density);
        bottomInset = (int) Math.ceil(bottom / density);
        leftInset = (int) Math.ceil(left / density);
        rightInset = (int) Math.ceil(right / density);
    }

    private void applyInsets() {
        webView.evaluateJavascript("window.nqInsets && window.nqInsets(" + topInset + ","
                + bottomInset + "," + leftInset + "," + rightInset + "," + cameraStart
                + "," + cameraEnd + "," + visibleTop + ")", null);
    }

    @Override
    protected void onPause() {
        super.onPause();
        if (webView != null) webView.onPause();
    }

    @Override
    protected void onResume() {
        super.onResume();
        if (webView != null) webView.onResume();
    }

    @Override
    protected void onDestroy() {
        if (webView != null) webView.destroy();
        super.onDestroy();
    }

    /** Local page actions. Haptic feedback respects the device preference. */
    public class SaveBridge {
        @JavascriptInterface
        public void keyTap() {
            runOnUiThread(() -> webView.performHapticFeedback(
                    android.view.HapticFeedbackConstants.KEYBOARD_TAP));
        }

        @JavascriptInterface
        public void saveFile(String dataUrl, String fileName) {
            runOnUiThread(() -> {
                try {
                    int comma = dataUrl.indexOf(',');
                    byte[] bytes = Base64.decode(dataUrl.substring(comma + 1), Base64.DEFAULT);
                    if (Build.VERSION.SDK_INT < Build.VERSION_CODES.Q) {
                        // MediaStore.Downloads does not exist before Android 10.
                        File file = new File(getExternalFilesDir(Environment.DIRECTORY_DOWNLOADS), fileName);
                        try (OutputStream out = new FileOutputStream(file)) {
                            out.write(bytes);
                        }
                        Toast.makeText(MainActivity.this,
                                "Saved to: " + file.getAbsolutePath(), Toast.LENGTH_LONG).show();
                        return;
                    }
                    ContentValues values = new ContentValues();
                    values.put(MediaStore.MediaColumns.DISPLAY_NAME, fileName);
                    values.put(MediaStore.MediaColumns.MIME_TYPE, "application/json");
                    values.put(MediaStore.MediaColumns.RELATIVE_PATH,
                            Environment.DIRECTORY_DOWNLOADS);
                    ContentResolver resolver = getContentResolver();
                    Uri uri = resolver.insert(
                            MediaStore.Downloads.EXTERNAL_CONTENT_URI, values);
                    if (uri == null) throw new IllegalStateException("Could not create file");
                    try (OutputStream out = resolver.openOutputStream(uri)) {
                        out.write(bytes);
                    }
                    Toast.makeText(MainActivity.this,
                            "Save file saved to Downloads: " + fileName,
                            Toast.LENGTH_LONG).show();
                } catch (Exception e) {
                    Toast.makeText(MainActivity.this,
                            "Save failed: " + e.getMessage(), Toast.LENGTH_LONG).show();
                }
            });
        }

        @JavascriptInterface
        public void saveFailed(String error) {
            runOnUiThread(() -> Toast.makeText(MainActivity.this,
                    "Save failed: " + error, Toast.LENGTH_LONG).show());
        }
    }
}
