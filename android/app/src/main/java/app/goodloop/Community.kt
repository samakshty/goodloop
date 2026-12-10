package app.goodloop

import android.Manifest
import android.content.Context
import android.content.pm.PackageManager
import android.os.Build
import androidx.activity.compose.rememberLauncherForActivityResult
import androidx.activity.result.contract.ActivityResultContracts
import androidx.compose.foundation.ExperimentalFoundationApi
import androidx.compose.foundation.combinedClickable
import androidx.compose.foundation.layout.*
import androidx.compose.foundation.lazy.LazyColumn
import androidx.compose.foundation.lazy.rememberLazyListState
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.automirrored.filled.Send
import androidx.compose.material3.*
import androidx.compose.runtime.*
import androidx.compose.runtime.saveable.rememberSaveable
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.platform.LocalContext
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.unit.dp
import kotlinx.coroutines.delay
import org.json.JSONObject

@Composable
fun FeedScreen() {
    val nav = LocalNav.current
    var page by rememberSaveable { mutableIntStateOf(1) }
    Screen("Community feed") {
        Loaded(page, load = { Api.get("feed", "page" to "$page") }) { data, _ ->
            val items = data.list("items")
            Page {
                if (!data.flag("joined")) item { Empty("Join an organisation to see its news here.") }
                else if (items.isEmpty()) item { Empty("Nothing new yet.") }
                items(items.size) { i ->
                    val it = items[i]
                    val event = it.str("kind") == "event"
                    Block({ nav.navigate(if (event) "event/${it.str("id")}" else "announcements/${it.str("orgSlug")}") }) {
                        Muted("${it.str("orgName")} · " + if (event) "Event, ${dateTime(it.str("startsAt"))}" else "Announcement, ${date(it.str("at"))}")
                        Title(it.str("title"))
                        Text(it.str("body"), maxLines = 4)
                    }
                }
                item {
                    Row(Modifier.fillMaxWidth(), Arrangement.SpaceBetween) {
                        TextButton({ page-- }, enabled = page > 1) { Text("Newer") }
                        TextButton({ page++ }, enabled = data.flag("hasMore")) { Text("Older") }
                    }
                }
            }
        }
    }
}

private fun announcementFields(item: JSONObject?) =
    listOf(Field("title", "Title", initial = item?.str("title")), Field("body", "Message", Kind.LONG, item?.str("body")))

@Composable
fun AnnouncementsScreen(slug: String) {
    var page by rememberSaveable { mutableIntStateOf(1) }
    Screen("Announcements") {
        Loaded(slug, page, load = { Api.get("organisations/$slug/announcements", "page" to "$page") }) { data, reload ->
            val items = data.list("items")
            val canManage = data.flag("canManage")
            Page {
                if (canManage) item {
                    FormButton("Post announcement", announcementFields(null), "Post", onDone = reload) {
                        Api.act("createAnnouncement", data.str("orgId"), null, form(it))
                    }
                }
                if (items.isEmpty()) item { Empty("No announcements yet.") }
                items(items.size) { i ->
                    val a = items[i]
                    val id = a.str("id")
                    Block {
                        if (a.flag("pinned")) Tag("Pinned")
                        Title(a.str("title"))
                        Muted("${a.str("author")} · ${dateTime(a.str("createdAt"))}")
                        Text(a.str("body"))
                        Buttons {
                            if (canManage) {
                                FormButton("Edit", announcementFields(a), onDone = reload) { Api.act("updateAnnouncement", id, null, form(it)) }
                                ActionButton(if (a.flag("pinned")) "Unpin" else "Pin", onDone = reload) { Api.act("setAnnouncementPinned", id, !a.flag("pinned")) }
                                ActionButton("Delete", confirm = "Delete this announcement?", onDone = reload) { Api.act("deleteAnnouncement", id) }
                            }
                            if (Session.user != null) ReportButton("ANNOUNCEMENT", id)
                        }
                    }
                }
                item { Pager(data.int("page"), data.int("pages")) { page = it } }
            }
        }
    }
}

private fun checked(result: Any?): JSONObject {
    val o = result as? JSONObject ?: throw ApiException(200, "Something went wrong.")
    if (!o.flag("ok")) throw ApiException(200, o.str("error").ifEmpty { "Something went wrong." })
    return o
}

@Composable
fun ChatScreen(slug: String) = Screen("Chat") {
    Loaded(slug, load = { Api.get("organisations/$slug/chat") }) { info, _ ->
        if (!info.flag("open")) Empty("Chat is not available for this organisation right now.") else ChatRoom(info)
    }
}

