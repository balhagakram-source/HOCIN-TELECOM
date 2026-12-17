package com.hocin.telecom;

import android.Manifest;
import android.app.Activity;
import android.bluetooth.BluetoothAdapter;
import android.bluetooth.BluetoothDevice;
import android.bluetooth.BluetoothSocket;
import android.content.pm.PackageManager;
import android.os.Build;
import android.os.Bundle;
import android.webkit.JavascriptInterface;
import android.webkit.WebChromeClient;
import android.webkit.WebView;
import android.webkit.WebViewClient;
import android.widget.Toast;
import java.io.OutputStream;
import java.nio.charset.Charset;
import java.util.Set;
import java.util.UUID;

public class MainActivity extends Activity {
    private WebView web;
    private BluetoothAdapter adapter;
    private static final int REQ_BT = 41;
    private static final UUID SPP_UUID = UUID.fromString("00001101-0000-1000-8000-00805F9B34FB");

    @Override public void onCreate(Bundle savedInstanceState) {
        super.onCreate(savedInstanceState);
        web = new WebView(this);
        setContentView(web);
        web.getSettings().setJavaScriptEnabled(true);
        web.getSettings().setDomStorageEnabled(true);
        web.setWebChromeClient(new WebChromeClient());
        web.setWebViewClient(new WebViewClient());
        web.addJavascriptInterface(new PrinterBridge(), "AndroidPrinter");
        adapter = BluetoothAdapter.getDefaultAdapter();
        web.loadUrl("file:///android_asset/index.html");
        requestBluetoothPermissionsIfNeeded();
    }

    private boolean canConnect() {
        return Build.VERSION.SDK_INT < 31 || checkSelfPermission(Manifest.permission.BLUETOOTH_CONNECT) == PackageManager.PERMISSION_GRANTED;
    }

    private boolean canScan() {
        return Build.VERSION.SDK_INT < 31 || checkSelfPermission(Manifest.permission.BLUETOOTH_SCAN) == PackageManager.PERMISSION_GRANTED;
    }

    private void requestBluetoothPermissionsIfNeeded() {
        if (Build.VERSION.SDK_INT >= 31 && (!canConnect() || !canScan())) {
            requestPermissions(new String[]{Manifest.permission.BLUETOOTH_SCAN, Manifest.permission.BLUETOOTH_CONNECT}, REQ_BT);
        }
    }

    public class PrinterBridge {
        @JavascriptInterface public String listDevices() {
            if (adapter == null) return "NO_BLUETOOTH";
            if (!canConnect()) return "PERMISSION";
            StringBuilder out = new StringBuilder();
            try {
                Set<BluetoothDevice> devices = adapter.getBondedDevices();
                for (BluetoothDevice d : devices) {
                    if (out.length() > 0) out.append("\n");
                    out.append(d.getName() == null ? "Bluetooth" : d.getName()).append("|").append(d.getAddress());
                }
            } catch (SecurityException e) { return "PERMISSION"; }
            return out.toString();
        }

        @JavascriptInterface public String print(String address, String text) {
            if (adapter == null) return "Bluetooth unavailable";
            if (!canConnect() || !canScan()) return "Bluetooth permission missing";
            BluetoothSocket socket = null;
            try {
                BluetoothDevice device = adapter.getRemoteDevice(address);
                socket = device.createRfcommSocketToServiceRecord(SPP_UUID);
                adapter.cancelDiscovery();
                socket.connect();
                OutputStream os = socket.getOutputStream();
                os.write(new byte[]{0x1B, 0x40});
                os.write(new byte[]{0x1B, 0x61, 0x01});
                os.write(text.getBytes(Charset.forName("UTF-8")));
                os.write(new byte[]{0x0A,0x0A,0x0A});
                os.write(new byte[]{0x1D, 0x56, 0x00});
                os.flush();
                socket.close();
                return "OK";
            } catch (Exception e) {
                try { if (socket != null) socket.close(); } catch (Exception ignored) {}
                return "Print error: " + e.getMessage();
            }
        }
    }

    @Override public void onRequestPermissionsResult(int requestCode, String[] permissions, int[] results) {
        super.onRequestPermissionsResult(requestCode, permissions, results);
        if (requestCode == REQ_BT && canConnect() && canScan())
            Toast.makeText(this, "تم السماح بالبلوتوث", Toast.LENGTH_SHORT).show();
    }

    @Override public void onBackPressed() {
        if (web != null && web.canGoBack()) web.goBack(); else super.onBackPressed();
    }
}
