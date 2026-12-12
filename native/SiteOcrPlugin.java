package com.dailyruqyah.app;

import android.util.Base64;

import com.getcapacitor.JSObject;
import com.getcapacitor.Plugin;
import com.getcapacitor.PluginCall;
import com.getcapacitor.PluginMethod;
import com.getcapacitor.annotation.CapacitorPlugin;

import org.json.JSONObject;

import java.io.ByteArrayOutputStream;
import java.io.InputStream;
import java.io.OutputStream;
import java.net.CookieManager;
import java.net.HttpURLConnection;
import java.net.URI;
import java.net.URL;
import java.net.URLEncoder;
import java.util.List;
import java.util.Map;

// ঐচ্ছিক অনলাইন OCR: imagetotext.my-র নিজের ওয়েব-ধাপগুলো নেটিভে চালায় (ওয়েবভিউয়ের CORS এড়াতে)।
// ধাপ: ?op=upload (প্রি-সাইনড লিংক) → ক্লাউড স্টোরেজে PUT → ?op=create-task → ?op=status পোল।
// ⚠ ওটা ওদের ভেতরের ব্যবস্থা, বদলালে বন্ধ হতে পারে; তখন অ্যাপ ত্রুটি দেখিয়ে থামে। পৃষ্ঠার ছবি ওদের সার্ভারে যায়।
@CapacitorPlugin(name = "SiteOcr")
public class SiteOcrPlugin extends Plugin {
    private static final String BASE = "https://imagetotext.my";
    private static final String UA = "Mozilla/5.0 (Linux; Android 12) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120 Mobile Safari/537.36";
    private static final CookieManager CM = new CookieManager();

    private static HttpURLConnection open(String url, String method) throws Exception {
        HttpURLConnection c = (HttpURLConnection) new URL(url).openConnection();
        c.setRequestMethod(method);
        c.setConnectTimeout(20000);
        c.setReadTimeout(60000);
        c.setRequestProperty("User-Agent", UA);
        if (url.startsWith(BASE)) {
            c.setRequestProperty("Origin", BASE);
            c.setRequestProperty("Referer", BASE + "/");
            c.setRequestProperty("Accept", "application/json, text/plain, */*");
            Map<String, List<String>> ck = CM.get(new URI(url), c.getRequestProperties());
            List<String> v = ck.get("Cookie");
            if (v != null && !v.isEmpty()) c.setRequestProperty("Cookie", join(v));
        }
        return c;
    }

    private static String join(List<String> l) {
        StringBuilder s = new StringBuilder();
        for (String x : l) { if (s.length() > 0) s.append("; "); s.append(x); }
        return s.toString();
    }

    private static String read(HttpURLConnection c) throws Exception {
        try { CM.put(c.getURL().toURI(), c.getHeaderFields()); } catch (Exception ignore) { }
        int code = c.getResponseCode();
        InputStream in = code >= 400 ? c.getErrorStream() : c.getInputStream();
        if (in == null) return "";
        ByteArrayOutputStream o = new ByteArrayOutputStream();
        byte[] b = new byte[8192];
        int r;
        while ((r = in.read(b)) > 0) o.write(b, 0, r);
        in.close();
        return o.toString("UTF-8");
    }

    private static JSONObject postForm(String path, String body) throws Exception {
        HttpURLConnection c = open(BASE + path, "POST");
        c.setRequestProperty("Content-Type", "application/x-www-form-urlencoded");
        c.setDoOutput(true);
        OutputStream os = c.getOutputStream();
        os.write(body.getBytes("UTF-8"));
        os.close();
        String t = read(c);
        JSONObject j;
        try { j = new JSONObject(t); } catch (Exception e) { throw new Exception("সাইট থেকে ভুল জবাব (HTTP " + c.getResponseCode() + ")"); }
        if (!j.optBoolean("success", false)) throw new Exception(j.optString("message", j.optString("error", "HTTP " + c.getResponseCode())));
        return j;
    }