@OptIn(ExperimentalFoundationApi::class)
@Composable
private fun ChatRoom(info: JSONObject) {
    val orgId = info.str("orgId")
    val messages = remember { mutableStateListOf<JSONObject>() }
    var text by rememberSaveable { mutableStateOf("") }
    var selected by remember { mutableStateOf<JSONObject?>(null) }
    var problem by remember { mutableStateOf<String?>(null) }
    var version by remember { mutableIntStateOf(0) }
    val runner = rememberRunner()
    val listState = rememberLazyListState()
    var hasMore by remember { mutableStateOf(false) }

    // Poll for new messages while the screen is open, as the website does.
    LaunchedEffect(orgId, version) {
        messages.clear()
        while (true) {
            try {
                val query = json("orgId" to orgId)
                messages.lastOrNull()?.let { query.put("after", it.str("id")) }
                val first = messages.isEmpty()
                val result = checked(Api.act("listMessages", query))
                if (first) hasMore = result.flag("hasMore")
                val fresh = result.list("messages").filter { m -> messages.none { it.str("id") == m.str("id") } }
                if (fresh.isNotEmpty()) {
                    messages.addAll(fresh)
                    listState.scrollToItem(messages.size - 1)
                    runCatching { Api.act("markChatRead", orgId) }
                }
                problem = null
            } catch (e: ApiException) {
                problem = e.message
            }
            delay(4000)
        }
    }

    Column(Modifier.fillMaxSize().imePadding()) {
        Column(Modifier.padding(horizontal = 16.dp)) {
            Muted("Members see your name and messages. Platform admins can read them if reported. Press and hold a message for options.")
            problem?.let { Text(it, color = MaterialTheme.colorScheme.error) }
        }
        LazyColumn(Modifier.weight(1f).fillMaxWidth(), listState, contentPadding = PaddingValues(12.dp), verticalArrangement = Arrangement.spacedBy(8.dp)) {
            if (hasMore) item {
                TextButton({
                    runner {
                        val oldest = messages.firstOrNull() ?: return@runner
                        val result = checked(Api.act("listMessages", json("orgId" to orgId, "before" to oldest.str("id"))))
                        messages.addAll(0, result.list("messages").filter { m -> messages.none { it.str("id") == m.str("id") } })
                        hasMore = result.flag("hasMore")
                    }
                }, Modifier.fillMaxWidth()) { Text("Load earlier messages") }
            }
            items(messages.size) { i ->
                val m = messages[i]
                val author = m.obj("author") ?: return@items
                val mine = author.str("id") == info.str("meId")
                Box(Modifier.fillMaxWidth(), if (mine) Alignment.CenterEnd else Alignment.CenterStart) {
                    Surface(
                        color = if (mine) MaterialTheme.colorScheme.primaryContainer else MaterialTheme.colorScheme.surfaceVariant,
                        shape = MaterialTheme.shapes.large,
                        modifier = Modifier.widthIn(max = 300.dp).combinedClickable(onClick = {}, onLongClick = { if (!m.flag("deleted")) selected = m }),
                    ) {
                        Column(Modifier.padding(10.dp)) {
                            if (!mine) Text(author.str("name"), fontWeight = FontWeight.SemiBold, style = MaterialTheme.typography.labelMedium)
                            Text(if (m.flag("deleted")) "Message removed" else m.str("body"))
                            Muted(dateTime(m.str("createdAt")))
                        }
                    }
                }
            }
        }
        if (info.flag("canSend")) Row(Modifier.fillMaxWidth().padding(8.dp), verticalAlignment = Alignment.CenterVertically) {
            OutlinedTextField(text, { text = it }, Modifier.weight(1f), placeholder = { Text("Message") }, maxLines = 4)
            IconButton(
                {
                    runner {
                        val sent = checked(Api.act("sendMessage", orgId, text.trim())).obj("message")
                        if (sent != null && messages.none { it.str("id") == sent.str("id") }) messages.add(sent)
                        text = ""
                        listState.scrollToItem((messages.size - 1).coerceAtLeast(0))
                    }
                },
                enabled = text.isNotBlank() && !runner.busy,
            ) { Icon(Icons.AutoMirrored.Filled.Send, "Send") }
        } else Box(Modifier.padding(16.dp)) { Muted(info.str("notice")) }
    }

    selected?.let { m ->
        val author = m.obj("author") ?: return@let
        val mine = author.str("id") == info.str("meId")
        val close = { selected = null }
        AlertDialog(
            onDismissRequest = close,
            title = { Text(author.str("name")) },
            text = {
                Column {
                    if (mine || info.flag("canModerate")) ActionButton("Delete message", confirm = "Delete this message?", onDone = { close(); version++ }) {
                        checked(Api.act("deleteMessage", m.str("id")))
                    }
                    if (!mine) FormButton("Report message", listOf(reportFields().first()), "Send report", "Report sent.", close) {
                        checked(Api.act("reportMessage", m.str("id"), it["reason"]))
                    }
                    if (!mine && info.flag("canModerate")) {
                        FormButton("Mute member", listOf(Field("minutes", "For", Kind.SELECT, null, listOf("60" to "1 hour", "1440" to "1 day", "10080" to "1 week"))), "Mute", "Member muted.", close) {
                            checked(Api.act("muteMember", orgId, author.str("id"), (it["minutes"] as String).toInt()))
                        }
                        ActionButton("Unmute", success = "Member unmuted.", onDone = close) { checked(Api.act("unmuteMember", orgId, author.str("id"))) }
                        ActionButton("Ban from chat", confirm = "Ban this member from chat?", success = "Banned from chat.", onDone = close) {
                            checked(Api.act("setChatBan", orgId, author.str("id"), true))
                        }
                        ActionButton("Lift chat ban", success = "Chat ban lifted.", onDone = close) { checked(Api.act("setChatBan", orgId, author.str("id"), false)) }
                    }
                }
            },
            confirmButton = { TextButton(close) { Text("Close") } },
        )
    }
}

