package com.oxmi.oxmi_chat

import android.app.NotificationManager
import android.content.Context
import android.content.Intent
import io.flutter.embedding.android.FlutterActivity
import io.flutter.embedding.engine.FlutterEngine
import io.flutter.plugin.common.MethodChannel
import com.oxmi.oxmi_chat.music.OxmiMusicExtractor

class MainActivity : FlutterActivity() {
    private val badgeChannelName = "com.oxmi.oxmi_chat/badge"
    private val musicChannelName = "com.oxmi.music/extractor"

    override fun configureFlutterEngine(flutterEngine: FlutterEngine) {
        super.configureFlutterEngine(flutterEngine)

        // Meld ka native playback engine (innertubex + BotGuard WebView).
        OxmiMusicExtractor.initialize(applicationContext)
        OxmiMusicExtractor.register(
            MethodChannel(flutterEngine.dartExecutor.binaryMessenger, musicChannelName),
        )

        MethodChannel(flutterEngine.dartExecutor.binaryMessenger, badgeChannelName)
            .setMethodCallHandler { call, result ->
                if (call.method == "setBadgeCount") {
                    val count = (call.argument<Int>("count") ?: 0).coerceAtLeast(0)
                    applyLauncherBadge(count)
                    result.success(null)
                } else {
                    result.notImplemented()
                }
            }
    }

    /**
     * Broadcasts numeric badge counts for OEM launchers (Samsung, Sony, HTC, etc.)
     * and clears active tray notifications when unread count returns to 0.
     * On stock Android 8+, FCM's `notificationCount` & `Notification.Builder.setNumber`
     * drive the launcher badge directly even while the app is completely closed.
     */
    private fun applyLauncherBadge(count: Int) {
        val packageName = applicationContext.packageName
        val launcherClassName = getLauncherClassName(packageName)

        if (launcherClassName != null) {
            // Samsung / LG / generic BADGE_COUNT_UPDATE broadcast
            try {
                val intent = Intent("android.intent.action.BADGE_COUNT_UPDATE")
                intent.putExtra("badge_count", count)
                intent.putExtra("badge_count_package_name", packageName)
                intent.putExtra("badge_count_class_name", launcherClassName)
                applicationContext.sendBroadcast(intent)
            } catch (_: Exception) {
            }

            // Sony Xperia launcher badge broadcast
            try {
                val sonyIntent = Intent("com.sonyericsson.home.action.UPDATE_BADGE")
                sonyIntent.putExtra("com.sonyericsson.home.intent.extra.badge.ACTIVITY_NAME", launcherClassName)
                sonyIntent.putExtra("com.sonyericsson.home.intent.extra.badge.SHOW_MESSAGE", count > 0)
                sonyIntent.putExtra("com.sonyericsson.home.intent.extra.badge.MESSAGE", if (count > 0) count.toString() else "")
                sonyIntent.putExtra("com.sonyericsson.home.intent.extra.badge.PACKAGE_NAME", packageName)
                applicationContext.sendBroadcast(sonyIntent)
            } catch (_: Exception) {
            }

            // HTC Sense launcher badge broadcast
            try {
                val htcIntent = Intent("com.htc.launcher.action.SET_NOTIFICATION")
                htcIntent.putExtra("com.htc.launcher.extra.COMPONENT", "$packageName/$launcherClassName")
                htcIntent.putExtra("com.htc.launcher.extra.COUNT", count)
                applicationContext.sendBroadcast(htcIntent)
            } catch (_: Exception) {
            }
        }

        if (count == 0) {
            try {
                val nm = getSystemService(Context.NOTIFICATION_SERVICE) as NotificationManager
                nm.cancelAll()
            } catch (_: Exception) {
            }
        }
    }

    private fun getLauncherClassName(packageName: String): String? {
        val pm = applicationContext.packageManager
        val intent = Intent(Intent.ACTION_MAIN).apply {
            addCategory(Intent.CATEGORY_LAUNCHER)
            setPackage(packageName)
        }
        val resolveInfos = pm.queryIntentActivities(intent, 0)
        for (info in resolveInfos) {
            if (info.activityInfo.packageName == packageName) {
                return info.activityInfo.name
            }
        }
        return null
    }
}
