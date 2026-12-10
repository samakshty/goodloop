package app.goodloop

import androidx.compose.foundation.layout.*
import androidx.compose.material3.*
import androidx.compose.runtime.*
import androidx.compose.runtime.saveable.rememberSaveable
import androidx.compose.ui.Modifier
import androidx.compose.ui.platform.LocalContext
import org.json.JSONObject

/** Manage actions answer {ok, error}; Api.act already throws for the error. */
@Composable
fun ManageScreen(slug: String, section: String) {
    var search by rememberSaveable { mutableStateOf("") }
    var hoursEvent by rememberSaveable { mutableStateOf("") }
    var from by rememberSaveable { mutableStateOf("") }
    var to by rememberSaveable { mutableStateOf("") }
    Screen(pretty(section)) {
        Loaded(slug, section, search, hoursEvent, from, to, load = {
            Api.get("organisations/$slug/$section", "q" to search, "event" to hoursEvent, "from" to from, "to" to to)
        }) { data, reload ->
            when (section) {
                "members" -> Members(data, slug, search, { search = it }, reload)
                "requests" -> Requests(data, reload)
                "invites" -> Invites(data, reload)
                "events" -> {
                    val events = data.list("events")
                    Page {
                        if (events.isEmpty()) item { Empty("No events yet. Create one from the organiser dashboard and choose this organisation.") }
                        items(events.size) { EventAdminCard(events[it], reload) }
                    }
                }
                "settings" -> Settings(data, slug, reload)
                "drives" -> Drives(data, reload)
                "hours" -> Hours(data, slug, hoursEvent, { hoursEvent = it }, reload)
                "analytics" -> Analytics(data, from, to) { a, b -> from = a; to = b }
                "audit" -> AuditList(data.list("entries"))
            }
        }
    }
}

@Composable
private fun Members(data: JSONObject, slug: String, search: String, onSearch: (String) -> Unit, reload: () -> Unit) {
    val orgId = data.str("orgId")
    val members = data.list("members")
    Page {
        item {
            FormButton(if (search.isEmpty()) "Search" else "Search: $search", listOf(Field("q", "Name or email", initial = search)), "Search") {
                onSearch(it["q"] as String)
            }
        }
        if (members.isEmpty()) item { Empty("No members found.") }
        items(members.size) { i ->
            val m = members[i]
            val controls = m.obj("controls") ?: JSONObject()
            val ref = { json("organisationId" to orgId, "memberId" to m.str("id")) }
            Block {
                Title(m.str("name"))
                Muted(m.str("email"))
                Buttons {
                    Tag(pretty(m.str("role")))
                    if (m.str("status") == "BANNED") Tag("Banned")
                }
                Buttons {
                    val roles = controls.strings("roles")
                    if (roles.isNotEmpty()) FormButton("Change role", listOf(Field("role", "Role", Kind.SELECT, m.str("role"), choices(roles))), onDone = reload) {
                        Api.act("changeMemberRole", ref().put("role", it["role"]))
                    }
                    if (controls.flag("canRemove")) ActionButton("Remove", confirm = "Remove ${m.str("name")}?", onDone = reload) { Api.act("removeMember", ref()) }
                    if (controls.flag("canBan")) ActionButton("Ban", confirm = "Ban ${m.str("name")}?", onDone = reload) { Api.act("banMember", ref()) }
                    if (controls.flag("canUnban")) ActionButton("Unban", onDone = reload) { Api.act("unbanMember", ref()) }
                    if (data.str("myRole") == "OWNER" && m.str("role") == "ADMIN" && !data.flag("archived")) {
                        FormButton("Make owner", listOf(Field("confirm", "Type \"$slug\" to confirm")), "Transfer ownership", "Ownership transferred.", reload) {
                            Api.act("transferOwnership", ref().put("confirm", it["confirm"]))
                        }
                    }
                }
            }
        }
    }
}

@Composable
private fun Requests(data: JSONObject, reload: () -> Unit) {
    val requests = data.list("requests")
    Page {
        if (requests.isEmpty()) item { Empty("No pending join requests.") }
        items(requests.size) { i ->
            val r = requests[i]
            val ref = { json("organisationId" to data.str("orgId"), "memberId" to r.str("id")) }
            Block {
                Title(r.str("name"))
                Muted("${r.str("email")} · ${date(r.str("at"))}")
                Buttons {
                    ActionButton("Approve", primary = true, onDone = reload) { Api.act("approveRequest", ref()) }
                    ActionButton("Decline", onDone = reload) { Api.act("denyRequest", ref()) }
                }
            }
        }
    }
}