/** Turns on phone notifications, requesting Android's permission first where needed. */
@Composable
private fun rememberEnableNotifications(onDenied: () -> Unit = {}, onEnabled: () -> Unit): () -> Unit {
    val context = LocalContext.current
    val permission = rememberLauncherForActivityResult(ActivityResultContracts.RequestPermission()) { granted ->
        if (granted) {
            Notifier.enable(context)
            onEnabled()
        } else {
            toast(context, "Allow notifications for GoodLoop in your phone's settings.")
            onDenied()
        }
    }
    return {
        if (Build.VERSION.SDK_INT >= 33 && context.checkSelfPermission(Manifest.permission.POST_NOTIFICATIONS) != PackageManager.PERMISSION_GRANTED) {
            permission.launch(Manifest.permission.POST_NOTIFICATIONS)
        } else {
            Notifier.enable(context)
            onEnabled()
        }
    }
}

/** Offered once after logging in; the switch on the Alerts tab changes it later. */
@Composable
fun AskForNotifications() {
    val context = LocalContext.current
    val prefs = remember { context.getSharedPreferences("asked", Context.MODE_PRIVATE) }
    var asking by remember { mutableStateOf(!prefs.getBoolean("notifications", false) && !Notifier.isEnabled(context)) }
    val done = {
        prefs.edit().putBoolean("notifications", true).apply()
        asking = false
    }
    val enable = rememberEnableNotifications(onDenied = done, onEnabled = done)
    if (asking) AlertDialog(
        onDismissRequest = done,
        title = { Text("Stay in the loop?") },
        text = { Text("Get a notification on this phone for announcements and updates from your groups. GoodLoop checks about every 15 minutes.") },
        confirmButton = { TextButton({ enable() }) { Text("Notify me") } },
        dismissButton = { TextButton(done) { Text("Not now") } },
    )
}

@Composable
private fun PhoneNotifications() {
    val context = LocalContext.current
    var on by remember { mutableStateOf(Notifier.isEnabled(context)) }
    val enable = rememberEnableNotifications { on = true }
    Block {
        Row(verticalAlignment = Alignment.CenterVertically) {
            Column(Modifier.weight(1f)) {
                Title("Notify me on this phone")
                Muted("GoodLoop checks about every 15 minutes, so alerts can arrive a little late.")
            }
            Switch(on, { wanted ->
                if (wanted) enable() else { Notifier.disable(context); on = false }
            })
        }
    }
}

@Composable
fun AlertsScreen() {
    val nav = LocalNav.current
    var page by rememberSaveable { mutableIntStateOf(1) }
    Screen("Notifications", back = false) {
        Loaded(page, load = { Api.get("notifications", "page" to "$page") }) { data, reload ->
            val items = data.list("items")
            val runner = rememberRunner()
            Page {
                item { PhoneNotifications() }
                if (items.any { it.isNull("readAt") }) item {
                    ActionButton("Mark all as read", onDone = { Session.unread = 0; reload() }) { Api.act("markAllNotificationsRead") }
                }
                if (items.isEmpty()) item { Empty("You're all caught up.") }
                items(items.size) { i ->
                    val n = items[i]
                    val unread = n.isNull("readAt")
                    Block({
                        runner(onDone = {
                            val href = n.strOrNull("href")
                            if (href != null) routeFor(href).let { if (it != "alerts") nav.navigate(it) else reload() } else reload()
                        }) { if (unread) Api.act("markNotificationRead", form("id" to n.str("id"))) }
                    }) {
                        if (unread) Tag("New")
                        Title(n.str("title"))
                        if (n.str("body").isNotEmpty()) Text(n.str("body"))
                        Muted(dateTime(n.str("createdAt")))
                    }
                }
                item { Pager(data.int("page"), data.int("pages")) { page = it } }
            }
        }
    }
}
