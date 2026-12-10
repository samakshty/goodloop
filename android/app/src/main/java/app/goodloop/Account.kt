package app.goodloop

import android.content.Context
import android.net.Uri
import androidx.activity.compose.rememberLauncherForActivityResult
import androidx.activity.result.contract.ActivityResultContracts
import androidx.compose.foundation.layout.*
import androidx.compose.material3.*
import androidx.compose.runtime.*
import androidx.compose.runtime.saveable.rememberSaveable
import androidx.compose.ui.unit.dp
import androidx.compose.ui.Modifier
import androidx.compose.ui.platform.LocalContext
import org.json.JSONObject

@Composable
fun MoreScreen() {
    val nav = LocalNav.current
    val context = LocalContext.current
    val user = Session.user
    val runner = rememberRunner()

    @Composable
    fun Link(label: String, onClick: () -> Unit) = OutlinedButton(onClick, Modifier.fillMaxWidth()) { Text(label) }

    Screen("More", back = false) {
        Page {
            if (user == null) {
                item { Button({ nav.navigate("login") }, Modifier.fillMaxWidth()) { Text("Log in") } }
                item { Link("Create an account") { nav.navigate("signup") } }
            } else {
                item {
                    Block {
                        Title(user.name.ifEmpty { user.email })
                        Muted("${user.email} · ${pretty(user.role)}")
                    }
                }
                item { Link("Profile and password") { nav.navigate("profile") } }
                item { Link("Privacy and my data") { nav.navigate("privacy") } }
                if (user.role == "ORGANISER") item { Link("Organiser dashboard") { nav.navigate("organiser") } }
                if (user.role == "ADMIN") item { Link("Platform admin") { nav.navigate("admin") } }
                item {
                    FormButton("Join with an invite link", listOf(Field("link", "Paste the invite link")), "Open") {
                        val token = (it["link"] as String).trim().substringBefore('?').trimEnd('/').substringAfterLast('/')
                        if (token.isEmpty()) throw ApiException(0, "Paste the invite link you were sent.")
                        nav.navigate("invite/${Uri.encode(token)}")
                    }
                }
            }
            item { Link("Contact the Grievance Officer") { nav.navigate("grievance") } }
            item { Link("Privacy Notice") { openUrl(context, "${Api.base}/privacy") } }
            item { Link("Terms") { openUrl(context, "${Api.base}/terms") } }
            if (user != null) item { Link("Log out") { runner { Session.logOut() } } }
        }
    }
}

@Composable
fun LoginScreen() {
    val nav = LocalNav.current
    Screen("Log in") {
        Page {
            item { Heading("Welcome back") }
            item {
                Form(listOf(Field("email", "Email", Kind.EMAIL), Field("password", "Password", Kind.PASSWORD)), "Log in", onDone = { nav.popBackStack() }) {
                    Api.act("loginAction", null, form("email" to (it["email"] as String).trim(), "password" to it["password"]))
                    Session.refresh()
                }
            }
            item { TextButton({ nav.popBackStack(); nav.navigate("signup") }) { Text("New here? Create an account") } }
        }
    }
}