@Composable
private fun Invites(data: JSONObject, reload: () -> Unit) {
    val context = LocalContext.current
    val invites = data.list("invites")
    Page {
        item {
            FormButton(
                "New invite link",
                listOf(
                    Field("role", "Joins as", Kind.SELECT, "MEMBER", choices(listOf("MEMBER", "MODERATOR"))),
                    Field("email", "Only for this email (optional)", Kind.EMAIL),
                    Field("maxUses", "Maximum uses (optional)", Kind.NUMBER),
                    Field("expiresInDays", "Expires after days (optional)", Kind.NUMBER),
                ),
                "Create",
                onDone = reload,
            ) { Api.act("createInvite", json(*(it.map { e -> e.key to e.value } + ("organisationId" to data.str("orgId"))).toTypedArray())) }
        }
        if (invites.isEmpty()) item { Empty("No invite links yet.") }
        items(invites.size) { i ->
            val v = invites[i]
            val revoked = !v.isNull("revokedAt")
            Block {
                Title(pretty(v.str("role")) + " invite")
                Muted(
                    listOfNotNull(
                        v.strOrNull("email"),
                        "Used ${v.int("uses")}" + if (v.isNull("maxUses")) "" else " of ${v.int("maxUses")}",
                        v.strOrNull("expiresAt")?.let { "expires ${date(it)}" },
                        if (revoked) "cancelled" else null,
                    ).joinToString(" · "),
                )
                if (!revoked) Buttons {
                    OutlinedButton({ share(context, "${Api.base}/invite/${v.str("token")}") }) { Text("Share link") }
                    ActionButton("Revoke", confirm = "Stop this link working?", onDone = reload) { Api.act("revokeInvite", json("inviteId" to v.str("id"))) }
                }
            }
        }
    }
}

@Composable
private fun Settings(data: JSONObject, slug: String, reload: () -> Unit) {
    val nav = LocalNav.current
    val settings = data.obj("settings") ?: return
    val orgId = data.str("orgId")
    Page {
        if (data.flag("archived")) item { Empty("This organisation is archived.") }
        else {
            item {
                Form(orgFields(settings), "Save settings", "Saved.", reload) {
                    Api.act("updateOrgSettings", json(*(it.map { e -> e.key to e.value } + ("organisationId" to orgId)).toTypedArray()))
                }
            }
            if (data.str("myRole") == "OWNER") item {
                Block {
                    Title("Archive organisation")
                    Muted("It is hidden from the public and stops accepting members.")
                    FormButton("Archive", listOf(Field("confirm", "Type \"$slug\" to confirm")), "Archive", "Archived.", { nav.popBackStack() }) {
                        Api.act("archiveOrganisation", json("organisationId" to orgId, "confirm" to it["confirm"]))
                    }
                }
            }
        }
    }
}

@Composable
private fun Drives(data: JSONObject, reload: () -> Unit) {
    val events = data.list("events")
    Page {
        if (events.isEmpty()) item { Empty("Drives belong to events. This organisation has no events yet.") }
        items(events.size) { i ->
            val e = events[i]
            val id = e.str("id")
            val drive = e.obj("drive")
            Block {
                Title(e.str("title"))
                Muted(dateTime(e.str("startsAt")))
                if (drive != null) {
                    Text("${pretty(drive.str("kind"))}: ${drive.int("collectedAmount")} of ${drive.int("goalAmount")} ${drive.str("goalLabel")}")
                }
                Buttons {
                    FormButton(
                        if (drive == null) "Set goal" else "Change goal",
                        listOf(
                            Field("kind", "Kind", Kind.SELECT, drive?.str("kind"), choices(listOf("BLOOD", "FOOD", "CLOTHES", "OTHER"))),
                            Field("goalLabel", "What is counted (e.g. units of blood)", initial = drive?.str("goalLabel")),
                            Field("goalAmount", "Goal", Kind.NUMBER, drive?.str("goalAmount")),
                        ),
                        onDone = reload,
                    ) { Api.act("saveDriveGoal", form(it + ("eventId" to id))) }
                    if (drive != null) {
                        FormButton("Update collected", listOf(Field("collectedAmount", "Collected so far", Kind.NUMBER, drive.str("collectedAmount"))), onDone = reload) {
                            Api.act("updateCollected", form(it + ("eventId" to id)))
                        }
                        ActionButton("Remove", confirm = "Remove this drive?", onDone = reload) { Api.act("removeDrive", form("eventId" to id)) }
                    }
                }
            }
        }
    }
}

