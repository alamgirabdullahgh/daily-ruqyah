package com.dailyruqyah.app;

import com.getcapacitor.JSObject;
import com.getcapacitor.Plugin;
import com.getcapacitor.PluginCall;
import com.getcapacitor.PluginMethod;
import com.getcapacitor.annotation.CapacitorPlugin;

import java.io.File;
import java.io.FileOutputStream;
import java.io.InputStream;
import java.net.HttpURLConnection;
import java.net.URL;

// যেকোনো ওয়েব/Google Drive লিংক থেকে PDF নামানো (ওয়েবভিউয়ের CORS বাধা এড়াতে নেটিভে)। PDF থেকে নোট (OCR) এটা ব্যবহার করে।
@CapacitorPlugin(name = "PdfFetch")
public class PdfFetchPlugin extends Plugin {
    @PluginMethod
    public void fetch(final PluginCall call) {
        final String u = call.getString("url", "");
        if (u == null || u.isEmpty()) { call.reject("লিংক নেই"); return; }
        new Thread(new Runnable() {
            @Override public void run() {
                HttpURLConnection c = null;
                try {
                    String cur = u;
                    for (int hop = 0; hop < 8; hop++) {
                        c = (HttpURLConnection) new URL(cur).openConnection();
                        c.setInstanceFollowRedirects(false);
                        c.setConnectTimeout(20000);
                        c.setReadTimeout(60000);
                        c.setRequestProperty("User-Agent", "Mozilla/5.0 (Linux; Android 12) AppleWebKit/537.36 Chrome/120 Mobile Safari/537.36");
                        int code = c.getResponseCode();
                        if (code >= 300 && code < 400) {
                            String loc = c.getHeaderField("Location");
                            if (loc == null) break;
                            cur = new URL(new URL(cur), loc).toString();
                            c.disconnect();
                            continue;
                        }
                        if (code != 200) { call.reject("সার্ভার জবাব: " + code); return; }
                        break;
                    }
                    String type = c.getContentType();
                    String cd = c.getHeaderField("Content-Disposition");
                    File f = new File(getContext().getCacheDir(), "ocr-src.pdf");
                    long n = 0;
                    InputStream in = c.getInputStream();
                    FileOutputStream out = new FileOutputStream(f);
                    byte[] b = new byte[65536];
                    int r;
                    while ((r = in.read(b)) > 0) { out.write(b, 0, r); n += r; }
                    out.close(); in.close();
                    JSObject o = new JSObject();
                    o.put("path", f.getAbsolutePath());
                    o.put("size", n);
                    o.put("type", type == null ? "" : type);
                    o.put("disposition", cd == null ? "" : cd);
                    o.put("url", cur);
                    call.resolve(o);
                } catch (Exception e) {
                    call.reject(String.valueOf(e.getMessage()));
                } finally {
                    if (c != null) c.disconnect();
                }
            }
        }).start();
    }
}
