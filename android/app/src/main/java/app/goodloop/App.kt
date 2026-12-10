package app.goodloop

import android.app.Application
import android.content.Context
import android.content.Intent
import android.os.Bundle
import androidx.activity.ComponentActivity
import androidx.activity.compose.setContent
import androidx.activity.enableEdgeToEdge
import androidx.compose.foundation.layout.padding
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.filled.*
import androidx.compose.material3.*
import androidx.compose.runtime.*
import androidx.compose.ui.Modifier
import androidx.navigation.NavGraph.Companion.findStartDestination
import androidx.navigation.compose.NavHost
import androidx.navigation.compose.composable
import androidx.navigation.compose.currentBackStackEntryAsState
import androidx.navigation.compose.rememberNavController
import org.json.JSONObject

class GoodLoopApp : Application() {
    override fun onCreate() {
        super.onCreate()
        Api.init(this)
        Session.init(this)
        Notifier.createChannel(this)
    }
}

/** The signed-in user, shared by every screen. */
object Session {
    class User(val id: String, val name: String, val email: String, val role: String, val organiserStatus: String)

    private lateinit var app: Application
    var user by mutableStateOf<User?>(null)
        private set
    var unread by mutableIntStateOf(0)

    private val cache get() = app.getSharedPreferences("me", Context.MODE_PRIVATE)

    private fun parse(o: JSONObject) = User(o.str("id"), o.str("name"), o.str("email"), o.str("role"), o.str("organiserStatus"))

    fun init(application: Application) {
        app = application
        // Show the last known user straight away, so starting offline doesn't look like being logged out.
        user = cache.getString("user", null)?.let { runCatching { parse(JSONObject(it)) }.getOrNull() }
    }

    suspend fun refresh() {
        val me = Api.get("me")
        val found = me.obj("user")
        user = found?.let(::parse)
        unread = me.int("unread")
        cache.edit().putString("user", found?.toString()).apply()
        if (user == null) Notifier.disable(app)
    }

    /** The server no longer accepts our cookie. */
    fun expired() {
        cache.edit().clear().apply()
        if (user == null) return
        user = null
        unread = 0
        Api.forgetSession()
        Notifier.disable(app)
    }

    suspend fun logOut() {
        runCatching { Api.act("signOut") }
        expired()
        Api.forgetSession()
    }
}

class MainActivity : ComponentActivity() {
    private var pendingRoute by mutableStateOf<String?>(null)

    override fun onCreate(savedInstanceState: Bundle?) {
        super.onCreate(savedInstanceState)
        enableEdgeToEdge()
        if (savedInstanceState == null) pendingRoute = routeFrom(intent)
        setContent { GoodLoopTheme { Root(pendingRoute) { pendingRoute = null } } }
    }

    override fun onNewIntent(intent: Intent) {
        super.onNewIntent(intent)
        pendingRoute = routeFrom(intent)
    }

    private fun routeFrom(intent: Intent?): String? =
        (intent?.getStringExtra("href") ?: intent?.data?.path)?.let(::routeFor)
}

/** Maps a website path (from a notification or a link) to a screen. */
fun routeFor(href: String): String {
    val parts = href.substringBefore('?').trim('/').split('/')
    return when {
        parts[0] == "events" && parts.size == 2 -> "event/${parts[1]}"
        parts[0] == "orgs" && parts.size == 2 -> "org/${parts[1]}"
        parts[0] == "orgs" && parts.size == 3 && parts[2] == "announcements" -> "announcements/${parts[1]}"
        parts[0] == "orgs" && parts.size == 3 && parts[2] == "chat" -> "chat/${parts[1]}"
        parts[0] == "invite" && parts.size == 2 -> "invite/${parts[1]}"
        parts[0] == "organiser" -> "organiser"
        else -> "alerts"
    }
}

private val tabs = listOf(
    Triple("events", "Events", Icons.Default.Event),
    Triple("orgs", "Groups", Icons.Default.Groups),
    Triple("mine", "My seva", Icons.Default.VolunteerActivism),
    Triple("alerts", "Alerts", Icons.Default.Notifications),
    Triple("more", "More", Icons.Default.Menu),
)

@Composable
private fun Root(pending: String?, consumed: () -> Unit) {
    val nav = rememberNavController()
    val entry by nav.currentBackStackEntryAsState()
    val current = entry?.destination?.route

    // Keeps the user and unread badge fresh; offline start-up is fine, screens show their own errors.
    LaunchedEffect(current) { runCatching { Session.refresh() } }

    CompositionLocalProvider(LocalNav provides nav) {
        Scaffold(
            bottomBar = {
                if (tabs.any { it.first == current }) NavigationBar {
                    tabs.forEach { (route, label, icon) ->
                        NavigationBarItem(
                            selected = current == route,
                            onClick = {
                                nav.navigate(route) {
                                    popUpTo(nav.graph.findStartDestination().id) { saveState = true }
                                    launchSingleTop = true
                                    restoreState = true
                                }
                            },
                            icon = {
                                BadgedBox(badge = { if (route == "alerts" && Session.unread > 0) Badge { Text("${Session.unread}") } }) {
                                    Icon(icon, label)
                                }
                            },
                            label = { Text(label, maxLines = 1) },
                        )
                    }
                }
            },
        ) { padding ->
            NavHost(nav, startDestination = "events", Modifier.padding(bottom = padding.calculateBottomPadding())) {
                fun screen(route: String, content: @Composable (arg: (String) -> String) -> Unit) =
                    composable(route) { e -> content { key -> e.arguments?.getString(key).orEmpty() } }

                screen("events") { EventsScreen() }
                screen("event/{id}") { EventScreen(it("id")) }
                screen("orgs") { OrgsScreen() }
                screen("org/{slug}") { OrgScreen(it("slug")) }
                screen("createOrg") { CreateOrgScreen() }
                screen("announcements/{slug}") { AnnouncementsScreen(it("slug")) }
                screen("chat/{slug}") { ChatScreen(it("slug")) }
                screen("invite/{token}") { InviteScreen(it("token")) }
                screen("mine") { MineScreen() }
                screen("feed") { FeedScreen() }
                screen("alerts") { AlertsScreen() }
                screen("more") { MoreScreen() }
                screen("login") { LoginScreen() }
                screen("signup") { SignupScreen() }
                screen("profile") { ProfileScreen() }
                screen("privacy") { PrivacyScreen() }
                screen("grievance") { GrievanceScreen() }
                screen("organiser") { OrganiserScreen() }
                screen("newEvent") { EventFormScreen(null) }
                screen("editEvent/{id}") { EventFormScreen(it("id")) }
                screen("roster/{id}") { RosterScreen(it("id")) }
                screen("manage/{slug}/{section}") { ManageScreen(it("slug"), it("section")) }
                screen("admin") { AdminScreen() }
                screen("admin/{section}") { AdminSectionScreen(it("section")) }
            }
        }
        if (Session.user != null) AskForNotifications()
        LaunchedEffect(pending) {
            if (pending != null) {
                nav.navigate(pending)
                consumed()
            }
        }
    }
}
