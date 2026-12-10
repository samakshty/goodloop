package app.goodloop

import androidx.compose.foundation.layout.*
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.filled.Add
import androidx.compose.material.icons.filled.Share
import androidx.compose.material3.*
import androidx.compose.runtime.*
import androidx.compose.runtime.saveable.rememberSaveable
import androidx.compose.ui.Modifier
import androidx.compose.ui.platform.LocalContext
import androidx.compose.ui.unit.dp
import org.json.JSONObject

private fun JSONObject.memberCount() = obj("_count")?.int("members") ?: 0

@Composable
fun OrgsScreen() {
    val nav = LocalNav.current
    var view by rememberSaveable { mutableStateOf("all") }
    var search by rememberSaveable { mutableStateOf("") }
    var cause by rememberSaveable { mutableStateOf("") }
    var page by rememberSaveable { mutableIntStateOf(1) }

    Screen("Organisations", back = false, fab = {
        ExtendedFloatingActionButton(
            onClick = { nav.navigate(if (Session.user == null) "login" else "createOrg") },
            icon = { Icon(Icons.Default.Add, null) },
            text = { Text("Create") },
        )
    }) {
        Column {
            Column(Modifier.padding(horizontal = 16.dp)) {
                Chips(listOf("all" to "Discover", "mine" to "My groups"), view) { view = it }
                if (view == "all") {
                    OutlinedTextField(search, { search = it; page = 1 }, Modifier.fillMaxWidth(), singleLine = true, placeholder = { Text("Search by name") })
                    Chips(listOf("" to "All") + choices(CAUSES), cause) { cause = it; page = 1 }
                }
            }
            if (view == "mine") Loaded(load = { Api.get("my-organisations") }) { data, _ ->
                val rows = data.list("memberships") + data.list("pending")
                Page {
                    if (rows.isEmpty()) item { Empty("You haven't joined any organisations yet.") }
                    items(rows.size) { i ->
                        val org = rows[i].obj("organisation") ?: return@items
                        Block({ nav.navigate("org/${org.str("slug")}") }) {
                            Title(org.str("name"))
                            Muted("${org.memberCount()} members")
                            Tag(if (rows[i].str("status") == "PENDING") "Awaiting approval" else pretty(rows[i].str("role")))
                        }
                    }
                }
            } else Loaded(search, cause, page, load = {
                kotlinx.coroutines.delay(250)
                Api.get("organisations", "q" to search, "cause" to cause, "page" to "$page")
            }) { data, _ ->
                val orgs = data.list("items")
                Page {
                    if (orgs.isEmpty()) item { Empty("No organisations found.") }
                    items(orgs.size) { i ->
                        val org = orgs[i]
                        Block({ nav.navigate("org/${org.str("slug")}") }) {
                            Title(org.str("name"))
                            Muted(org.strings("causes").joinToString { pretty(it) })
                            Text(org.str("description"), maxLines = 3)
                            Muted(listOfNotNull(org.strOrNull("address"), "${org.memberCount()} members").joinToString(" · "))
                        }
                    }
                    item { Pager(page, data.int("pageCount")) { page = it } }
                }
            }
        }
    }
}

private val joinPolicies = listOf("OPEN" to "Anyone can join", "REQUEST" to "Approve requests", "INVITE_ONLY" to "Invite only")
private val visibilities = listOf("PUBLIC" to "Public", "PRIVATE" to "Private")

fun orgFields(org: JSONObject?) = listOf(
    Field("name", "Name", initial = org?.str("name")),
    Field("description", "Description", Kind.LONG, org?.str("description")),
    Field("causes", "Causes", Kind.MULTI, org?.strings("causes"), choices(CAUSES)),
    Field("address", "Location", initial = org?.str("address")),
    Field("website", "Website (https://...)", initial = org?.str("website")),
    Field("joinPolicy", "How people join", Kind.SELECT, org?.str("joinPolicy"), joinPolicies),
    Field("visibility", "Visibility", Kind.SELECT, org?.str("visibility"), visibilities),
)

@Composable
fun CreateOrgScreen() {
    val nav = LocalNav.current
    Screen("New organisation") {
        Page {
            item { Muted("A platform admin reviews new organisations before they appear publicly.") }
            item {
                Form(orgFields(null), "Create organisation", "Created. It is now waiting for review.", { nav.popBackStack() }) {
                    Api.act("createOrganisation", null, form(it))
                }
            }
        }
    }
}

fun reportFields() = listOf(
    Field("reason", "Reason", Kind.SELECT, null, listOf("Spam", "Harassment or abuse", "Inappropriate content", "Scam or misleading", "Other").map { it to it }),
    Field("details", "Details (optional)", Kind.LONG),
)

@Composable
fun ReportButton(type: String, id: String) =
    FormButton("Report", reportFields(), "Send report", "Report sent. Thank you.") {
        Api.act("createReportForm", null, form(it + mapOf("targetType" to type, "targetId" to id)))
    }

