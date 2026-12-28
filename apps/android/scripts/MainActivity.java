package com.vrup.app;

import android.content.Context;
import android.content.pm.ActivityInfo;
import android.hardware.Sensor;
import android.hardware.SensorEvent;
import android.hardware.SensorEventListener;
import android.hardware.SensorManager;
import android.os.Bundle;
import android.view.View;
import android.view.WindowManager;
import android.webkit.JavascriptInterface;
import com.getcapacitor.BridgeActivity;

/** Tela cheia imersiva, tela sempre ligada e trava na horizontal quando a página pede (modo VR). */
public class MainActivity extends BridgeActivity {

    private SensorManager sm;
    private Sensor rot;
    private volatile String lastPose = "";
    private boolean sensing = false;
    private final float[] qtmp = new float[4];

    private final SensorEventListener rotListener = new SensorEventListener() {
        @Override
        public void onSensorChanged(SensorEvent e) {
            // w,x,y,z -> "x,y,z,w,tUs" (sistema ENU do Android; a página converte)
            SensorManager.getQuaternionFromVector(qtmp, e.values);
            lastPose = qtmp[1] + "," + qtmp[2] + "," + qtmp[3] + "," + qtmp[0] + "," + (e.timestamp / 1000L);
        }
        @Override
        public void onAccuracyChanged(Sensor s, int a) { }
    };

    private void sensorOn() {
        if (sensing) return;
        sm = (SensorManager) getSystemService(Context.SENSOR_SERVICE);
        if (sm == null) return;
        rot = sm.getDefaultSensor(Sensor.TYPE_GAME_ROTATION_VECTOR);
        if (rot == null) rot = sm.getDefaultSensor(Sensor.TYPE_ROTATION_VECTOR);
        if (rot == null) return;
        sensing = sm.registerListener(rotListener, rot, SensorManager.SENSOR_DELAY_FASTEST);
    }

    private void sensorOff() {
        if (sm != null && sensing) sm.unregisterListener(rotListener);
        sensing = false;
        lastPose = "";
    }

    /** Exposto à página como window.VrUpAndroid. */
    public class VrBridge {
        /** Liga/desliga o sensor de rotação nativo (rápido, sem o atraso do navegador). */
        @JavascriptInterface
        public void sensor(final boolean on) {
            runOnUiThread(new Runnable() {
                @Override
                public void run() {
                    if (on) sensorOn(); else sensorOff();
                }
            });
        }

        /** Última orientação: "x,y,z,w,tempoMicrossegundos" ou "" se não houver. */
        @JavascriptInterface
        public String pose() {
            return lastPose;
        }

        @JavascriptInterface
        public void landscape(final boolean on) {
            runOnUiThread(new Runnable() {
                @Override
                public void run() {
                    setRequestedOrientation(on
                        ? ActivityInfo.SCREEN_ORIENTATION_SENSOR_LANDSCAPE
                        : ActivityInfo.SCREEN_ORIENTATION_UNSPECIFIED);
                }
            });
        }
    }

    @Override
    public void onCreate(Bundle savedInstanceState) {
        super.onCreate(savedInstanceState);
        getWindow().addFlags(WindowManager.LayoutParams.FLAG_KEEP_SCREEN_ON);
        hideBars();
        try {
            getBridge().getWebView().addJavascriptInterface(new VrBridge(), "VrUpAndroid");
        } catch (Exception ignored) {
        }
    }

    @Override
    protected void onDestroy() {
        sensorOff();
        super.onDestroy();
    }

    @Override
    public void onWindowFocusChanged(boolean hasFocus) {
        super.onWindowFocusChanged(hasFocus);
        if (hasFocus) hideBars();
    }

    private void hideBars() {
        getWindow().getDecorView().setSystemUiVisibility(
            View.SYSTEM_UI_FLAG_LAYOUT_STABLE
            | View.SYSTEM_UI_FLAG_LAYOUT_HIDE_NAVIGATION
            | View.SYSTEM_UI_FLAG_LAYOUT_FULLSCREEN
            | View.SYSTEM_UI_FLAG_HIDE_NAVIGATION
            | View.SYSTEM_UI_FLAG_FULLSCREEN
            | View.SYSTEM_UI_FLAG_IMMERSIVE_STICKY);
    }
}
