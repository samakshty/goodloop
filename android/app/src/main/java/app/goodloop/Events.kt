package app.goodloop

import android.content.Context
import android.content.Intent
import android.net.Uri
import android.provider.CalendarContract
import androidx.compose.foundation.layout.*
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.automirrored.filled.List
import androidx.compose.material.icons.filled.Map
import androidx.compose.material.icons.filled.Search
import androidx.compose.material.icons.filled.Share
import androidx.compose.material.icons.filled.Tune
import androidx.compose.material3.*
import androidx.compose.runtime.*
import androidx.compose.runtime.saveable.rememberSaveable
import androidx.compose.ui.Modifier
import androidx.compose.ui.platform.LocalContext
import androidx.compose.ui.unit.dp
import org.json.JSONObject

fun open(context: Context, intent: Intent) {
    runCatching { context.startActivity(intent.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK)) }
        .onFailure { toast(context, "No app can open this.") }
}

fun openUrl(context: Context, url: String) = open(context, Intent(Intent.ACTION_VIEW, Uri.parse(url)))

fun share(context: Context, text: String) = open(
    context,
    Intent.createChooser(Intent(Intent.ACTION_SEND).setType("text/plain").putExtra(Intent.EXTRA_TEXT, text), "Share"),
)

@Composable
fun EventCard(event: JSONObject, extra: @Composable () -> Unit = {}) {
    val nav = LocalNav.current
    Block({ nav.navigate("event/${event.str("id")}") }) {
        Tag(pretty(event.str("cause")))
        Title(event.str("title"))
        Muted(dateTime(event.str("startsAt")))
        Muted(event.str("address"))
        event.obj("organisation")?.let { Muted("By ${it.str("name")}") }
        extra()
    }
}

@Composable
fun EventsScreen() {
    var search by rememberSaveable { mutableStateOf("") }
    var place by rememberSaveable { mutableStateOf("") }
    var cause by rememberSaveable { mutableStateOf("") }
    var sort by rememberSaveable { mutableStateOf("soonest") }
    var from by rememberSaveable { mutableStateOf("") }
    var to by rememberSaveable { mutableStateOf("") }
    var page by rememberSaveable { mutableIntStateOf(1) }
    var filters by remember { mutableStateOf(false) }
    var showMap by rememberSaveable { mutableStateOf(false) }
    val nav = LocalNav.current

    Screen("GoodLoop · सेवा", back = false, actions = {
        IconButton({ showMap = !showMap }) { Icon(if (showMap) Icons.AutoMirrored.Filled.List else Icons.Default.Map, if (showMap) "List" else "Map") }
        IconButton({ filters = true }) { Icon(Icons.Default.Tune, "Filters") }
    }) {
        Column {
            Column(Modifier.padding(horizontal = 16.dp)) {
                OutlinedTextField(
                    search, { search = it; page = 1 }, Modifier.fillMaxWidth(), singleLine = true,
                    placeholder = { Text("Search volunteering events") }, leadingIcon = { Icon(Icons.Default.Search, null) },
                )
                Chips(listOf("" to "All") + choices(CAUSES), cause) { cause = it; page = 1 }
            }
            Loaded(search, place, cause, sort, from, to, page, load = {
                // A short pause so typing doesn't send a request per letter.
                kotlinx.coroutines.delay(250)
                Api.get("events", "q" to search, "location" to place, "cause" to cause, "sort" to sort, "from" to from, "to" to to, "page" to "$page")
            }) { data, _ ->
                val events = data.list("events")
                if (showMap) PinsMap(
                    events.map { ev -> Pin(ev.optDouble("lat"), ev.optDouble("lng"), ev.str("title")) { nav.navigate("event/${ev.str("id")}") } },
                    Modifier.fillMaxSize(),
                ) else Page {
                    item { DonationWarning() }
                    item { Muted("${data.int("total")} opportunities") }
                    if (events.isEmpty()) item { Empty("Nothing matches yet. Try changing the filters.") }
                    items(events.size) { EventCard(events[it]) }
                    item { Pager(data.int("page"), data.int("pageCount")) { page = it } }
                }
            }
        }
    }
    if (filters) FormDialog(
        "Filters",
        listOf(
            Field("location", "Place", initial = place),
            Field("sort", "Sort by", Kind.SELECT, sort, listOf("soonest" to "Soonest", "newest" to "Newest", "recommended" to "For you")),
            Field("from", "From date", Kind.DATE, from),
            Field("to", "To date", Kind.DATE, to),
        ),
        "Apply",
        { filters = false },
    ) {
        place = it["location"] as String
        sort = it["sort"] as String
        from = it["from"] as String
        to = it["to"] as String
        page = 1
    }
}

@Composable
fun DriveBar(drive: JSONObject) {
    val goal = drive.int("goalAmount").coerceAtLeast(1)
    val got = drive.int("collectedAmount")
    Block {
        Title("${pretty(drive.str("kind"))} drive")
        LinearProgressIndicator(progress = { (got.toFloat() / goal).coerceIn(0f, 1f) }, Modifier.fillMaxWidth())
        Muted("$got of $goal ${drive.str("goalLabel")}")
    }
}

