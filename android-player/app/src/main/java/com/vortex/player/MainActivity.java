package com.vortex.player;

import android.app.Activity;
import android.content.ActivityNotFoundException;
import android.content.Intent;
import android.net.Uri;
import android.os.Build;
import android.os.Bundle;
import android.provider.Settings;
import android.webkit.CookieManager;
import android.webkit.JavascriptInterface;
import android.webkit.ValueCallback;
import android.webkit.WebChromeClient;
import android.webkit.WebSettings;
import android.webkit.WebView;
import android.webkit.WebViewClient;
import android.widget.Toast;

public class MainActivity extends Activity {
    private static final String APP_URL = "https://vortex-control-center.onrender.com/";
    private static final String BLOCK_STRIKE_PACKAGE = "com.shootergamesonline.blockstrike";
    private static final int OVERLAY_PERMISSION_REQUEST = 7101;
    private static final int FILE_CHOOSER_REQUEST = 7102;
    private WebView webView;
    private ValueCallback<Uri[]> fileCallback;
    private String pendingMatchId;
    private String pendingTelegramInitData = "";
        pendingSessionCookie = "";
    private String pendingSessionCookie = "";

    public final class VortexBridge {
        @JavascriptInterface
        public void openBlockStrike(String matchId, String telegramInitData) {
            runOnUiThread(() -> requestOverlayAndLaunch(
                String.valueOf(matchId == null ? "" : matchId),
                String.valueOf(telegramInitData == null ? "" : telegramInitData)
            ));
        }
    }

    @Override
    public void onCreate(Bundle state) {
        super.onCreate(state);
        getWindow().setStatusBarColor(0xFF15131F);
        getWindow().setNavigationBarColor(0xFF15131F);
        webView = new WebView(this);
        webView.setBackgroundColor(0xFF15131F);
        WebSettings settings = webView.getSettings();
        settings.setJavaScriptEnabled(true);
        settings.setDomStorageEnabled(true);
        settings.setLoadsImagesAutomatically(true);
        settings.setAllowFileAccess(false);
        settings.setJavaScriptCanOpenWindowsAutomatically(false);
        settings.setSupportMultipleWindows(false);
        CookieManager cookies = CookieManager.getInstance();
        cookies.setAcceptCookie(true);
        cookies.setAcceptThirdPartyCookies(webView, true);
        webView.addJavascriptInterface(new VortexBridge(), "VortexOverlayBridge");
        webView.setWebViewClient(new WebViewClient());
        webView.setWebChromeClient(new WebChromeClient() {
            @Override
            public boolean onShowFileChooser(WebView view, ValueCallback<Uri[]> callback, FileChooserParams params) {
                if (fileCallback != null) fileCallback.onReceiveValue(null);
                fileCallback = callback;
                try {
                    startActivityForResult(params.createIntent(), FILE_CHOOSER_REQUEST);
                    return true;
                } catch (ActivityNotFoundException error) {
                    fileCallback = null;
                    callback.onReceiveValue(null);
                    return false;
                }
            }
        });
        setContentView(webView);
        webView.loadUrl(APP_URL);
    }

    private void requestOverlayAndLaunch(String matchId, String telegramInitData) {
        if (matchId.isEmpty() || "undefined".equals(matchId) || "null".equals(matchId)) {
            Toast.makeText(this, "Не удалось определить матч.", Toast.LENGTH_SHORT).show();
            return;
        }
        pendingMatchId = matchId;
        pendingTelegramInitData = telegramInitData;
        CookieManager cookieManager = CookieManager.getInstance();
        cookieManager.flush();
        String apiCookie = cookieManager.getCookie("https://vortex-api-kyu4.onrender.com");
        pendingSessionCookie = apiCookie == null ? "" : apiCookie;
        if (Build.VERSION.SDK_INT >= 23 && !Settings.canDrawOverlays(this)) {
            Intent settings = new Intent(Settings.ACTION_MANAGE_OVERLAY_PERMISSION,
                Uri.parse("package:" + getPackageName()));
            startActivityForResult(settings, OVERLAY_PERMISSION_REQUEST);
            Toast.makeText(this, "Разреши VORTEX отображаться поверх других приложений.", Toast.LENGTH_LONG).show();
            return;
        }
        launchOverlayAndGame();
    }

    private void launchOverlayAndGame() {
        if (pendingMatchId == null) return;
        Intent service = new Intent(this, RoomOverlayService.class);
        service.setAction(RoomOverlayService.ACTION_SHOW);
        service.putExtra(RoomOverlayService.EXTRA_MATCH_ID, pendingMatchId);
        service.putExtra(RoomOverlayService.EXTRA_TELEGRAM_INIT_DATA, pendingTelegramInitData);
        service.putExtra(RoomOverlayService.EXTRA_SESSION_COOKIE, pendingSessionCookie);
        if (Build.VERSION.SDK_INT >= 26) startForegroundService(service);
        else startService(service);

        Intent game = getPackageManager().getLaunchIntentForPackage(BLOCK_STRIKE_PACKAGE);
        if (game == null) {
            try {
                startActivity(new Intent(Intent.ACTION_VIEW,
                    Uri.parse("https://play.google.com/store/apps/details?id=" + BLOCK_STRIKE_PACKAGE)));
            } catch (ActivityNotFoundException ignored) {
                Toast.makeText(this, "Block Strike не найден.", Toast.LENGTH_LONG).show();
            }
        } else {
            game.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK);
            startActivity(game);
        }
        pendingMatchId = null;
        pendingTelegramInitData = "";
    }

    @Override
    protected void onResume() {
        super.onResume();
        if (pendingMatchId != null && (Build.VERSION.SDK_INT < 23 || Settings.canDrawOverlays(this))) {
            launchOverlayAndGame();
        }
    }

    @Override
    protected void onActivityResult(int requestCode, int resultCode, Intent data) {
        super.onActivityResult(requestCode, resultCode, data);
        if (requestCode == OVERLAY_PERMISSION_REQUEST) {
            if (Build.VERSION.SDK_INT < 23 || Settings.canDrawOverlays(this)) launchOverlayAndGame();
            else Toast.makeText(this, "Без разрешения плавающая панель не сможет появиться поверх игры.", Toast.LENGTH_LONG).show();
        } else if (requestCode == FILE_CHOOSER_REQUEST && fileCallback != null) {
            Uri[] result = WebChromeClient.FileChooserParams.parseResult(resultCode, data);
            fileCallback.onReceiveValue(result);
            fileCallback = null;
        }
    }

    @Override
    public void onBackPressed() {
        if (webView != null && webView.canGoBack()) webView.goBack();
        else super.onBackPressed();
    }

    @Override
    protected void onDestroy() {
        if (fileCallback != null) fileCallback.onReceiveValue(null);
        if (webView != null) {
            webView.destroy();
            webView = null;
        }
        super.onDestroy();
    }
}
