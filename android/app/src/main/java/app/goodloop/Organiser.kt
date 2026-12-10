package app.goodloop

import androidx.compose.ui.unit.dp
import androidx.compose.foundation.layout.*
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.filled.Add
import androidx.compose.material3.*
import androidx.compose.runtime.*
import androidx.compose.ui.Modifier
import androidx.compose.ui.platform.LocalContext
import org.json.JSONObject

/** Edit, publish, duplicate and delete: shared by the organiser dashboard and an organisation's event list. */
@Composable
fun EventAdminCard(event: JSONObject, reload: () -> Unit) {
    val nav = LocalNav.current
    val id = event.str("id")
    val status = event.str("status")
    val registered = event.obj("_count")?.int("registrations") ?: 0
    Block {
        Tag(pretty(status))
        Title(event.str("title"))
        Muted(dateTime(event.str("startsAt")))
        Muted(event.str("address"))
        Muted("$registered registered" + if (event.isNull("capacity")) "" else " of ${event.int("capacity")}")
        Buttons {
            OutlinedButton({ nav.navigate("roster/$id") }) { Text("Volunteers") }
            OutlinedButton({ nav.navigate("editEvent/$id") }) { Text("Edit") }
            if (status != "PUBLISHED") ActionButton("Publish", onDone = reload) { Api.act("setEventStatus", id, "PUBLISHED") }
            if (status == "PUBLISHED") ActionButton("Cancel event", confirm = "Cancel this event?", onDone = reload) { Api.act("setEventStatus", id, "CANCELLED") }
            ActionButton("Duplicate", success = "Duplicated.", onDone = reload) { Api.act("duplicateEvent", id) }
            ActionButton("Delete", confirm = "Delete this event and its registrations?", onDone = reload) { Api.act("deleteEvent", id) }
        }
    }
}

@Composable
fun OrganiserScreen() {
    val nav = LocalNav.current
    var approved by remember { mutableStateOf(false) }
    Screen("Organiser", fab = {
        if (approved) ExtendedFloatingActionButton(onClick = { nav.navigate("newEvent") }, icon = { Icon(Icons.Default.Add, null) }, text = { Text("New event") })
    }) {
        Loaded(load = { Api.get("organiser") }) { data, reload ->
            val status = data.str("status")
            LaunchedEffect(status) { approved = status == "APPROVED" }
            val events = data.list("events")
            Page {
                if (status == "REJECTED") item { Empty("Your organiser application was not approved.") }
                else if (status != "APPROVED") item { Empty("Your organiser account is waiting for approval. This usually takes 1-2 days.") }
                else {
                    item { Muted("${events.size} events · ${events.sumOf { it.obj("_count")?.int("registrations") ?: 0 }} registrations") }
                    if (events.isEmpty()) item { Empty("Create your first event.") }
                    items(events.size) { EventAdminCard(events[it], reload) }
                    item { Spacer(Modifier.height(72.dp)) } // keeps the last card clear of the New event button
                }
            }
        }
    }
}

@Composable
fun EventFormScreen(id: String?) {
    Screen(if (id == null) "New event" else "Edit event") {
        if (id == null) Loaded(load = { Api.get("organiser/options") }) { data, _ -> EventForm(null, data.list("organisations")) }
        else Loaded(id, load = { Api.get("managed-events/$id") }) { data, _ -> EventForm(data.obj("event"), data.list("organisations")) }
    }
}

@Composable
private fun EventForm(event: JSONObject?, organisations: List<JSONObject>) {
    val nav = LocalNav.current
    var lat by remember { mutableDoubleStateOf(event?.optDouble("lat") ?: 28.6139) }
    var lng by remember { mutableDoubleStateOf(event?.optDouble("lng") ?: 77.2090) }
    var picked by remember { mutableStateOf(event != null) }
    val current = event?.strOrNull("organisationId").orEmpty()
    val fields = listOf(
        Field("title", "Title", initial = event?.str("title")),
        Field("description", "Description", Kind.LONG, event?.str("description")),
        Field("cause", "Cause", Kind.SELECT, event?.str("cause"), choices(CAUSES)),
        Field("startsAt", "Starts", Kind.DATETIME, event?.str("startsAt")),
        Field("endsAt", "Ends (optional)", Kind.DATETIME, event?.str("endsAt")),
        Field("address", "Address", initial = event?.str("address")),
        Field("capacity", "Capacity (blank for no limit)", Kind.NUMBER, event?.str("capacity")),
        Field("status", "Visibility", Kind.SELECT, event?.str("status"), listOf("PUBLISHED" to "Published", "DRAFT" to "Draft", "CANCELLED" to "Cancelled")),
        Field("organisationId", "Organisation", Kind.SELECT, current, listOf("" to "Independent") + organisations.map { it.str("id") to it.str("name") }),
    )
    Page {
        item {
            Form(fields, if (event == null) "Create event" else "Save changes", "Saved.", { nav.popBackStack() }, extra = {
                Muted(if (picked) "Tap the map to move the pin." else "Tap the map to mark where the event happens.")
                MapBox(lat, lng) { a, b -> lat = a; lng = b; picked = true }
            }) {
                if (!picked) throw ApiException(0, "Please select a location on the map.")
                val values = form(it + mapOf("lat" to lat, "lng" to lng))
                if (event == null) Api.act("createEvent", null, values) else Api.act("updateEvent", event.str("id"), null, values)
            }
        }
    }
}

private fun csv(value: String) = "\"" + (if (value.firstOrNull() in listOf('=', '+', '-', '@')) "'$value" else value).replace("\"", "\"\"") + "\""

@Composable
fun RosterScreen(id: String) {
    val context = LocalContext.current
    Screen("Volunteers") {
        Loaded(id, load = { Api.get("managed-events/$id") }) { data, reload ->
            val event = data.obj("event") ?: return@Loaded
            val people = data.list("registrations")
            Page {
                item { Heading(event.str("title")) }
                item { Muted("${people.size} registered · ${dateTime(event.str("startsAt"))}") }
                if (people.isEmpty()) item { Empty("No volunteers to show yet.") }
                else item {
                    SaveFileButton("Export CSV", "volunteers.csv", "text/csv") {
                        "Name,Email,Registered\n" + people.joinToString("\n") { csv(it.str("userName")) + "," + csv(it.str("userEmail")) + "," + csv(dateTime(it.str("createdAt"))) }
                    }
                }
                items(people.size) { i ->
                    val p = people[i]
                    Block {
                        Title(p.str("userName").ifEmpty { "Volunteer" })
                        Muted(p.str("userEmail"))
                        Buttons {
                            OutlinedButton({ openUrl(context, "mailto:${p.str("userEmail")}") }) { Text("Email") }
                            ActionButton("Decline", confirm = "Remove this volunteer from the event?", onDone = reload) {
                                Api.act("declineRegistration", id, p.str("id"))
                            }
                        }
                    }
                }
            }
        }
    }
}
