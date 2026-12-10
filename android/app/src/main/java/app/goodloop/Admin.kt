package app.goodloop

import androidx.compose.foundation.layout.*
import androidx.compose.material3.*
import androidx.compose.runtime.*
import androidx.compose.runtime.saveable.rememberSaveable
import androidx.compose.ui.Modifier

@Composable
fun AdminScreen() {
    val nav = LocalNav.current
    Screen("Platform admin") {
        Loaded(load = { Api.get("admin/overview") }) { data, reload ->
            val stats = data.obj("stats") ?: return@Loaded
            val moderation = data.obj("moderation") ?: return@Loaded
            val organisers = data.list("organisers").sortedBy { if (it.str("organiserStatus") == "PENDING") 0 else 1 }
            val organisations = data.list("organisations")
            Page {
                item {
                    Block {
                        Muted("${stats.int("users")} volunteers · ${stats.int("organisers")} organisers · ${stats.int("events")} events · ${stats.int("registrations")} registrations")
                        Text("${stats.int("pendingOrganisers")} organisers and ${moderation.int("pendingOrgs")} organisations waiting · ${moderation.int("openReports")} open reports")
                    }
                }
                item {
                    Buttons {
                        listOf("reports", "events", "users", "audit").forEach { OutlinedButton({ nav.navigate("admin/$it") }) { Text(pretty(it)) } }
                    }
                }
                item { Heading("Organisations") }
                if (organisations.isEmpty()) item { Muted("No organisations yet.") }
                items(organisations.size) { i ->
                    val o = organisations[i]
                    val status = o.str("status")
                    suspend fun change(to: String, reason: String) {
                        Api.act("setOrganisationStatus", form("orgId" to o.str("id"), "status" to to, "reason" to reason))
                    }
                    Block {
                        Tag(pretty(status))
                        Title(o.str("name"))
                        Muted(o.obj("createdBy")?.str("email").orEmpty())
                        if (o.str("darpanId").isEmpty()) Muted("No registration details")
                        else Text(
                            "Darpan ID: ${o.str("darpanId")}\nSector: ${o.str("sector")}\n" +
                                "Location: ${o.str("district")}, ${o.str("state")}\nPhone: ${o.str("phone")}",
                        )
                        o.strOrNull("statusReason")?.let { Muted("Reason: $it") }
                        Buttons {
                            OutlinedButton({ nav.navigate("org/${o.str("slug")}") }) { Text("View") }
                            if (status != "VERIFIED") ActionButton(if (status == "SUSPENDED") "Reinstate" else "Verify", primary = true, onDone = reload) { change("VERIFIED", "") }
                            val reason = listOf(Field("reason", "Reason", Kind.LONG))
                            if (status == "PENDING") FormButton("Reject", reason, "Reject", onDone = reload) { change("REJECTED", it["reason"] as String) }
                            if (status == "VERIFIED") FormButton("Suspend", reason, "Suspend", onDone = reload) { change("SUSPENDED", it["reason"] as String) }
                        }
                    }
                }
                item { Heading("Organisers") }
                if (organisers.isEmpty()) item { Muted("No organiser accounts.") }
                items(organisers.size) { i ->
                    val u = organisers[i]
                    Block {
                        Tag(pretty(u.str("organiserStatus")))
                        Title(u.str("name"))
                        Muted(u.str("email"))
                        Buttons {
                            if (u.str("organiserStatus") != "APPROVED") ActionButton("Approve", primary = true, onDone = reload) { Api.act("setOrganiserStatus", u.str("id"), "APPROVED") }
                            if (u.str("organiserStatus") != "REJECTED") ActionButton("Reject", confirm = "Reject this organiser?", onDone = reload) { Api.act("setOrganiserStatus", u.str("id"), "REJECTED") }
                        }
                    }
                }
            }
        }
    }
}

@Composable
fun AdminSectionScreen(section: String) {
    var search by rememberSaveable { mutableStateOf("") }
    Screen(pretty(section)) {
        Loaded(section, search, load = { Api.get("admin/$section", "q" to search) }) { data, reload ->
            when (section) {
                "audit" -> AuditList(data.list("entries"))
                "events" -> {
                    val events = data.list("events")
                    Page {
                        items(events.size) { i ->
                            val e = events[i]
                            Block {
                                Title(e.str("title"))
                                Muted("${pretty(e.str("cause"))} · ${e.obj("organiser")?.str("email").orEmpty()}")
                                ActionButton("Remove listing", confirm = "Remove \"${e.str("title")}\"?", onDone = reload) { Api.act("removeEvent", e.str("id")) }
                            }
                        }
                    }
                }
                "users" -> {
                    val users = data.list("users")
                    Page {
                        item {
                            FormButton(if (search.isEmpty()) "Search" else "Search: $search", listOf(Field("q", "Name or email", initial = search)), "Search") {
                                search = it["q"] as String
                            }
                        }
                        items(users.size) { i ->
                            Block {
                                Title(users[i].str("name"))
                                Muted("${users[i].str("email")} · ${pretty(users[i].str("role"))} · joined ${date(users[i].str("createdAt"))}")
                            }
                        }
                    }
                }
                "reports" -> {
                    val reports = data.list("reports")
                    Page {
                        if (reports.isEmpty()) item { Empty("No reports.") }
                        items(reports.size) { i ->
                            val r = reports[i]
                            Block {
                                Tag(pretty(r.str("status")))
                                Title("${pretty(r.str("targetType"))}: ${r.str("reason")}")
                                Text(r.str("preview"), maxLines = 5)
                                if (r.str("details").isNotEmpty()) Muted(r.str("details"))
                                Muted(listOfNotNull(r.strOrNull("reporter"), r.strOrNull("organisation"), dateTime(r.str("createdAt"))).joinToString(" · "))
                                Buttons {
                                    r.strings("actions").forEach { action ->
                                        FormButton(pretty(action), listOf(Field("note", "Note (optional)")), "Confirm", onDone = reload) {
                                            Api.act("resolveReport", form("reportId" to r.str("id"), "action" to action, "note" to it["note"]))
                                        }
                                    }
                                }
                            }
                        }
                    }
                }
            }
        }
    }
}
