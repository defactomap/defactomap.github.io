package com.defactomap.app;

import android.app.Activity;
import android.content.ActivityNotFoundException;
import android.content.Intent;
import android.graphics.Color;
import android.net.Uri;
import android.os.Build;
import android.os.Bundle;
import android.view.WindowInsets;
import android.webkit.WebResourceError;
import android.webkit.WebResourceRequest;
import android.webkit.WebResourceResponse;
import android.webkit.WebSettings;
import android.webkit.WebView;
import android.webkit.WebViewClient;
import android.widget.FrameLayout;
import java.io.ByteArrayInputStream;
import java.io.IOException;
import java.util.Map;

public class MainActivity extends Activity {
    // Dominio ficticio: todo lo que se le pide sale de los archivos incluidos en la app
    private static final String HOST = "defactomap.invalid";
    // Web publicada: con conexión se abre esta, así la app está siempre al día sin reinstalarla
    private static final String WEB = BuildConfig.WEB;
    private static final String WEB_HOST = WEB.isEmpty() ? "" : Uri.parse(WEB).getHost();
    private boolean sinRed = false;
    private static final Map<String, String> TIPOS = Map.of("html", "text/html", "js", "text/javascript", "css", "text/css", "json", "application/json", "woff2", "font/woff2", "woff", "font/woff");
    private WebView web;

    @Override
    protected void onCreate(Bundle estado) {
        super.onCreate(estado);
        web = new WebView(this);
        web.setBackgroundColor(Color.rgb(35, 41, 43));
        FrameLayout marco = new FrameLayout(this);
        marco.addView(web);
        if (Build.VERSION.SDK_INT >= 35) {
            marco.setOnApplyWindowInsetsListener((v, i) -> {
                android.graphics.Insets b = i.getInsets(WindowInsets.Type.systemBars() | WindowInsets.Type.displayCutout() | WindowInsets.Type.ime());
                v.setPadding(b.left, b.top, b.right, b.bottom);
                return WindowInsets.CONSUMED;
            });
        }
        setContentView(marco);

        WebSettings s = web.getSettings();
        s.setJavaScriptEnabled(true);
        s.setDomStorageEnabled(true);
        s.setAllowFileAccess(false);
        s.setAllowContentAccess(false);
        web.setWebViewClient(new WebViewClient() {
            @Override
            public WebResourceResponse shouldInterceptRequest(WebView v, WebResourceRequest r) {
                return HOST.equals(r.getUrl().getHost()) ? local(r.getUrl()) : null;
            }

            @Override
            public boolean shouldOverrideUrlLoading(WebView v, WebResourceRequest r) {
                if (HOST.equals(r.getUrl().getHost()) || WEB_HOST.equals(r.getUrl().getHost())) return false;
                if ("https".equals(r.getUrl().getScheme())) {
                    try { startActivity(new Intent(Intent.ACTION_VIEW, r.getUrl())); } catch (ActivityNotFoundException e) { /* sin navegador */ }
                }
                return true;
            }

            // Sin conexión, se abre la copia incluida en la app
            @Override
            public void onReceivedError(WebView v, WebResourceRequest r, WebResourceError e) {
                if (r.isForMainFrame() && !sinRed && WEB_HOST.equals(r.getUrl().getHost())) {
                    sinRed = true;
                    v.loadUrl("https://" + HOST + "/index.html" + (r.getUrl().getFragment() == null ? "" : "#" + r.getUrl().getFragment()));
                }
            }
        });
        if (estado == null || web.restoreState(estado) == null) web.loadUrl(WEB.isEmpty() ? "https://" + HOST + "/index.html" : WEB);
    }

    private WebResourceResponse local(Uri u) {
        String ruta = u.getPath() == null || u.getPath().equals("/") ? "index.html" : u.getPath().substring(1);
        String tipo = TIPOS.getOrDefault(ruta.substring(ruta.lastIndexOf('.') + 1), "application/octet-stream");
        try {
            return new WebResourceResponse(tipo, tipo.startsWith("font/") ? null : "utf-8", getAssets().open(ruta));
        } catch (IOException e) {
            return new WebResourceResponse("text/plain", "utf-8", 404, "Not Found", null, new ByteArrayInputStream(new byte[0]));
        }
    }

    @Override
    protected void onSaveInstanceState(Bundle estado) {
        super.onSaveInstanceState(estado);
        web.saveState(estado);
    }

    // Atrás cierra la ficha o vuelve al país anterior; sin historial, sale de la app
    @Override
    public void onBackPressed() {
        if (web.canGoBack()) web.goBack();
        else super.onBackPressed();
    }

    @Override
    protected void onPause() { super.onPause(); web.onPause(); }

    @Override
    protected void onResume() { super.onResume(); web.onResume(); }

    @Override
    protected void onDestroy() { web.destroy(); super.onDestroy(); }
}
