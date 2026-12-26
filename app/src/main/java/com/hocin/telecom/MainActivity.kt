package com.hocin.telecom

import android.Manifest
import android.app.Activity
import android.app.AlertDialog
import android.bluetooth.BluetoothAdapter
import android.bluetooth.BluetoothDevice
import android.bluetooth.BluetoothSocket
import android.content.Intent
import android.content.pm.PackageManager
import android.net.Uri
import android.os.Build
import android.os.Bundle
import android.webkit.JavascriptInterface
import android.webkit.JsResult
import android.webkit.ValueCallback
import android.webkit.WebChromeClient
import android.webkit.WebView
import android.webkit.WebViewClient
import android.widget.Toast
import java.io.IOException
import java.nio.charset.StandardCharsets
import java.util.UUID

class MainActivity : Activity() {
    private var webView: WebView? = null
    private var fileChooserCallback: ValueCallback<Array<Uri>>? = null
    private var pendingBackup: String? = null

    private val bluetoothAdapter: BluetoothAdapter?
        get() = BluetoothAdapter.getDefaultAdapter()

    override fun onCreate(savedInstanceState: Bundle?) {
        super.onCreate(savedInstanceState)

        val view = WebView(this)
        webView = view
        view.settings.apply {
            javaScriptEnabled = true
            domStorageEnabled = true
            allowFileAccess = true
            allowContentAccess = false
            allowFileAccessFromFileURLs = false
            allowUniversalAccessFromFileURLs = false
            setSupportMultipleWindows(false)
        }
        view.addJavascriptInterface(PrinterBridge(), "AndroidPrinter")
        view.webViewClient = object : WebViewClient() {
            override fun shouldOverrideUrlLoading(view: WebView, url: String): Boolean {
                return !url.startsWith(ASSET_URL)
            }
        }
        view.webChromeClient = object : WebChromeClient() {
            override fun onShowFileChooser(
                webView: WebView,
                filePathCallback: ValueCallback<Array<Uri>>,
                fileChooserParams: FileChooserParams
            ): Boolean {
                fileChooserCallback?.onReceiveValue(null)
                fileChooserCallback = filePathCallback
                val intent = Intent(Intent.ACTION_OPEN_DOCUMENT).apply {
                    addCategory(Intent.CATEGORY_OPENABLE)
                    type = "application/json"
                }
                return try {
                    startActivityForResult(intent, REQUEST_IMPORT_BACKUP)
                    true
                } catch (e: Exception) {
                    fileChooserCallback = null
                    filePathCallback.onReceiveValue(null)
                    Toast.makeText(
                        this@MainActivity,
                        "تعذر فتح ملف النسخة الاحتياطية",
                        Toast.LENGTH_LONG
                    ).show()
                    true
                }
            }

            override fun onJsAlert(
                view: WebView,
                url: String,
                message: String,
                result: JsResult
            ): Boolean {
                AlertDialog.Builder(this@MainActivity)
                    .setMessage(message)
                    .setPositiveButton(android.R.string.ok) { _, _ -> result.confirm() }
                    .setOnCancelListener { result.cancel() }
                    .show()
                return true
            }

            override fun onJsConfirm(
                view: WebView,
                url: String,
                message: String,
                result: JsResult
            ): Boolean {
                AlertDialog.Builder(this@MainActivity)
                    .setMessage(message)
                    .setPositiveButton(android.R.string.ok) { _, _ -> result.confirm() }
                    .setNegativeButton(android.R.string.cancel) { _, _ -> result.cancel() }
                    .setOnCancelListener { result.cancel() }
                    .show()
                return true
            }
        }

        setContentView(view)
        view.loadUrl(ASSET_URL)
        requestBluetoothPermissionIfNeeded()
    }