@Composable
fun SignupScreen() {
    val nav = LocalNav.current
    val context = LocalContext.current
    var lang by rememberSaveable { mutableStateOf("en") }
    var text by remember { mutableStateOf<JSONObject?>(null) }
    var attempt by remember { mutableIntStateOf(0) }
    LaunchedEffect(lang, attempt) { runCatching { Api.get("notice", "lang" to lang) }.onSuccess { text = it }.onFailure { toast(context, it.message.orEmpty()) } }

    Screen("Create account") {
        val t = text
        val notice = t?.obj("notice")
        if (t == null || notice == null) Column(Modifier.padding(32.dp)) {
            CircularProgressIndicator()
            TextButton({ attempt++ }) { Text("Try again") }
        } else Page {
            item { TextButton({ lang = if (lang == "en") "hi" else "en" }) { Text(t.str("switchLang")) } }
            item {
                Block {
                    Title(notice.str("title"))
                    Muted(notice.str("intro"))
                    notice.list("items").forEach { Muted("• ${it.str("what")}: ${it.str("why")}") }
                    Muted(notice.str("rights"))
                    TextButton({ openUrl(context, "${Api.base}/privacy?lang=$lang") }) { Text(notice.str("link")) }
                }
            }
            item {
                val organisation = { values: Map<String, Any> -> values["accountType"] == "ORGANISER" }
                var next by remember { mutableStateOf<String?>(null) }
                Form(
                    listOf(
                        Field("accountType", "I want to join as", Kind.SELECT, null, listOf("USER" to "Volunteer", "ORGANISER" to "Organisation")),
                        Field("orgName", "Organisation name", showIf = organisation),
                        Field("state", "State", Kind.DROPDOWN, options = t.strings("states").map { it to it }, showIf = organisation),
                        Field("district", "District", showIf = organisation),
                        Field("phone", "Phone number", Kind.NUMBER, showIf = organisation),
                        Field("darpanId", "Darpan ID (like DL/2017/0123456)", showIf = organisation),
                        Field("sector", "Sector", Kind.DROPDOWN, options = t.strings("sectors").map { it to it }, showIf = organisation),
                        Field(
                            "review", "A GoodLoop admin checks these details before approving your organisation. Until then it is not public.",
                            Kind.NOTE, showIf = organisation,
                        ),
                        Field("name", "Your name"),
                        Field("email", "Email", Kind.EMAIL),
                        Field("password", "Password (8+ characters)", Kind.PASSWORD),
                        Field("dateOfBirth", "Date of birth", Kind.DATE),
                        Field("acceptNotice", t.str("account"), Kind.CHECK),
                        Field("emailNotifications", t.str("email"), Kind.CHECK),
                        Field("memberVisibility", t.str("visibility"), Kind.CHECK),
                    ),
                    "Create account",
                    "Account created.",
                    {
                        nav.popBackStack()
                        next?.let { nav.navigate(it) }
                    },
                ) { v ->
                    val values = v.mapValues { (_, value) -> if (value is Boolean) (if (value) "on" else null) else value }
                    val result = Api.act("signupAction", null, form(values + ("lang" to lang))) as? JSONObject
                    // An organisation lands on its own page, which says it is waiting for approval.
                    next = result?.strOrNull("redirect")?.let { Uri.parse(it).path }?.let(::routeFor)?.takeIf { it.startsWith("org/") }
                    Session.refresh()
                }
            }
        }
    }
}

@Composable
fun ProfileScreen() {
    val user = Session.user ?: return
    Screen("Profile") {
        Page {
            item { Muted(user.email) }
            item {
                Form(listOf(Field("name", "Name", initial = user.name)), "Save name", "Profile updated.", extra = {}) {
                    Api.act("updateProfile", null, form(it))
                    Session.refresh()
                }
            }
            item { Heading("Change password") }
            item {
                Form(
                    listOf(
                        Field("currentPassword", "Current password", Kind.PASSWORD),
                        Field("newPassword", "New password", Kind.PASSWORD),
                        Field("confirmPassword", "New password again", Kind.PASSWORD),
                    ),
                    "Change password",
                    "Password changed.",
                ) { Api.act("changePassword", null, form(it)) }
            }
        }
    }
}

/** Lets the user choose where to save a file fetched from the website. */
@Composable
fun SaveFileButton(label: String, filename: String, mime: String, content: suspend () -> String) {
    val context = LocalContext.current
    val runner = rememberRunner()
    val picker = rememberLauncherForActivityResult(ActivityResultContracts.CreateDocument(mime)) { uri ->
        if (uri != null) runner("Saved.") { write(context, uri, content()) }
    }
    OutlinedButton({ picker.launch(filename) }, enabled = !runner.busy) { Text(label) }
}