@Composable
private fun Hours(data: JSONObject, slug: String, selectedId: String, select: (String) -> Unit, reload: () -> Unit) {
    val selected = data.obj("selected")
    Page {
        if (selectedId.isEmpty()) {
            val events = data.list("events")
            if (events.isEmpty()) item { Empty("Attendance can be recorded once an event has started.") }
            items(events.size) { i ->
                Block({ select(events[i].str("id")) }) {
                    Title(events[i].str("title"))
                    Muted(dateTime(events[i].str("startsAt")))
                }
            }
        } else {
            item { OutlinedButton({ select("") }) { Text("All events") } }
            val roster = selected?.list("roster").orEmpty()
            item { Heading(selected?.obj("event")?.str("title").orEmpty()) }
            item {
                SaveFileButton("Export CSV", "hours.csv", "text/csv") { Api.download("/orgs/$slug/hours/export?event=$selectedId") }
            }
            if (roster.isEmpty()) item { Empty("Nobody registered for this event.") }
            items(roster.size) { i ->
                val r = roster[i]
                Block {
                    Title(r.str("name").ifEmpty { r.str("email") })
                    Muted(
                        if (!r.flag("recorded")) "Not recorded"
                        else if (r.flag("attended")) "Attended, ${r.int("minutes") / 60} h ${r.int("minutes") % 60} min"
                        else "Did not attend",
                    )
                    FormButton(
                        "Record",
                        listOf(
                            Field("attended", "Attended", Kind.CHECK, !r.flag("recorded") || r.flag("attended")),
                            Field("hours", "Hours", Kind.NUMBER, if (r.int("minutes") > 0) (r.int("minutes") / 60.0).toString() else ""),
                        ),
                        onDone = reload,
                    ) {
                        Api.act(
                            "recordAttendance",
                            form(
                                "eventId" to selectedId,
                                "registrationId" to r.str("registrationId"),
                                "attended" to if (it["attended"] as Boolean) "on" else "off",
                                "hours" to it["hours"],
                            ),
                        )
                    }
                }
            }
        }
    }
}

@Composable
private fun Stat(label: String, value: Int) = Block {
    Heading("$value")
    Muted(label)
}

@Composable
private fun Analytics(data: JSONObject, from: String, to: String, onRange: (String, String) -> Unit) {
    val events = data.list("events")
    val growth = data.list("growth")
    val most = growth.maxOfOrNull { it.int("total") }?.coerceAtLeast(1) ?: 1
    Page {
        item {
            FormButton(
                if (from.isEmpty() && to.isEmpty()) "Last 90 days" else "${from.ifEmpty { "start" }} to ${to.ifEmpty { "today" }}",
                listOf(Field("from", "From", Kind.DATE, from), Field("to", "To", Kind.DATE, to)),
                "Show",
            ) { onRange(it["from"] as String, it["to"] as String) }
        }
        item { Stat("Active members", data.int("activeMembers")) }
        item { Stat("New members", data.int("newMembers")) }
        item { Stat("Event registrations", data.int("totalRegistrations")) }
        item { Stat("Attended, of ${data.int("recorded")} recorded", data.int("attended")) }
        if (growth.isNotEmpty()) item {
            Block {
                Title("Members by week")
                growth.takeLast(14).forEach { week ->
                    Muted("${week.str("week")}  ·  ${week.int("total")}")
                    LinearProgressIndicator(progress = { week.int("total").toFloat() / most }, Modifier.fillMaxWidth())
                }
            }
        }
        if (events.isNotEmpty()) item { Title("By event") }
        items(events.size) { i ->
            Block {
                Title(events[i].str("title"))
                Muted("${events[i].int("registrations")} registered · ${events[i].int("attended")} attended" + if (events[i].isNull("rate")) "" else " (${events[i].int("rate")}%)")
            }
        }
    }
}

@Composable
fun AuditList(entries: List<JSONObject>) = Page {
    if (entries.isEmpty()) item { Empty("Nothing recorded yet.") }
    items(entries.size) { i ->
        val e = entries[i]
        Block {
            Title(e.str("action"))
            Muted(
                listOfNotNull(
                    e.obj("actor")?.let { a -> a.strOrNull("name") ?: a.str("email") },
                    e.obj("organisation")?.str("name"),
                    dateTime(e.str("createdAt")),
                ).joinToString(" · "),
            )
        }
    }
}
