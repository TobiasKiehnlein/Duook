package app.duook;

import android.content.Intent;
import android.content.pm.ApplicationInfo;
import android.net.Uri;
import androidx.core.content.FileProvider;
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

/**
 * Updates the app from its releases on GitHub (src/update.ts): downloads the newer APK into the app's cache and
 * hands it to Android's installer. Android asks the person to confirm, and installs it only if it is signed with
 * the same key as the app that is running.
 */
@CapacitorPlugin(name = "Updater")
public class UpdaterPlugin extends Plugin {
    /** Nothing but the project's own releases is ever fetched; a debug build may be pointed elsewhere for testing. */
    private static final String RELEASES = "https://github.com/TobiasKiehnlein/Duook/releases/download/";

    @PluginMethod
    public void install(PluginCall call) {
        String url = call.getString("url", "");
        boolean debug = (getContext().getApplicationInfo().flags & ApplicationInfo.FLAG_DEBUGGABLE) != 0;
        if (!url.startsWith(RELEASES) && !debug) {
            call.reject("not a release of this app");
            return;
        }
        new Thread(() -> {
            try {
                File folder = new File(getContext().getCacheDir(), "update");
                folder.mkdirs();
                File apk = new File(folder, "duook.apk");
                HttpURLConnection connection = (HttpURLConnection) new URL(url).openConnection();
                long total = connection.getContentLengthLong(), done = 0;
                int shown = -1;
                try (InputStream in = connection.getInputStream(); FileOutputStream out = new FileOutputStream(apk)) {
                    byte[] buffer = new byte[64 * 1024];
                    for (int read; (read = in.read(buffer)) > 0; ) {
                        out.write(buffer, 0, read);
                        done += read;
                        int percent = total > 0 ? (int) (done * 100 / total) : -1;
                        if (percent != shown) {
                            shown = percent;
                            notifyListeners("progress", new JSObject().put("percent", percent));
                        }
                    }
                }
                Uri file = FileProvider.getUriForFile(getContext(), getContext().getPackageName() + ".fileprovider", apk);
                getContext().startActivity(new Intent(Intent.ACTION_VIEW)
                    .setDataAndType(file, "application/vnd.android.package-archive")
                    .addFlags(Intent.FLAG_GRANT_READ_URI_PERMISSION | Intent.FLAG_ACTIVITY_NEW_TASK));
                call.resolve();
            } catch (Exception e) {
                call.reject(e.getMessage(), e);
            }
        }).start();
    }
}