private fun write(context: Context, uri: Uri, text: String) {
    context.contentResolver.openOutputStream(uri)?.use { it.write(text.toByteArray()) } ?: throw ApiException(0, "Couldn't save the file.")
}

@Composable
fun PrivacyScreen() {
    val nav = LocalNav.current
    Screen("Privacy and my data") {
        Loaded(load = { Api.get("privacy") }) { data, reload ->
            val consents = data.list("consents")
            val memberships = data.list("memberships")
            val nominee = data.obj("nominee")
            Page {
                item { Heading("Your consents") }
                items(consents.size) { i ->
                    val c = consents[i]
                    val granted = c.flag("granted")
                    Block {
                        Text(c.str("label"))
                        ActionButton(if (granted) "Withdraw" else "Allow", onDone = reload) {
                            Api.act("setConsent", form("purpose" to c.str("purpose"), "grant" to (!granted).toString()))
                        }
                    }
                }
                if (memberships.isNotEmpty()) item { Heading("Member lists") }
                items(memberships.size) { i ->
                    val m = memberships[i]
                    val hidden = m.flag("hiddenFromList")
                    Block {
                        Title(m.obj("organisation")?.str("name").orEmpty())
                        Muted(if (hidden) "Hidden from the member list" else "Visible in the member list")
                        ActionButton(if (hidden) "Show me" else "Hide me", onDone = reload) {
                            Api.act("setHiddenFromList", form("orgId" to m.str("organisationId"), "hidden" to (!hidden).toString()))
                        }
                    }
                }
                item { Heading("Your data") }
                item { SaveFileButton("Download my data", "goodloop-my-data.json", "application/json") { Api.download("/api/me/export") } }
                item { Heading("Nominee") }
                item {
                    Block {
                        Muted("Someone who may exercise your data rights if you die or cannot act.")
                        if (nominee != null) Text("${nominee.str("name")} (${nominee.str("relationship")}), ${nominee.str("email")}")
                        Buttons {
                            FormButton(
                                if (nominee == null) "Add nominee" else "Change",
                                listOf(
                                    Field("name", "Their name", initial = nominee?.str("name")),
                                    Field("email", "Their email", Kind.EMAIL, nominee?.str("email")),
                                    Field("relationship", "Relationship", initial = nominee?.str("relationship")),
                                ),
                                onDone = reload,
                            ) { Api.act("saveNominee", null, form(it)) }
                            if (nominee != null) ActionButton("Remove", confirm = "Remove your nominee?", onDone = reload) { Api.act("removeNominee") }
                        }
                    }
                }
                item { Heading("Delete my account") }
                item {
                    Block {
                        Muted("This removes your memberships, registrations and notifications, and any events you run outside an organisation. It cannot be undone.")
                        FormButton("Delete account", listOf(Field("confirm", "Type your email to confirm", Kind.EMAIL)), "Delete forever", "Your account was deleted.", {
                            nav.popBackStack()
                        }) {
                            Api.act("deleteMyAccount", null, form(it))
                            Session.expired()
                        }
                    }
                }
            }
        }
    }
}

@Composable
fun GrievanceScreen() {
    val nav = LocalNav.current
    Screen("Grievance") {
        Page {
            item { Muted("Complain about how your data is handled, or ask for access, correction or erasure. We reply within 90 days.") }
            item {
                Form(
                    listOf(
                        Field("name", "Your name", initial = Session.user?.name),
                        Field("email", "Email", Kind.EMAIL, Session.user?.email),
                        Field("category", "About", Kind.SELECT, "OTHER", choices(listOf("ACCESS", "CORRECTION", "ERASURE", "CONSENT", "NOMINATION", "BREACH", "OTHER"))),
                        Field("message", "What happened?", Kind.LONG),
                    ),
                    "Send",
                    "Your grievance was received.",
                    { nav.popBackStack() },
                ) { Api.act("submitGrievance", null, form(it)) }
            }
        }
    }
}
