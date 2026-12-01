package app.duook;

import android.os.Bundle;
import com.getcapacitor.BridgeActivity;

public class MainActivity extends BridgeActivity {
    @Override
    public void onCreate(Bundle savedInstanceState) {
        registerPlugin(UpdaterPlugin.class); // "Check for updates" in the settings
        registerPlugin(ScreenPlugin.class); // keeping the screen on while a list is open
        super.onCreate(savedInstanceState);
    }
}