@Composable
fun OrgScreen(slug: String) {
    val nav = LocalNav.current
    val context = LocalContext.current
    Screen("Organisation", actions = {
        IconButton({ share(context, "${Api.base}/orgs/$slug") }) { Icon(Icons.Default.Share, "Share") }
    }) {
        Loaded(slug, load = { Api.get("organisations/$slug") }) { data, reload ->
            val org = data.obj("org") ?: return@Loaded
            val orgId = org.str("id")
            val role = data.strOrNull("role")
            val events = data.list("events")
            val drives = data.list("drives")
            val members = data.list("members")
            Page {
                item { Heading(org.str("name")) }
                item {
                    Column {
                        Muted(org.strings("causes").joinToString { pretty(it) })
                        Muted(listOfNotNull(org.strOrNull("address"), "${org.int("members")} members").joinToString(" · "))
                        if (org.str("status") != "VERIFIED") Tag("${pretty(org.str("status"))}: not public")
                        if (org.flag("archived")) Tag("Archived")
                    }
                }
                item {
                    val body = json("organisationId" to orgId)
                    when (data.str("join")) {
                        "LOGIN" -> Button({ nav.navigate("login") }) { Text("Log in to join") }
                        "JOIN" -> Column {
                            ActionButton("Join", primary = true, onDone = reload) { Api.act("joinOrganisation", body) }
                            Muted("Admins of this organisation will see your name and email.")
                        }
                        "REQUEST" -> Column {
                            ActionButton("Request to join", primary = true, onDone = reload) { Api.act("requestToJoin", body) }
                            Muted("Admins of this organisation will see your name and email.")
                        }
                        "PENDING" -> Buttons {
                            Tag("Request pending")
                            ActionButton("Cancel request", onDone = reload) { Api.act("cancelRequest", body) }
                        }
                        "MEMBER" -> Buttons {
                            Tag(pretty(role.orEmpty()))
                            ActionButton("Leave", confirm = "Leave this organisation?", onDone = reload) { Api.act("leaveOrganisation", body) }
                        }
                        "INVITE_ONLY" -> Muted("This organisation is invite only.")
                        else -> Muted("This organisation isn't accepting members.")
                    }
                }
                item {
                    Buttons {
                        Button({ nav.navigate("announcements/$slug") }) { Text("Announcements") }
                        if (data.flag("chatOpen") || data.flag("isPlatformAdmin")) Button({ nav.navigate("chat/$slug") }) { Text("Chat") }
                    }
                }
                if (data.flag("isAdmin")) item {
                    Block {
                        Title("Manage")
                        Buttons {
                            val sections = listOf("members", "requests", "invites", "events", "settings", "drives", "hours", "analytics") +
                                if (role == "OWNER") listOf("audit") else emptyList()
                            sections.forEach { OutlinedButton({ nav.navigate("manage/$slug/$it") }) { Text(pretty(it)) } }
                        }
                    }
                }
                item { Text(org.str("description")) }
                org.strOrNull("website")?.let { url -> item { TextButton({ openUrl(context, url) }) { Text(url) } } }
                items(drives.size) { DriveBar(drives[it]) }
                item { Title("Upcoming events") }
                if (events.isEmpty()) item { Muted("No upcoming events yet.") }
                items(events.size) { EventCard(events[it]) }
                item { Title("Members") }
                item { Muted(if (members.isEmpty()) "No public members." else members.joinToString { m -> m.str("name") + if (m.str("role") != "MEMBER") " (${pretty(m.str("role"))})" else "" }) }
                if (Session.user != null) item { ReportButton("ORGANISATION", orgId) }
            }
        }
    }
}

@Composable
fun InviteScreen(token: String) {
    val nav = LocalNav.current
    Screen("Invitation") {
        Loaded(token, load = { Api.get("invites/$token") }) { data, _ ->
            val org = data.obj("organisation") ?: return@Loaded
            Page {
                item { Heading(org.str("name")) }
                item { Text(org.str("description")) }
                item { Muted("You are invited to join as ${pretty(data.str("role")).lowercase()}. Its admins will see your name and email.") }
                item {
                    val problem = data.strOrNull("problem")
                    when {
                        problem != null -> Text(problem, color = MaterialTheme.colorScheme.error)
                        Session.user == null -> Button({ nav.navigate("login") }) { Text("Log in to accept") }
                        else -> ActionButton("Accept invitation", primary = true, success = "Welcome!", onDone = {
                            nav.popBackStack()
                            nav.navigate("org/${org.str("slug")}")
                        }) {
                            val result = Api.act("acceptInvite", json("token" to token)) as? JSONObject
                            if (result != null && !result.flag("ok")) throw ApiException(200, result.str("error"))
                        }
                    }
                }
            }
        }
    }
}
