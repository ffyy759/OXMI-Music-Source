package com.oxmi.oxmi_chat;

import android.content.ContentResolver;
import android.content.ContentValues;
import android.content.Intent;
import android.content.pm.PackageInfo;
import android.content.pm.PackageManager;
import android.media.MediaScannerConnection;
import android.net.Uri;
import android.os.Build;
import android.os.Environment;
import android.provider.MediaStore;
import android.util.Base64;
import androidx.core.content.FileProvider;

import com.getcapacitor.JSArray;
import com.getcapacitor.JSObject;
import com.getcapacitor.Plugin;
import com.getcapacitor.PluginCall;
import com.getcapacitor.PluginMethod;
import com.getcapacitor.annotation.CapacitorPlugin;

import org.json.JSONArray;
import org.json.JSONObject;

import java.io.BufferedReader;
import java.io.File;
import java.io.FileOutputStream;
import java.io.InputStreamReader;
import java.io.OutputStream;
import java.net.HttpURLConnection;
import java.net.URL;
import java.net.URLEncoder;
import java.nio.charset.StandardCharsets;
import java.util.ArrayList;
import java.util.Arrays;
import java.util.Collections;
import java.util.HashSet;
import java.util.List;
import java.util.Locale;
import java.util.Set;
import java.util.concurrent.ExecutorService;
import java.util.concurrent.Executors;
import java.util.regex.Matcher;
import java.util.regex.Pattern;

/**
 * Resolves official YouTube videoIds natively on Android so the standalone APK
 * can play full-length songs via the official YouTube IFrame Player API without
 * requiring a separate Node.js backend or API key.
 */
@CapacitorPlugin(name = "OxmiMusic")
public class OxmiMusicPlugin extends Plugin {
    private static final ExecutorService EXECUTOR = Executors.newCachedThreadPool();

    private static final Set<String> STOP_WORDS = new HashSet<>(Arrays.asList(
        "the", "and", "for", "from", "with", "feat", "featuring", "ft",
        "official", "audio", "video", "song", "music", "original",
        "motion", "picture", "soundtrack", "single", "deluxe", "edition", "remastered"
    ));

    private static final String[] EDITION_KEYWORDS = {
        "remix", "unplugged", "lofi", "lo fi", "reprise", "sad", "female", "male",
        "slowed", "reverb", "acoustic", "live", "instrumental", "karaoke", "cover",
        "extended", "mashup", "8d", "sped up", "radio edit", "film version",
        "title track", "version", "club mix", "dance mix", "dj", "duet", "symphony"
    };

    private static final Pattern FROM_PATTERN = Pattern.compile(
        "[\\(\\[]\\s*from\\s+[\"'\\u201C\\u201D]?([^\"'\\u201C\\u201D\\)\\]]+)[\"'\\u201C\\u201D]?\\s*[\\)\\]]",
        Pattern.CASE_INSENSITIVE
    );

    private static final Pattern PAREN_PATTERN = Pattern.compile("[\\(\\[]([^\\)\\]]+)[\\)\\]]");

    private static class Candidate {
        String videoId;
        String title;
        String owner;
        int seconds;
        int score;
    }