@Composable
fun EventScreen(id: String) {
    val nav = LocalNav.current
    val context = LocalContext.current
    Screen("Event", actions = {
        IconButton({ share(context, "${Api.base}/events/$id") }) { Icon(Icons.Default.Share, "Share") }
    }) {
        Loaded(id, load = { Api.get("events/$id") }) { data, reload ->
            val event = data.obj("event") ?: return@Loaded
            val state = data.obj("state")
            val capacity = if (event.isNull("capacity")) null else event.int("capacity")
            val left = capacity?.let { (it - data.int("registrationCount")).coerceAtLeast(0) }
            Page {
                item { Tag(pretty(event.str("cause"))) }
                item { Heading(event.str("title")) }
                item { DonationWarning() }
                item {
                    Block {
                        Title(dateTime(event.str("startsAt")))
                        event.strOrNull("endsAt")?.let { Muted("Ends ${dateTime(it)}") }
                        Text(event.str("address"))
                        Muted(if (left == null) "Open to everyone" else if (left == 0) "No spots left" else "$left spots left")
                        Muted("Organised by ${data.strOrNull("organiserName") ?: "a GoodLoop organiser"}")
                    }
                }
                item {
                    when {
                        state == null -> {}
                        !state.flag("signedIn") -> Button({ nav.navigate("login") }, Modifier.fillMaxWidth()) { Text("Log in to register") }
                        state.flag("isOrganiser") -> Muted("You are organising this event.")
                        state.flag("registered") -> Buttons {
                            Tag("You're registered")
                            ActionButton("Cancel registration", confirm = "Cancel your registration?", onDone = reload) { Api.act("cancelRegistration", id) }
                        }
                        state.flag("ended") -> Muted("This event has ended.")
                        state.flag("full") -> Muted("This event is full.")
                        else -> Column {
                            ActionButton("Register to volunteer", primary = true, success = "You're in!", onDone = reload) { Api.act("registerInterest", id) }
                            Muted("When you register, the organiser sees your name and email so they can contact you.")
                        }
                    }
                }
                data.obj("drive")?.let { drive -> item { DriveBar(drive) } }
                item { Title("About this opportunity") }
                item { Text(event.str("description")) }
                item { MapBox(event.optDouble("lat"), event.optDouble("lng")) }
                item {
                    Buttons {
                        OutlinedButton({
                            openUrl(context, "geo:0,0?q=${event.optDouble("lat")},${event.optDouble("lng")}(${Uri.encode(event.str("title"))})")
                        }) { Text("Directions") }
                        OutlinedButton({
                            val start = instant(event.str("startsAt"))?.toEpochMilli() ?: return@OutlinedButton
                            open(
                                context,
                                Intent(Intent.ACTION_INSERT, CalendarContract.Events.CONTENT_URI)
                                    .putExtra(CalendarContract.Events.TITLE, event.str("title"))
                                    .putExtra(CalendarContract.Events.EVENT_LOCATION, event.str("address"))
                                    .putExtra(CalendarContract.EXTRA_EVENT_BEGIN_TIME, start)
                                    .putExtra(CalendarContract.EXTRA_EVENT_END_TIME, instant(event.strOrNull("endsAt"))?.toEpochMilli() ?: (start + 3_600_000)),
                            )
                        }) { Text("Add to calendar") }
                        event.obj("organisation")?.let { org ->
                            OutlinedButton({ nav.navigate("org/${org.str("slug")}") }) { Text(org.str("name")) }
                        }
                    }
                }
            }
        }
    }
}

@Composable
fun MineScreen() {
    val nav = LocalNav.current
    var tab by rememberSaveable { mutableStateOf("upcoming") }
    Screen("My seva", back = false) {
        Loaded(load = { Api.get("registrations") }) { data, reload ->
            val now = java.time.Instant.now()
            val (past, upcoming) = data.list("registrations").partition { r ->
                val e = r.obj("event")
                (instant(e?.strOrNull("endsAt")) ?: instant(e?.str("startsAt")))?.isBefore(now) == true
            }
            val hours = data.obj("hours")
            Page {
                if (hours != null && hours.int("events") > 0) item {
                    Block {
                        Heading("${hours.int("minutes") / 60} h ${hours.int("minutes") % 60} min")
                        Muted("volunteered across ${hours.int("events")} events. Thank you for showing up.")
                    }
                }
                item {
                    Buttons {
                        OutlinedButton({ nav.navigate("feed") }) { Text("Community feed") }
                        OutlinedButton({ nav.navigate("orgs") }) { Text("My groups") }
                    }
                }
                item { Chips(listOf("upcoming" to "Upcoming (${upcoming.size})", "past" to "Past (${past.size})"), tab) { tab = it } }
                val shown = if (tab == "past") past else upcoming
                if (shown.isEmpty()) item { Empty(if (tab == "past") "No past events yet." else "No upcoming events. Find one on the Events tab.") }
                items(shown.size) { i ->
                    val event = shown[i].obj("event") ?: return@items
                    EventCard(event) {
                        if (event.str("status") == "CANCELLED") Text("This event was cancelled.", color = MaterialTheme.colorScheme.error)
                        if (tab == "upcoming") ActionButton("Cancel registration", confirm = "Cancel your registration?", onDone = reload) {
                            Api.act("cancelRegistration", event.str("id"))
                        }
                    }
                }
            }
        }
    }
}