    private static synchronized void warmCookies() {
        try {
            if (CM.getCookieStore().getCookies().isEmpty()) {
                HttpURLConnection c = open(BASE + "/", "GET");
                read(c);
            }
        } catch (Exception ignore) { }
    }

    @PluginMethod
    public void ocr(final PluginCall call) {
        final String b64 = call.getString("b64", "");
        final String name = call.getString("name", "page.jpg");
        if (b64 == null || b64.isEmpty()) { call.reject("ছবি নেই"); return; }
        new Thread(new Runnable() {
            @Override public void run() {
                try {
                    byte[] img = Base64.decode(b64, Base64.DEFAULT);
                    warmCookies();
                    JSONObject pre = postForm("/api/ocr.php?op=upload", "file_name=" + URLEncoder.encode(name, "UTF-8"));
                    String up = pre.optString("upload_url", pre.optString("presigned_url", ""));
                    String key = pre.optString("file_key", pre.optString("key", ""));
                    if (up.isEmpty() || key.isEmpty()) throw new Exception("সাইট আপলোডের লিংক দেয়নি");
                    String ct = pre.optString("content_type", name.toLowerCase().endsWith(".pdf") ? "application/pdf" : "image/jpeg");
                    HttpURLConnection p = (HttpURLConnection) new URL(up).openConnection();
                    p.setRequestMethod("PUT");
                    p.setConnectTimeout(20000);
                    p.setReadTimeout(90000);
                    p.setRequestProperty("Content-Type", ct);
                    p.setRequestProperty("User-Agent", UA);
                    p.setDoOutput(true);
                    p.setFixedLengthStreamingMode(img.length);
                    OutputStream os = p.getOutputStream();
                    os.write(img);
                    os.close();
                    int pc = p.getResponseCode();
                    if (pc < 200 || pc >= 300) throw new Exception("আপলোড হয়নি (HTTP " + pc + ")");
                    p.disconnect();

                    JSONObject task = postForm("/api/ocr.php?op=create-task", "file_key=" + URLEncoder.encode(key, "UTF-8"));
                    String fid = task.optString("file_id", key);
                    String qs = "/api/ocr.php?op=status&action=check_task_status&file_id=" + URLEncoder.encode(fid, "UTF-8") + "&filename=" + URLEncoder.encode(key, "UTF-8");
                    long t0 = System.currentTimeMillis();
                    int tick = 0;
                    while (System.currentTimeMillis() - t0 < 5 * 60 * 1000) {
                        // দ্রুত পোল: প্রথমে ৩৫০ মিলিসেকেন্ড, তারপর ৫০০–৭০০ (আগে প্রতিবার ২ সেকেন্ড বসে থাকত)
                        Thread.sleep(tick++ == 0 ? 350 : 500 + (long) (Math.random() * 200));
                        HttpURLConnection g = open(BASE + qs, "GET");
                        String t = read(g);
                        JSONObject j;
                        try { j = new JSONObject(t); } catch (Exception e) { continue; }
                        JSONObject d = j.optJSONObject("data") != null ? j.optJSONObject("data") : j;
                        String st = d.optString("status", d.optString("state", "")).toLowerCase();
                        if (st.equals("completed")) {
                            JSONObject r = d.optJSONObject("result") != null ? d.optJSONObject("result") : d;
                            String txt = r.optString("ocr_text", r.optString("text", r.optString("content", "")));
                            JSObject o = new JSObject();
                            o.put("text", txt);
                            call.resolve(o);
                            return;
                        }
                        if (st.contains("fail") || st.contains("error")) throw new Exception("সাইট OCR করতে পারেনি");
                    }
                    throw new Exception("সাইট সময়মতো জবাব দেয়নি");
                } catch (Exception e) {
                    call.reject(String.valueOf(e.getMessage()));
                }
            }
        }).start();
    }
}