    @PluginMethod
    public void getAppVersion(PluginCall call) {
        try {
            PackageManager pm = getContext().getPackageManager();
            String pkg = getContext().getPackageName();
            PackageInfo info = pm.getPackageInfo(pkg, 0);
            long versionCode;
            if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.P) {
                versionCode = info.getLongVersionCode();
            } else {
                versionCode = info.versionCode;
            }
            JSObject out = new JSObject();
            out.put("versionName", info.versionName != null ? info.versionName : "1.0.0");
            out.put("versionCode", versionCode);
            out.put("packageName", pkg);
            call.resolve(out);
        } catch (Exception e) {
            call.reject("Unable to read app version: " + e.getMessage());
        }
    }

    @PluginMethod
    public void openExternalUrl(PluginCall call) {
        String rawUrl = call.getString("url", "").trim();
        if (rawUrl.isEmpty()) {
            call.reject("Missing url");
            return;
        }
        try {
            Uri uri = Uri.parse(rawUrl);
            String scheme = uri.getScheme() != null ? uri.getScheme().toLowerCase(Locale.ROOT) : "";
            if (!"https".equals(scheme) && !"http".equals(scheme)) {
                call.reject("Only https/http URLs are allowed");
                return;
            }
            Intent intent = new Intent(Intent.ACTION_VIEW, uri);
            intent.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK);
            getContext().startActivity(intent);
            JSObject out = new JSObject();
            out.put("opened", true);
            call.resolve(out);
        } catch (Exception e) {
            call.reject("Could not open link: " + e.getMessage());
        }
    }

    @PluginMethod
    public void savePngToGallery(PluginCall call) {
        final String rawBase64 = call.getString("base64", "");
        final String rawName = call.getString("fileName", "oxmi-share-card.png");
        if (rawBase64 == null || rawBase64.trim().isEmpty()) {
            call.reject("Missing base64 image data");
            return;
        }
        EXECUTOR.execute(() -> {
            try {
                String cleanBase64 = rawBase64.trim();
                int comma = cleanBase64.indexOf(',');
                if (cleanBase64.startsWith("data:") && comma > 0) {
                    cleanBase64 = cleanBase64.substring(comma + 1);
                }
                byte[] bytes = Base64.decode(cleanBase64, Base64.DEFAULT);
                if (bytes == null || bytes.length == 0) {
                    call.reject("Decoded PNG is empty");
                    return;
                }
                String safeName = rawName.replaceAll("[^a-zA-Z0-9._-]", "_");
                if (!safeName.toLowerCase(Locale.ROOT).endsWith(".png")) {
                    safeName = safeName + ".png";
                }

                if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.Q) {
                    ContentResolver resolver = getContext().getContentResolver();
                    ContentValues values = new ContentValues();
                    values.put(MediaStore.Images.Media.DISPLAY_NAME, safeName);
                    values.put(MediaStore.Images.Media.MIME_TYPE, "image/png");
                    values.put(MediaStore.Images.Media.RELATIVE_PATH, Environment.DIRECTORY_PICTURES + "/OXMI Music");
                    values.put(MediaStore.Images.Media.IS_PENDING, 1);

                    Uri uri = resolver.insert(MediaStore.Images.Media.EXTERNAL_CONTENT_URI, values);
                    if (uri == null) {
                        call.reject("Unable to create MediaStore entry");
                        return;
                    }
                    try (OutputStream out = resolver.openOutputStream(uri)) {
                        if (out == null) {
                            call.reject("Unable to open image output stream");
                            return;
                        }
                        out.write(bytes);
                        out.flush();
                    }
                    values.clear();
                    values.put(MediaStore.Images.Media.IS_PENDING, 0);
                    resolver.update(uri, values, null, null);

                    JSObject res = new JSObject();
                    res.put("saved", true);
                    res.put("fileName", safeName);
                    res.put("uri", uri.toString());
                    res.put("location", "Pictures/OXMI Music");
                    call.resolve(res);
                } else {
                    File dir = new File(Environment.getExternalStoragePublicDirectory(Environment.DIRECTORY_PICTURES), "OXMI Music");
                    if (!dir.exists() && !dir.mkdirs()) {
                        dir = new File(getContext().getExternalFilesDir(Environment.DIRECTORY_PICTURES), "OXMI Music");
                        //noinspection ResultOfMethodCallIgnored
                        dir.mkdirs();
                    }
                    File outFile = new File(dir, safeName);
                    try (FileOutputStream fos = new FileOutputStream(outFile)) {
                        fos.write(bytes);
                        fos.flush();
                    } catch (SecurityException se) {
                        File fallbackDir = new File(getContext().getExternalFilesDir(Environment.DIRECTORY_PICTURES), "OXMI Music");
                        //noinspection ResultOfMethodCallIgnored
                        fallbackDir.mkdirs();
                        outFile = new File(fallbackDir, safeName);
                        try (FileOutputStream fos = new FileOutputStream(outFile)) {
                            fos.write(bytes);
                            fos.flush();
                        }
                    }
                    MediaScannerConnection.scanFile(
                        getContext(),
                        new String[]{ outFile.getAbsolutePath() },
                        new String[]{ "image/png" },
                        null
                    );
                    JSObject res = new JSObject();
                    res.put("saved", true);
                    res.put("fileName", safeName);
                    res.put("uri", Uri.fromFile(outFile).toString());
                    res.put("location", "Pictures/OXMI Music");
                    call.resolve(res);
                }
            } catch (Exception e) {
                call.reject("Save PNG failed: " + e.getMessage());
            }
        });
    }

    @PluginMethod
    public void sharePngFile(PluginCall call) {
        final String rawBase64 = call.getString("base64", "");
        final String rawName = call.getString("fileName", "oxmi-share-card.png");
        final String title = call.getString("title", "OXMI Music");
        if (rawBase64 == null || rawBase64.trim().isEmpty()) {
            call.reject("Missing base64 image data");
            return;
        }
        EXECUTOR.execute(() -> {
            try {
                String cleanBase64 = rawBase64.trim();
                int comma = cleanBase64.indexOf(',');
                if (cleanBase64.startsWith("data:") && comma > 0) {
                    cleanBase64 = cleanBase64.substring(comma + 1);
                }
                byte[] bytes = Base64.decode(cleanBase64, Base64.DEFAULT);
                String safeName = rawName.replaceAll("[^a-zA-Z0-9._-]", "_");
                if (!safeName.toLowerCase(Locale.ROOT).endsWith(".png")) {
                    safeName = safeName + ".png";
                }
                File shareDir = new File(getContext().getCacheDir(), "shared_cards");
                if (!shareDir.exists()) {
                    //noinspection ResultOfMethodCallIgnored
                    shareDir.mkdirs();
                }
                File outFile = new File(shareDir, safeName);
                try (FileOutputStream fos = new FileOutputStream(outFile)) {
                    fos.write(bytes);
                    fos.flush();
                }
                Uri contentUri = FileProvider.getUriForFile(
                    getContext(),
                    getContext().getPackageName() + ".fileprovider",
                    outFile
                );
                Intent shareIntent = new Intent(Intent.ACTION_SEND);
                shareIntent.setType("image/png");
                shareIntent.putExtra(Intent.EXTRA_STREAM, contentUri);
                shareIntent.putExtra(Intent.EXTRA_SUBJECT, title);
                shareIntent.addFlags(Intent.FLAG_GRANT_READ_URI_PERMISSION);
                Intent chooser = Intent.createChooser(shareIntent, title);
                chooser.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK);
                getContext().startActivity(chooser);

                JSObject res = new JSObject();
                res.put("shared", true);
                call.resolve(res);
            } catch (Exception e) {
                call.reject("Share PNG failed: " + e.getMessage());
            }
        });
    }

    @PluginMethod
    public void resolveTrack(PluginCall call) {
        final String title = call.getString("title", "").trim();
        final String artist = call.getString("artist", "").trim();
        final String album = call.getString("album", "").trim();
        final int expectedDuration = call.getInt("duration", 0);

        if (title.isEmpty()) {
            call.reject("Missing title");
            return;
        }

        EXECUTOR.execute(() -> {
            try {
                List<String> queries = buildSearchQueries(title, artist, album);
                List<Candidate> best = null;
                for (String q : queries) {
                    List<Candidate> fetched = fetchCandidates(q);
                    List<Candidate> scored = scoreAndSort(fetched, title, artist, album, expectedDuration);
                    if (!scored.isEmpty()) {
                        best = scored;
                        break;
                    }
                }

                if (best == null || best.isEmpty()) {
                    call.reject("No matching track found");
                    return;
                }

                JSArray candidatesArr = new JSArray();
                int limit = Math.min(4, best.size());
                for (int i = 0; i < limit; i++) {
                    Candidate c = best.get(i);
                    JSObject obj = new JSObject();
                    obj.put("videoId", c.videoId);
                    obj.put("title", c.title);
                    if (c.seconds > 0) obj.put("durationSeconds", c.seconds);
                    candidatesArr.put(obj);
                }

                Candidate top = best.get(0);
                JSObject result = new JSObject();
                result.put("source", "youtube");
                result.put("videoId", top.videoId);
                result.put("title", top.title);
                if (top.seconds > 0) result.put("durationSeconds", top.seconds);
                result.put("candidates", candidatesArr);
                call.resolve(result);
            } catch (Exception e) {
                call.reject("Track resolution failed: " + e.getMessage());
            }
        });
    }

    @PluginMethod
    public void getSuggestions(PluginCall call) {
        final String q = call.getString("query", "").trim();
        if (q.isEmpty()) {
            JSObject out = new JSObject();
            out.put("suggestions", new JSArray());
            call.resolve(out);
            return;
        }

        EXECUTOR.execute(() -> {
            JSArray list = new JSArray();
            try {
                String encoded = URLEncoder.encode(q, "UTF-8");
                URL url = new URL("https://suggestqueries-clients6.youtube.com/complete/search?client=youtube&ds=yt&hl=en&gl=IN&q=" + encoded);
                HttpURLConnection conn = (HttpURLConnection) url.openConnection();
                conn.setRequestMethod("GET");
                conn.setConnectTimeout(5000);
                conn.setReadTimeout(6000);
                conn.setRequestProperty("User-Agent",
                    "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/126.0.0.0 Safari/537.36");

                if (conn.getResponseCode() >= 200 && conn.getResponseCode() < 300) {
                    StringBuilder sb = new StringBuilder();
                    try (BufferedReader reader = new BufferedReader(
                        new InputStreamReader(conn.getInputStream(), StandardCharsets.UTF_8))) {
                        String line;
                        while ((line = reader.readLine()) != null) {
                            sb.append(line);
                        }
                    }
                    String raw = sb.toString();
                    int start = raw.indexOf('(');
                    int end = raw.lastIndexOf(')');
                    if (start >= 0 && end > start) {
                        JSONArray root = new JSONArray(raw.substring(start + 1, end));
                        JSONArray entries = root.optJSONArray(1);
                        if (entries != null) {
                            for (int i = 0; i < entries.length() && list.length() < 8; i++) {
                                JSONArray entry = entries.optJSONArray(i);
                                if (entry != null) {
                                    String label = entry.optString(0, "").trim();
                                    if (!label.isEmpty()) list.put(label);
                                }
                            }
                        }
                    }
                }
                conn.disconnect();
            } catch (Exception ignored) {
                // return empty list gracefully
            }
            JSObject out = new JSObject();
            out.put("suggestions", list);
            call.resolve(out);
        });
    }

    private JSArray searchSaavnSongs(String query, int limit) {
        JSArray out = new JSArray();
        try {
            String encodedQ = URLEncoder.encode(query, "UTF-8");
            int n = Math.min(25, Math.max(8, limit));
            String jsonStr = httpGetText(
                "https://www.jiosaavn.com/api.php?__call=search.getResults&_format=json&_marker=0&api_version=4&ctx=web6dot0&q=" + encodedQ + "&n=" + n,
                8000
            );
            if (jsonStr == null || jsonStr.isEmpty()) return out;
            JSONObject root = new JSONObject(jsonStr);
            JSONArray results = root.optJSONArray("results");
            if (results == null) return out;
            for (int i = 0; i < results.length() && out.length() < limit; i++) {
                JSONObject item = results.optJSONObject(i);
                if (item == null) continue;
                JSONObject more = item.optJSONObject("more_info");
                if (more == null) continue;
                String sid = item.optString("id", "").trim();
                String encUrl = more.optString("encrypted_media_url", "").trim();
                String title = decodeHtml(item.optString("title", ""));
                int dur = more.optInt("duration", 0);
                if (sid.isEmpty() || encUrl.isEmpty() || title.isEmpty()) continue;
                if (dur > 0 && (dur < 45 || dur > 1500)) continue;
                String artist = extractSaavnArtist(item, more);
                if (artist.isEmpty()) artist = "Unknown Artist";
                String album = decodeHtml(more.optString("album", ""));
                String image = item.optString("image", "").replace("150x150", "500x500").replace("50x50", "500x500");

                JSObject obj = new JSObject();
                obj.put("id", "saavn_" + sid);
                obj.put("title", title);
                obj.put("artist", artist);
                if (!album.isEmpty()) obj.put("album", album);
                if (dur > 0) obj.put("durationSeconds", dur);
                if (!image.isEmpty()) obj.put("thumbnailUrl", image);
                obj.put("source", "jiosaavn");
                out.put(obj);
            }
        } catch (Exception ignored) {
            // fall through to YouTube
        }
        return out;
    }

    @PluginMethod
    public void searchSongs(PluginCall call) {
        final String q = call.getString("query", "").trim();
        final int limit = Math.min(25, Math.max(4, call.getInt("limit", 18)));
        if (q.isEmpty()) {
            JSObject out = new JSObject();
            out.put("songs", new JSArray());
            call.resolve(out);
            return;
        }

        EXECUTOR.execute(() -> {
            try {
                JSArray merged = new JSArray();
                Set<String> seenKeys = new HashSet<>();

                // 1) JioSaavn full-length studio songs FIRST (real artists, guaranteed full duration, zero Error 150)
                JSArray saavnArr = searchSaavnSongs(q, Math.min(limit, 14));
                for (int i = 0; i < saavnArr.length() && merged.length() < limit; i++) {
                    JSONObject item = saavnArr.optJSONObject(i);
                    if (item == null) continue;
                    String id = item.optString("id", "");
                    String core = extractTitleParts(item.optString("title", ""))[0];
                    String artist = normalize(item.optString("artist", ""));
                    String key = core + "|" + (artist.length() > 18 ? artist.substring(0, 18) : artist);
                    if (seenKeys.contains(id) || (key.length() > 3 && seenKeys.contains(key))) continue;
                    seenKeys.add(id);
                    if (key.length() > 3) seenKeys.add(key);
                    merged.put(item);
                }

                // 2) Supplement with unique YouTube results (for covers/remixes/YouTube-only tracks)
                if (merged.length() < limit) {
                    try {
                        List<Candidate> fetched = fetchCandidates(q);
                        for (Candidate c : fetched) {
                            if (merged.length() >= limit) break;
                            if (c.videoId == null || c.videoId.isEmpty() || c.title == null || c.title.isEmpty()) continue;
                            if (c.seconds > 0 && (c.seconds < 45 || c.seconds > 1500)) continue;
                            String artist = c.owner == null ? "YouTube Music" : c.owner.replaceAll("(?i)\\s*-\\s*Topic$", "").trim();
                            if (artist.isEmpty()) artist = "YouTube Music";
                            String id = "yt_" + c.videoId;
                            String core = extractTitleParts(c.title)[0];
                            String normArtist = normalize(artist);
                            String key = core + "|" + (normArtist.length() > 18 ? normArtist.substring(0, 18) : normArtist);
                            if (seenKeys.contains(id) || (key.length() > 3 && seenKeys.contains(key))) continue;
                            seenKeys.add(id);
                            if (key.length() > 3) seenKeys.add(key);

                            JSObject obj = new JSObject();
                            obj.put("id", id);
                            obj.put("youtubeVideoId", c.videoId);
                            obj.put("title", c.title);
                            obj.put("artist", artist);
                            if (c.seconds > 0) obj.put("durationSeconds", c.seconds);
                            obj.put("thumbnailUrl", "https://i.ytimg.com/vi/" + c.videoId + "/hqdefault.jpg");
                            obj.put("source", "youtube");
                            merged.put(obj);
                        }
                    } catch (Exception ignored) {
                        // keep JioSaavn results
                    }
                }

                JSObject out = new JSObject();
                out.put("songs", merged);
                call.resolve(out);
            } catch (Exception e) {
                call.reject("Song search failed: " + e.getMessage());
            }
        });
    }

    /**
     * Resolves a real full-length AAC/MP4 audio stream URL directly on Android via
     * JioSaavn's public web API (rewriting web.saavncdn.com -> aac.saavncdn.com) so
     * standalone APKs can download real offline audio without any backend server.
     */
    private JSObject resolveBestSaavnStream(
        String encUrl, int[] bitrateOrder, String title, String artist, int duration, String image
    ) {
        Set<String> tried = new HashSet<>();
        for (int br : bitrateOrder) {
            try {
                String authApi = "https://www.jiosaavn.com/api.php?__call=song.generateAuthToken&url="
                    + URLEncoder.encode(encUrl, "UTF-8")
                    + "&bitrate=" + br + "&api_version=4&_format=json&ctx=web6dot0&_marker=0";
                String authJsonStr = httpGetText(authApi, 7000);
                if (authJsonStr == null || authJsonStr.isEmpty()) continue;
                JSONObject authObj = new JSONObject(authJsonStr);
                String authUrl = authObj.optString("auth_url", "");
                if (authUrl.isEmpty()) continue;

                String cleanUrl = authUrl.split("\\?")[0]
                    .replaceFirst("(?i)^https?://web\\.saavncdn\\.com", "https://aac.saavncdn.com");
                if (!cleanUrl.startsWith("https://") || !cleanUrl.contains(".saavncdn.com/")) {
                    continue;
                }

                // Upgrade _96.mp4 to _160.mp4 / _320.mp4 when available on CDN
                List<String> candidateUrls = new ArrayList<>();
                List<Integer> candidateBitrates = new ArrayList<>();
                Pattern brPat = Pattern.compile("_(96|160|320)(\\.mp4|\\.m4a)$", Pattern.CASE_INSENSITIVE);
                Matcher brMat = brPat.matcher(cleanUrl);
                if (brMat.find()) {
                    String ext = brMat.group(2);
                    for (int tryBr : bitrateOrder) {
                        candidateUrls.add(cleanUrl.replaceFirst("(?i)_(96|160|320)(\\.mp4|\\.m4a)$", "_" + tryBr + ext));
                        candidateBitrates.add(tryBr);
                    }
                }
                candidateUrls.add(cleanUrl);
                candidateBitrates.add(br);

                for (int ci = 0; ci < candidateUrls.size(); ci++) {
                    String candUrl = candidateUrls.get(ci);
                    if (tried.contains(candUrl)) continue;
                    tried.add(candUrl);
                    if (probeAudioStream(candUrl)) {
                        JSObject out = new JSObject();
                        out.put("source", "jiosaavn");
                        out.put("streamUrl", candUrl);
                        out.put("mimeType", "audio/mp4");
                        out.put("bitrate", candidateBitrates.get(ci));
                        out.put("title", title);
                        out.put("artist", artist);
                        if (duration > 0) out.put("durationSeconds", duration);
                        if (image != null && !image.isEmpty()) out.put("thumbnailUrl", image);
                        return out;
                    }
                }
            } catch (Exception ignored) {
                // try next bitrate
            }
        }
        return null;
    }

    @PluginMethod
    public void resolveAudioStream(PluginCall call) {
        final String rawTitle = call.getString("title", "").trim();
        final String rawArtist = call.getString("artist", "").trim();
        final String rawAlbum = call.getString("album", "").trim();
        final String saavnId = call.getString("saavnId", "").trim().replaceAll("[^a-zA-Z0-9_-]", "");
        final int expectedDuration = call.getInt("duration", 0);
        final String quality = call.getString("quality", "auto").trim().toLowerCase(Locale.ROOT);

        if (rawTitle.isEmpty() && saavnId.isEmpty()) {
            call.reject("Missing title or saavnId");
            return;
        }

        EXECUTOR.execute(() -> {
            try {
                int[] bitrateOrder;
                if ("high".equals(quality)) {
                    bitrateOrder = new int[]{ 320, 160, 96 };
                } else if ("low".equals(quality)) {
                    bitrateOrder = new int[]{ 96, 160 };
                } else {
                    bitrateOrder = new int[]{ 160, 320, 96 };
                }

                // Fast path: exact JioSaavn track ID lookup (zero chance of mismatch or 30s preview!)
                if (!saavnId.isEmpty()) {
                    try {
                        String detStr = httpGetText(
                            "https://www.jiosaavn.com/api.php?__call=song.getDetails&pids="
                                + URLEncoder.encode(saavnId, "UTF-8")
                                + "&api_version=4&_format=json&ctx=web6dot0&_marker=0",
                            7000
                        );
                        if (detStr != null && !detStr.isEmpty()) {
                            JSONObject detObj = new JSONObject(detStr);
                            JSONObject item = null;
                            JSONArray songsArr = detObj.optJSONArray("songs");
                            if (songsArr != null && songsArr.length() > 0) {
                                item = songsArr.optJSONObject(0);
                            } else {
                                item = detObj.optJSONObject(saavnId);
                            }
                            if (item != null) {
                                JSONObject more = item.optJSONObject("more_info");
                                String enc = more != null ? more.optString("encrypted_media_url", "") : "";
                                if (!enc.isEmpty()) {
                                    String t = decodeHtml(item.optString("title", rawTitle));
                                    String a = extractSaavnArtist(item, more);
                                    int dur = more.optInt("duration", 0);
                                    String img = item.optString("image", "").replace("150x150", "500x500").replace("50x50", "500x500");
                                    JSObject resolved = resolveBestSaavnStream(enc, bitrateOrder, t, a, dur, img);
                                    if (resolved != null) {
                                        call.resolve(resolved);
                                        return;
                                    }
                                }
                            }
                        }
                    } catch (Exception ignored) {
                        // fall through to title search
                    }
                }

                if (rawTitle.isEmpty()) {
                    call.reject("No downloadable full audio found");
                    return;
                }

                String[] parts = extractTitleParts(rawTitle);
                String coreTitle = parts[0];
                String movieHint = parts[1];
                String editionHint = parts[2];
                String extraHints = parts.length > 3 ? parts[3] : "";
                List<String> artists = splitArtists(rawArtist);
                List<String> cleanedArtists = new ArrayList<>();
                for (String a : artists) {
                    if (!isLikelyLabelChannel(a)) cleanedArtists.add(a);
                }
                String primaryArtist = cleanedArtists.isEmpty() ? "" : cleanedArtists.get(0);

                List<String> queries = new ArrayList<>();
                String q1 = (coreTitle + " " + editionHint + " " + primaryArtist).replaceAll("\\s+", " ").trim();
                String q2 = (coreTitle + " " + (!movieHint.isEmpty() ? movieHint : extraHints)).replaceAll("\\s+", " ").trim();
                if (!q1.isEmpty()) queries.add(q1);
                if (!q2.isEmpty() && !q2.equalsIgnoreCase(q1)) queries.add(q2);
                if (!coreTitle.isEmpty() && !queries.contains(coreTitle)) queries.add(coreTitle);

                for (String q : queries) {
                    String encodedQ = URLEncoder.encode(q, "UTF-8");
                    String searchJsonStr = httpGetText(
                        "https://www.jiosaavn.com/api.php?__call=search.getResults&_format=json&_marker=0&api_version=4&ctx=web6dot0&q=" + encodedQ + "&n=10",
                        8000
                    );
                    if (searchJsonStr == null || searchJsonStr.isEmpty()) continue;
                    JSONObject searchObj = new JSONObject(searchJsonStr);
                    JSONArray results = searchObj.optJSONArray("results");
                    if (results == null || results.length() == 0) continue;

                    String reqNorm = normalize(rawTitle);
                    String[] bannedUnreq = {
                        "karaoke", "instrumental", "nightcore", "techno", "dubstep",
                        "trance", "ambient", "tribute", "made famous", "slowed",
                        "sped up", "super slowed", "8d", "ringtone"
                    };

                    List<SaavnCandidate> strictList = new ArrayList<>();
                    List<SaavnCandidate> fallbackList = new ArrayList<>();
                    String coreLower = normalize(coreTitle);
                    for (int i = 0; i < results.length(); i++) {
                        JSONObject item = results.optJSONObject(i);
                        if (item == null) continue;
                        JSONObject more = item.optJSONObject("more_info");
                        if (more == null) continue;
                        String encUrl = more.optString("encrypted_media_url", "");
                        if (encUrl.isEmpty()) continue;

                        String t = decodeHtml(item.optString("title", ""));
                        String alb = decodeHtml(more.optString("album", ""));
                        String artistStr = extractSaavnArtist(item, more);
                        String tNorm = normalize(t + " " + alb);
                        String tOnlyNorm = normalize(t);
                        String aNorm = normalize(artistStr);

                        boolean banned = false;
                        for (String kw : bannedUnreq) {
                            if (tNorm.contains(kw) && !reqNorm.contains(kw)) {
                                banned = true;
                                break;
                            }
                        }
                        if (banned) continue;

                        boolean titleExact = coreLower.length() >= 2 && (tOnlyNorm.equals(coreLower) || tOnlyNorm.contains(coreLower));
                        boolean artistMatched = false;
                        if (!cleanedArtists.isEmpty()) {
                            for (String ra : cleanedArtists) {
                                if (aNorm.contains(ra)) {
                                    artistMatched = true;
                                    break;
                                }
                                List<String> tks = tokenize(ra);
                                if (!tks.isEmpty()) {
                                    boolean allHit = true;
                                    for (String tk : tks) {
                                        if (tk.length() < 3 || !aNorm.contains(tk)) {
                                            allHit = false;
                                            break;
                                        }
                                    }
                                    if (allHit) {
                                        artistMatched = true;
                                        break;
                                    }
                                }
                            }
                        }
                        if (!artistMatched && extraHints.length() >= 3) {
                            for (String atk : tokenize(artistStr)) {
                                if (atk.length() >= 4 && extraHints.contains(atk)) {
                                    artistMatched = true;
                                    break;
                                }
                            }
                        }

                        int dur = more.optInt("duration", 0);
                        String cleanedHintArtist = String.join(", ", cleanedArtists);
                        int s = scoreVideo(t + " " + alb, artistStr, coreTitle, cleanedHintArtist, rawAlbum, dur, expectedDuration);
                        if (artistMatched) s += 16;
                        if (titleExact) s += 10;

                        SaavnCandidate sc = new SaavnCandidate();
                        sc.title = t;
                        sc.artist = artistStr;
                        sc.encUrl = encUrl;
                        sc.duration = dur;
                        sc.image = item.optString("image", "").replace("150x150", "500x500").replace("50x50", "500x500");
                        sc.score = s;

                        if (s >= 28 && (cleanedArtists.isEmpty() || artistMatched)) {
                            strictList.add(sc);
                        } else if (titleExact && s >= 46 && (isLikelyLabelChannel(rawArtist) || cleanedArtists.isEmpty())) {
                            fallbackList.add(sc);
                        }
                    }

                    List<SaavnCandidate> scored = !strictList.isEmpty() ? strictList : fallbackList;

                    scored.sort((a, b) -> Integer.compare(b.score, a.score));
                    int tryCount = Math.min(3, scored.size());
                    for (int i = 0; i < tryCount; i++) {
                        SaavnCandidate cand = scored.get(i);
                        JSObject resolved = resolveBestSaavnStream(
                            cand.encUrl, bitrateOrder, cand.title, cand.artist, cand.duration, cand.image
                        );
                        if (resolved != null) {
                            call.resolve(resolved);
                            return;
                        }
                    }
                }

                call.reject("No downloadable full audio found");
            } catch (Exception e) {
                call.reject("Audio resolution failed: " + e.getMessage());
            }
        });
    }

    private static class SaavnCandidate {
        String title;
        String artist;
        String encUrl;
        String image;
        int duration;
        int score;
    }

    private String decodeHtml(String s) {
        if (s == null) return "";
        return s.replace("&amp;", "&")
            .replace("&quot;", "\"")
            .replace("&#039;", "'")
            .replace("&lt;", "<")
            .replace("&gt;", ">")
            .trim();
    }

    private String extractSaavnArtist(JSONObject item, JSONObject more) {
        JSONObject artistMap = more.optJSONObject("artistMap");
        if (artistMap != null) {
            List<String> names = new ArrayList<>();
            JSONArray primary = artistMap.optJSONArray("primary_artists");
            if (primary != null) {
                for (int i = 0; i < primary.length() && names.size() < 3; i++) {
                    JSONObject a = primary.optJSONObject(i);
                    if (a != null) {
                        String n = decodeHtml(a.optString("name", ""));
                        if (!n.isEmpty() && !names.contains(n)) names.add(n);
                    }
                }
            }
            if (names.isEmpty()) {
                JSONArray singers = artistMap.optJSONArray("singers");
                if (singers != null) {
                    for (int i = 0; i < singers.length() && names.size() < 3; i++) {
                        JSONObject a = singers.optJSONObject(i);
                        if (a != null) {
                            String n = decodeHtml(a.optString("name", ""));
                            if (!n.isEmpty() && !names.contains(n)) names.add(n);
                        }
                    }
                }
            }
            if (!names.isEmpty()) {
                StringBuilder sb = new StringBuilder();
                for (int i = 0; i < names.size(); i++) {
                    if (i > 0) sb.append(", ");
                    sb.append(names.get(i));
                }
                return sb.toString();
            }
        }
        String sub = decodeHtml(item.optString("subtitle", ""));
        int dash = sub.indexOf(" - ");
        return dash > 0 ? sub.substring(0, dash).trim() : sub;
    }

    private String httpGetText(String urlStr, int timeoutMs) throws Exception {
        URL url = new URL(urlStr);
        HttpURLConnection conn = (HttpURLConnection) url.openConnection();
        conn.setRequestMethod("GET");
        conn.setConnectTimeout(timeoutMs);
        conn.setReadTimeout(timeoutMs);
        conn.setRequestProperty("User-Agent",
            "Mozilla/5.0 (Linux; Android 14; Pixel 8) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/126.0.0.0 Mobile Safari/537.36");
        conn.setRequestProperty("Accept", "application/json");
        int code = conn.getResponseCode();
        if (code < 200 || code >= 300) {
            conn.disconnect();
            return null;
        }
        StringBuilder sb = new StringBuilder();
        try (BufferedReader reader = new BufferedReader(
            new InputStreamReader(conn.getInputStream(), StandardCharsets.UTF_8))) {
            String line;
            while ((line = reader.readLine()) != null) {
                sb.append(line);
            }
        } finally {
            conn.disconnect();
        }
        return sb.toString();
    }

    private boolean probeAudioStream(String urlStr) {
        HttpURLConnection conn = null;
        try {
            URL url = new URL(urlStr);
            conn = (HttpURLConnection) url.openConnection();
            conn.setRequestMethod("GET");
            conn.setConnectTimeout(5000);
            conn.setReadTimeout(5000);
            conn.setRequestProperty("Range", "bytes=0-1024");
            conn.setRequestProperty("User-Agent",
                "Mozilla/5.0 (Linux; Android 14; Pixel 8) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/126.0.0.0 Mobile Safari/537.36");
            int status = conn.getResponseCode();
            String ct = conn.getContentType();
            String ctLower = ct == null ? "" : ct.toLowerCase(Locale.ROOT);
            return (status == 200 || status == 206)
                && (ctLower.startsWith("audio/") || ctLower.contains("mp4") || ctLower.contains("octet-stream"));
        } catch (Exception ignored) {
            return false;
        } finally {
            if (conn != null) conn.disconnect();
        }
    }

    private List<Candidate> fetchCandidates(String query) throws Exception {
        String encoded = URLEncoder.encode(query, "UTF-8");
        URL url = new URL("https://www.youtube.com/results?search_query=" + encoded + "&hl=en");
        HttpURLConnection conn = (HttpURLConnection) url.openConnection();
        conn.setRequestMethod("GET");
        conn.setConnectTimeout(7000);
        conn.setReadTimeout(8000);
        conn.setRequestProperty("User-Agent",
            "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/126.0.0.0 Safari/537.36");
        conn.setRequestProperty("Accept-Language", "en-US,en;q=0.9");
        conn.setRequestProperty("Accept", "text/html,application/xhtml+xml,application/xml;q=0.9,*/*;q=0.8");

        int status = conn.getResponseCode();
        if (status < 200 || status >= 300) {
            conn.disconnect();
            return Collections.emptyList();
        }

        StringBuilder sb = new StringBuilder();
        try (BufferedReader reader = new BufferedReader(
            new InputStreamReader(conn.getInputStream(), StandardCharsets.UTF_8))) {
            String line;
            while ((line = reader.readLine()) != null) {
                sb.append(line);
                sb.append('\n');
            }
        } finally {
            conn.disconnect();
        }

        String html = sb.toString();
        String jsonStr = extractInitialData(html);
        if (jsonStr == null || jsonStr.isEmpty()) {
            return Collections.emptyList();
        }

        JSONObject root = new JSONObject(jsonStr);
        JSONArray sections = root
            .optJSONObject("contents") != null
            ? safeArray(root, "contents", "twoColumnSearchResultsRenderer", "primaryContents", "sectionListRenderer", "contents")
            : new JSONArray();

        List<Candidate> out = new ArrayList<>();
        for (int i = 0; i < sections.length(); i++) {
            JSONObject sec = sections.optJSONObject(i);
            if (sec == null) continue;
            JSONObject isr = sec.optJSONObject("itemSectionRenderer");
            if (isr == null) continue;
            JSONArray items = isr.optJSONArray("contents");
            if (items == null) continue;
            for (int j = 0; j < items.length(); j++) {
                JSONObject item = items.optJSONObject(j);
                if (item == null) continue;
                JSONObject vr = item.optJSONObject("videoRenderer");
                if (vr == null) continue;
                String videoId = vr.optString("videoId", "");
                if (videoId.isEmpty()) continue;

                String vTitle = readRunsText(vr.optJSONObject("title"));
                String owner = readRunsText(vr.optJSONObject("ownerText"));
                if (owner.isEmpty()) owner = readRunsText(vr.optJSONObject("longBylineText"));

                JSONObject lenObj = vr.optJSONObject("lengthText");
                String lenText = lenObj != null ? lenObj.optString("simpleText", "") : "";
                int seconds = parseDurationSeconds(lenText);

                Candidate c = new Candidate();
                c.videoId = videoId;
                c.title = vTitle;
                c.owner = owner;
                c.seconds = seconds;
                c.score = 0;
                out.add(c);
                if (out.size() >= 20) break;
            }
            if (out.size() >= 20) break;
        }
        return out;
    }

    private List<Candidate> scoreAndSort(
        List<Candidate> rawList, String rawTitle, String rawArtist, String rawAlbum, int expectedDuration
    ) {
        Set<String> seen = new HashSet<>();
        List<Candidate> scored = new ArrayList<>();
        for (Candidate c : rawList) {
            if (c.videoId == null || c.videoId.isEmpty() || seen.contains(c.videoId)) continue;
            seen.add(c.videoId);
            c.score = scoreVideo(c.title, c.owner, rawTitle, rawArtist, rawAlbum, c.seconds, expectedDuration);
            if (c.score >= 22) {
                scored.add(c);
            }
        }
        scored.sort((a, b) -> Integer.compare(b.score, a.score));
        return scored;
    }

    private String extractInitialData(String html) {
        String[] markers = { "var ytInitialData = ", "window[\"ytInitialData\"] = " };
        for (String marker : markers) {
            int idx = html.indexOf(marker);
            if (idx >= 0) {
                int start = idx + marker.length();
                int end = html.indexOf(";</script>", start);
                if (end < 0) end = html.indexOf("</script>", start);
                if (end > start) {
                    String candidate = html.substring(start, end).trim();
                    while (candidate.endsWith(";")) {
                        candidate = candidate.substring(0, candidate.length() - 1).trim();
                    }
                    if (candidate.startsWith("{")) return candidate;
                }
            }
        }
        return null;
    }

    private JSONArray safeArray(JSONObject obj, String... path) {
        JSONObject cur = obj;
        for (int i = 0; i < path.length - 1; i++) {
            if (cur == null) return new JSONArray();
            cur = cur.optJSONObject(path[i]);
        }
        if (cur == null) return new JSONArray();
        JSONArray arr = cur.optJSONArray(path[path.length - 1]);
        return arr != null ? arr : new JSONArray();
    }

    private String readRunsText(JSONObject obj) {
        if (obj == null) return "";
        String simple = obj.optString("simpleText", "");
        if (!simple.isEmpty()) return simple;
        JSONArray runs = obj.optJSONArray("runs");
        if (runs == null) return "";
        StringBuilder sb = new StringBuilder();
        for (int i = 0; i < runs.length(); i++) {
            JSONObject r = runs.optJSONObject(i);
            if (r != null) sb.append(r.optString("text", ""));
        }
        return sb.toString().trim();
    }

    private int parseDurationSeconds(String text) {
        if (text == null || text.trim().isEmpty()) return 0;
        String[] parts = text.trim().split(":");
        int total = 0;
        try {
            for (String p : parts) {
                total = total * 60 + Integer.parseInt(p.trim());
            }
        } catch (NumberFormatException e) {
            return 0;
        }
        return total;
    }

    private String normalize(String str) {
        if (str == null) return "";
        return str.toLowerCase(Locale.ROOT)
            .replaceAll("['\"`\\u2019\\u2018\\u201C\\u201D]", "")
            .replaceAll("[^a-z0-9\\s]", " ")
            .replaceAll("\\s+", " ")
            .trim();
    }

    private List<String> tokenize(String str) {
        String norm = normalize(str);
        if (norm.isEmpty()) return Collections.emptyList();
        List<String> out = new ArrayList<>();
        for (String w : norm.split(" ")) {
            if (w.length() >= 2 && !STOP_WORDS.contains(w)) out.add(w);
        }
        return out;
    }

    private List<String> splitArtists(String rawArtist) {
        if (rawArtist == null || rawArtist.isEmpty()) return Collections.emptyList();
        String[] parts = rawArtist.split("(?i),|&|/|\\bfeat\\.?\\b|\\bfeaturing\\b|\\bft\\.?\\b|\\bx\\b");
        List<String> out = new ArrayList<>();
        for (String p : parts) {
            String n = normalize(p);
            if (n.length() >= 2 && !STOP_WORDS.contains(n)) out.add(n);
        }
        return out;
    }

    private boolean isLikelyLabelChannel(String raw) {
        String n = normalize(raw);
        if (n.length() < 2) return true;
        String[] labels = {
            "t series", "tseries", "zee music", "sony music", "saregama", "yrf",
            "yash raj", "tips official", "tips music", "speed records", "white hill",
            "desi melodies", "vevo", "music company", "music india", "entertainment",
            "productions", "studios", "films", "records", "youtube music", "youtube",
            "unknown artist", "unknown", "various artists", "topic", "jukebox",
            "eros now", "shemaroo", "times music", "universal music", "warner music"
        };
        for (String l : labels) {
            if (n.equals(l) || n.contains(l)) return true;
        }
        return false;
    }

    private String[] extractTitleParts(String rawTitle) {
        String movieHint = "";
        Matcher fm = FROM_PATTERN.matcher(rawTitle);
        if (fm.find() && fm.group(1) != null) {
            movieHint = normalize(fm.group(1));
        }

        String[] pipeSegs = rawTitle.split("\\s*(?:\\||\\u2022|//)\\s*");
        String primarySeg = pipeSegs.length > 0 ? pipeSegs[0].trim() : rawTitle;
        StringBuilder extraBuilder = new StringBuilder();
        for (int i = 1; i < pipeSegs.length; i++) {
            if (extraBuilder.length() > 0) extraBuilder.append(' ');
            extraBuilder.append(pipeSegs[i]);
        }
        String extraHints = normalize(extraBuilder.toString());

        StringBuilder parenBuilder = new StringBuilder();
        Matcher pm = PAREN_PATTERN.matcher(primarySeg);
        while (pm.find()) {
            String inner = pm.group(1);
            if (inner != null && !inner.trim().toLowerCase(Locale.ROOT).startsWith("from ")) {
                parenBuilder.append(' ').append(inner);
            }
        }

        String coreRaw = PAREN_PATTERN.matcher(primarySeg).replaceAll(" ");
        coreRaw = coreRaw.replaceAll("(?i)\\b(official music video|official lyric video|official video|official audio|full video song|full audio song|lyrical video|video song|audio song|full video|full audio|full song|lyric video|with lyrics|lyrics|lyrical|4k|hd|uhd|new song|latest song)\\b", " ");
        coreRaw = coreRaw.replaceAll("(?i)\\s*-\\s*(from|single|remastered|official|full|lyrical|video|audio).*$", "");
        String coreTitle = normalize(coreRaw);
        if (coreTitle.isEmpty()) coreTitle = normalize(primarySeg);
        if (coreTitle.isEmpty()) coreTitle = normalize(rawTitle);

        String editionRaw = normalize(parenBuilder.toString());
        StringBuilder editionFlags = new StringBuilder();
        for (String kw : EDITION_KEYWORDS) {
            if (editionRaw.contains(kw)) {
                if (editionFlags.length() > 0) editionFlags.append(' ');
                editionFlags.append(kw);
            }
        }
        return new String[]{ coreTitle, movieHint, editionFlags.toString(), extraHints };
    }

    private String extractAlbumHint(String rawAlbum) {
        if (rawAlbum == null || rawAlbum.isEmpty()) return "";
        String cleaned = PAREN_PATTERN.matcher(rawAlbum).replaceAll(" ")
            .replaceAll("(?i)\\b(single|ep|original motion picture soundtrack|deluxe|edition|essentials|hits|collection)\\b", " ");
        return normalize(cleaned);
    }

    private List<String> buildSearchQueries(String rawTitle, String rawArtist, String rawAlbum) {
        String[] parts = extractTitleParts(rawTitle);
        String coreTitle = parts[0];
        String movieHint = parts[1];
        String editionHint = parts[2];
        String albumHint = extractAlbumHint(rawAlbum);
        String context = !movieHint.isEmpty() ? movieHint : (!albumHint.isEmpty() && !albumHint.equals(coreTitle) ? albumHint : "");

        List<String> artistsList = splitArtists(rawArtist);
        StringBuilder artistsSb = new StringBuilder();
        for (int i = 0; i < Math.min(2, artistsList.size()); i++) {
            if (i > 0) artistsSb.append(' ');
            artistsSb.append(artistsList.get(i));
        }
        String artists = artistsSb.toString();

        String q1 = (coreTitle + " " + editionHint + " " + artists + " " + context + " official audio")
            .replaceAll("\\s+", " ").trim();
        String firstArtist = artistsList.isEmpty() ? "" : artistsList.get(0);
        String q2 = (rawTitle.replaceAll("[\"'\\u201C\\u201D]", "") + " " + firstArtist + " song")
            .replaceAll("\\s+", " ").trim();

        List<String> queries = new ArrayList<>();
        if (!q1.isEmpty()) queries.add(q1);
        if (!q2.isEmpty() && !q2.equalsIgnoreCase(q1)) queries.add(q2);
        return queries;
    }

    private int scoreVideo(
        String videoTitle, String channelName, String rawTitle, String rawArtist, String rawAlbum,
        int seconds, int expectedDuration
    ) {
        String[] parts = extractTitleParts(rawTitle);
        String coreTitle = parts[0];
        String movieHint = parts[1];
        String editionHint = parts[2];
        String albumHint = extractAlbumHint(rawAlbum);
        String contextHint = !movieHint.isEmpty() ? movieHint : (!albumHint.isEmpty() && !albumHint.equals(coreTitle) ? albumHint : "");
        List<String> artists = splitArtists(rawArtist);

        String vt = normalize(videoTitle);
        String cn = normalize(channelName);
        String combined = vt + " " + cn;
        String rawLower = videoTitle.toLowerCase(Locale.ROOT);
        List<String> titleWords = tokenize(coreTitle);

        int score = 0;
        if (!coreTitle.isEmpty() && vt.contains(coreTitle)) {
            score += 55;
        } else if (!titleWords.isEmpty()) {
            int matched = 0;
            for (String w : titleWords) {
                if (vt.contains(w)) matched++;
            }
            if (matched == 0) return -100;
            double ratio = (double) matched / titleWords.size();
            score += (int) Math.round(ratio * 42);
            if (ratio < 0.6) score -= 28;
        } else if (!coreTitle.isEmpty()) {
            return -100;
        }

        if (!artists.isEmpty()) {
            double hits = 0;
            boolean matchedPrimary = false;
            int max = Math.min(4, artists.size());
            for (int i = 0; i < max; i++) {
                String artist = artists.get(i);
                boolean fullHit = combined.contains(artist);
                List<String> tks = tokenize(artist);
                boolean allTokensHit = !fullHit && tks.size() >= 2;
                if (allTokensHit) {
                    for (String tk : tks) {
                        if (!combined.contains(tk)) { allTokensHit = false; break; }
                    }
                }
                boolean partialHit = !fullHit && !allTokensHit && !tks.isEmpty()
                    && tks.get(0).length() >= 4 && combined.contains(tks.get(0));
                if (fullHit || allTokensHit) {
                    hits += 1;
                    if (i == 0) matchedPrimary = true;
                } else if (partialHit) {
                    hits += 0.5;
                }
            }
            if (hits > 0) {
                score += Math.min(30, (int) Math.round(hits * 15) + (matchedPrimary ? 6 : 0));
            } else {
                score -= 12;
            }
        }

        if (contextHint.length() >= 3 && vt.contains(contextHint)) {
            score += 14;
        }

        if (rawLower.contains("official audio") || rawLower.contains("full audio")) score += 16;
        else if (rawLower.contains("official lyric") || rawLower.contains("lyrical")) score += 12;
        else if (rawLower.contains("official")) score += 8;
        else if (rawLower.contains("audio")) score += 6;
        else if (rawLower.contains("lyrics") || rawLower.contains("lyric")) score += 5;

        String requested = normalize(rawTitle) + " " + editionHint;
        String[] badWords = { "jukebox", "full album", "nonstop", "non stop", "mashup", "reaction",
            "status", "ringtone", "trailer", "teaser", "promo", "shorts", "karaoke",
            "instrumental", "cover", "slowed", "reverb", "sped up", "nightcore", "8d",
            "remix", "lofi", "lo fi", "unplugged", "acoustic", "live", "1 hour", "one hour", "loop",
            "techno", "dubstep", "trance", "phonk", "ambient", "tribute", "made famous" };
        int[] penalties = { 70, 70, 65, 65, 45, 60, 55, 60, 55, 55, 40, 50, 45,
            40, 32, 38, 35, 35, 45, 45, 28, 26, 26, 22, 22, 22, 65, 65, 45,
            55, 50, 45, 45, 45, 55, 55 };
        for (int i = 0; i < badWords.length; i++) {
            if (vt.contains(badWords[i]) && !requested.contains(badWords[i])) {
                score -= penalties[i];
            }
        }

        if (seconds > 0) {
            if (seconds < 50) score -= 55;
            if (seconds > 720) score -= 60;
            if (expectedDuration > 30) {
                int diff = Math.abs(seconds - expectedDuration);
                if (diff <= 8) score += 22;
                else if (diff <= 20) score += 14;
                else if (diff <= 40) score += 5;
                else if (diff <= 75) score -= 8;
                else score -= 28;
            }
        }
        return score;
    }
}
