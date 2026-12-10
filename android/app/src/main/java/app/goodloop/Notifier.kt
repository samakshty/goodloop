package app.goodloop

import android.app.Notification
import android.app.NotificationChannel
import android.app.NotificationManager
import android.app.PendingIntent
import android.content.Context
import android.content.Intent
import androidx.work.Constraints
import androidx.work.CoroutineWorker
import androidx.work.ExistingPeriodicWorkPolicy
import androidx.work.NetworkType
import androidx.work.PeriodicWorkRequestBuilder
import androidx.work.WorkManager
import androidx.work.WorkerParameters
import java.time.Instant
import java.util.concurrent.TimeUnit

/** Phone notifications without a push service: a periodic check of the user's unread notifications. */
object Notifier {
    private const val CHANNEL = "updates"
    private const val WORK = "check-notifications"

    private fun prefs(context: Context) = context.getSharedPreferences("notify", Context.MODE_PRIVATE)

    fun createChannel(context: Context) = context.getSystemService(NotificationManager::class.java)
        .createNotificationChannel(NotificationChannel(CHANNEL, "Updates", NotificationManager.IMPORTANCE_DEFAULT))

    fun isEnabled(context: Context) = prefs(context).getBoolean("on", false)

    fun enable(context: Context) {
        prefs(context).edit().putBoolean("on", true).putString("since", Instant.now().toString()).apply()
        val work = PeriodicWorkRequestBuilder<CheckWorker>(15, TimeUnit.MINUTES)
            .setConstraints(Constraints.Builder().setRequiredNetworkType(NetworkType.CONNECTED).build())
            .build()
        WorkManager.getInstance(context).enqueueUniquePeriodicWork(WORK, ExistingPeriodicWorkPolicy.UPDATE, work)
    }

    fun disable(context: Context) {
        if (!isEnabled(context)) return
        prefs(context).edit().clear().apply()
        WorkManager.getInstance(context).cancelUniqueWork(WORK)
        context.getSystemService(NotificationManager::class.java).cancelAll()
    }

    suspend fun check(context: Context) {
        if (!isEnabled(context)) return
        val since = instant(prefs(context).getString("since", null)) ?: Instant.now()
        val fresh = Api.get("notifications").list("items")
            .filter { it.isNull("readAt") && instant(it.str("createdAt"))?.isAfter(since) == true }
        val manager = context.getSystemService(NotificationManager::class.java)
        fresh.take(5).forEach { n ->
            val id = n.str("id").hashCode()
            val tap = Intent(context, MainActivity::class.java)
                .putExtra("href", n.strOrNull("href") ?: "/notifications")
                .setFlags(Intent.FLAG_ACTIVITY_NEW_TASK or Intent.FLAG_ACTIVITY_CLEAR_TOP)
            manager.notify(
                id,
                Notification.Builder(context, CHANNEL)
                    .setSmallIcon(R.drawable.ic_notification)
                    .setContentTitle(n.str("title"))
                    .setContentText(n.str("body"))
                    .setAutoCancel(true)
                    .setContentIntent(PendingIntent.getActivity(context, id, tap, PendingIntent.FLAG_IMMUTABLE or PendingIntent.FLAG_UPDATE_CURRENT))
                    .build(),
            )
        }
        fresh.mapNotNull { instant(it.str("createdAt")) }.maxOrNull()?.let { prefs(context).edit().putString("since", it.toString()).apply() }
    }
}

class CheckWorker(context: Context, params: WorkerParameters) : CoroutineWorker(context, params) {
    override suspend fun doWork(): Result {
        // A failed check (offline, signed out) is simply retried at the next interval.
        runCatching { Notifier.check(applicationContext) }
        return Result.success()
    }
}