    private fun requestBluetoothPermissionIfNeeded() {
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.S &&
            checkSelfPermission(Manifest.permission.BLUETOOTH_CONNECT) != PackageManager.PERMISSION_GRANTED
        ) {
            requestPermissions(
                arrayOf(Manifest.permission.BLUETOOTH_CONNECT),
                REQUEST_BLUETOOTH_PERMISSION
            )
        }
    }

    private inner class PrinterBridge {
        @JavascriptInterface
        fun listDevices(): String {
            val adapter = bluetoothAdapter ?: return "NO_BLUETOOTH"
            if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.S &&
                checkSelfPermission(Manifest.permission.BLUETOOTH_CONNECT) != PackageManager.PERMISSION_GRANTED
            ) {
                runOnUiThread { requestBluetoothPermissionIfNeeded() }
                return "PERMISSION"
            }

            return try {
                if (!adapter.isEnabled) return "BLUETOOTH_DISABLED"
                adapter.bondedDevices.joinToString("\n") { device ->
                    val safeName = (device.name ?: "Bluetooth")
                        .replace('|', ' ')
                        .replace('\n', ' ')
                        .replace('\r', ' ')
                    "$safeName|${device.address}"
                }
            } catch (_: SecurityException) {
                "PERMISSION"
            }
        }

        @JavascriptInterface
        fun print(address: String, text: String): String {
            val adapter = bluetoothAdapter ?: return "Bluetooth unavailable"
            if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.S &&
                checkSelfPermission(Manifest.permission.BLUETOOTH_CONNECT) != PackageManager.PERMISSION_GRANTED
            ) {
                runOnUiThread { requestBluetoothPermissionIfNeeded() }
                return "Bluetooth permission missing"
            }

            var socket: BluetoothSocket? = null
            return try {
                if (!adapter.isEnabled) return "Bluetooth is disabled"
                val device: BluetoothDevice = adapter.getRemoteDevice(address)
                socket = device.createRfcommSocketToServiceRecord(SPP_UUID)
                socket.connect()
                socket.use { connectedSocket ->
                    val output = connectedSocket.outputStream
                    output.write(byteArrayOf(0x1B, 0x40))
                    output.write(byteArrayOf(0x1B, 0x61, 0x01))
                    output.write(text.toByteArray(StandardCharsets.UTF_8))
                    output.write(byteArrayOf(0x0A, 0x0A, 0x0A))
                    output.write(byteArrayOf(0x1D, 0x56, 0x00))
                    output.flush()
                }
                "OK"
            } catch (_: SecurityException) {
                try {
                    socket?.close()
                } catch (_: IOException) {
                    // The permission error is returned below.
                }
                "Bluetooth permission missing"
            } catch (e: Exception) {
                try {
                    socket?.close()
                } catch (_: IOException) {
                    // The original connection error is returned below.
                }
                "Print error: ${e.message ?: "Bluetooth connection failed"}"
            }
        }

        @JavascriptInterface
        fun exportBackup(json: String) {
            runOnUiThread {
                pendingBackup = json
                val intent = Intent(Intent.ACTION_CREATE_DOCUMENT).apply {
                    addCategory(Intent.CATEGORY_OPENABLE)
                    type = "application/json"
                    putExtra(Intent.EXTRA_TITLE, "HOCIN-TELECOM-backup.json")
                }
                try {
                    startActivityForResult(intent, REQUEST_EXPORT_BACKUP)
                } catch (e: Exception) {
                    pendingBackup = null
                    Toast.makeText(
                        this@MainActivity,
                        "تعذر حفظ النسخة الاحتياطية: ${e.message ?: "خطأ غير معروف"}",
                        Toast.LENGTH_LONG
                    ).show()
                }
            }
        }
    }

    @Deprecated("Retained for compatibility with the Activity result APIs used here.")
    override fun onActivityResult(requestCode: Int, resultCode: Int, data: Intent?) {
        super.onActivityResult(requestCode, resultCode, data)
        if (requestCode == REQUEST_IMPORT_BACKUP) {
            val callback = fileChooserCallback
            fileChooserCallback = null
            callback?.onReceiveValue(
                if (resultCode == RESULT_OK) data?.data?.let { arrayOf(it) } else null
            )
            return
        }

        if (requestCode == REQUEST_EXPORT_BACKUP) {
            val backup = pendingBackup
            pendingBackup = null
            val uri = if (resultCode == RESULT_OK) data?.data else null
            if (uri == null || backup == null) return

            try {
                contentResolver.openOutputStream(uri)?.use { output ->
                    output.write(backup.toByteArray(StandardCharsets.UTF_8))
                } ?: throw IOException("Unable to open the selected file")
                Toast.makeText(this, "تم حفظ النسخة الاحتياطية", Toast.LENGTH_LONG).show()
            } catch (e: IOException) {
                Toast.makeText(
                    this,
                    "تعذر حفظ النسخة الاحتياطية: ${e.message ?: "خطأ في الملف"}",
                    Toast.LENGTH_LONG
                ).show()
            }
        }
    }

    override fun onRequestPermissionsResult(
        requestCode: Int,
        permissions: Array<out String>,
        grantResults: IntArray
    ) {
        super.onRequestPermissionsResult(requestCode, permissions, grantResults)
        if (requestCode == REQUEST_BLUETOOTH_PERMISSION &&
            grantResults.firstOrNull() == PackageManager.PERMISSION_GRANTED
        ) {
            Toast.makeText(this, "تم السماح بالبلوتوث", Toast.LENGTH_SHORT).show()
        }
    }

    @Deprecated("Use the system back dispatcher in a future UI migration.")
    override fun onBackPressed() {
        val view = webView
        if (view?.canGoBack() == true) {
            view.goBack()
        } else {
            super.onBackPressed()
        }
    }

    override fun onDestroy() {
        webView?.apply {
            removeJavascriptInterface("AndroidPrinter")
            stopLoading()
            destroy()
        }
        webView = null
        fileChooserCallback?.onReceiveValue(null)
        fileChooserCallback = null
        super.onDestroy()
    }

    companion object {
        private const val ASSET_URL = "file:///android_asset/index.html"
        private const val REQUEST_BLUETOOTH_PERMISSION = 41
        private const val REQUEST_IMPORT_BACKUP = 42
        private const val REQUEST_EXPORT_BACKUP = 43
        private val SPP_UUID: UUID =
            UUID.fromString("00001101-0000-1000-8000-00805F9B34FB")
    }
}
