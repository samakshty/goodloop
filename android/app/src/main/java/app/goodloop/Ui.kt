package app.goodloop

import android.content.Context
import android.widget.Toast
import androidx.compose.foundation.clickable
import androidx.compose.foundation.isSystemInDarkTheme
import androidx.compose.foundation.layout.*
import androidx.compose.foundation.lazy.LazyColumn
import androidx.compose.foundation.lazy.LazyListScope
import androidx.compose.foundation.rememberScrollState
import androidx.compose.foundation.horizontalScroll
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.automirrored.filled.ArrowBack
import androidx.compose.material.icons.filled.Refresh
import androidx.compose.material3.*
import androidx.compose.runtime.*
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.platform.LocalContext
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.text.style.TextAlign
import androidx.compose.ui.unit.dp
import androidx.navigation.NavHostController
import kotlinx.coroutines.CancellationException
import kotlinx.coroutines.launch
import java.time.Instant
import java.time.ZoneId
import java.time.format.DateTimeFormatter

val LocalNav = staticCompositionLocalOf<NavHostController> { error("no nav") }

private val Light = lightColorScheme(
    tertiaryContainer = Color(0xFFFCEFC7), onTertiaryContainer = Color(0xFF3F2E00), // amber, for warnings
    primary = Color(0xFFB4531A), onPrimary = Color.White, primaryContainer = Color(0xFFFFE3D1), onPrimaryContainer = Color(0xFF3A1600),
    secondary = Color(0xFF047857), onSecondary = Color.White, secondaryContainer = Color(0xFFD3F2E5), onSecondaryContainer = Color(0xFF002116),
    background = Color(0xFFFFFBF6), surface = Color(0xFFFFFBF6), surfaceVariant = Color(0xFFF4E9DF),
    surfaceContainerLow = Color(0xFFFFFFFF), surfaceContainer = Color(0xFFF9F0E8), surfaceContainerHigh = Color(0xFFF4EAE1),
    surfaceContainerHighest = Color(0xFFFFFFFF),
)
private val Dark = darkColorScheme(
    tertiaryContainer = Color(0xFF574400), onTertiaryContainer = Color(0xFFFFE08A),
    primary = Color(0xFFFFB68C), primaryContainer = Color(0xFF8A3A0A), secondary = Color(0xFF7FD8B6), secondaryContainer = Color(0xFF00513A),
    background = Color(0xFF17130F), surface = Color(0xFF17130F),
)

@Composable
fun GoodLoopTheme(content: @Composable () -> Unit) =
    MaterialTheme(colorScheme = if (isSystemInDarkTheme()) Dark else Light, content = content)

private val dateTimeFormat = DateTimeFormatter.ofPattern("EEE d MMM yyyy, h:mm a")
private val dateFormat = DateTimeFormatter.ofPattern("d MMM yyyy")

fun instant(iso: String?): Instant? = iso?.let { runCatching { Instant.parse(it) }.getOrNull() }
fun dateTime(iso: String?): String = instant(iso)?.atZone(ZoneId.systemDefault())?.format(dateTimeFormat).orEmpty()
fun date(iso: String?): String = instant(iso)?.atZone(ZoneId.systemDefault())?.format(dateFormat).orEmpty()

/** "INVITE_ONLY" -> "Invite only" */
fun pretty(value: String) = value.lowercase().replace('_', ' ').replaceFirstChar { it.uppercase() }

val CAUSES = listOf("ENVIRONMENT", "EDUCATION", "HEALTH", "COMMUNITY", "ANIMALS", "OTHER")

fun toast(context: Context, message: String) = Toast.makeText(context, message, Toast.LENGTH_LONG).show()

/** Runs a request from a button press: tracks progress and shows the website's message if it fails. */
class Runner(private val context: Context, private val launch: (suspend () -> Unit) -> Unit) {
    var busy by mutableStateOf(false)
        private set

    operator fun invoke(success: String? = null, onDone: () -> Unit = {}, block: suspend () -> Unit) {
        if (busy) return
        busy = true
        launch {
            try {
                block()
                success?.let { toast(context, it) }
                onDone()
            } catch (e: CancellationException) {
                throw e
            } catch (e: Exception) {
                if (e is ApiException && e.status == 401) Session.expired()
                toast(context, e.message ?: "Something went wrong.")
            } finally {
                busy = false
            }
        }
    }
}

@Composable
fun rememberRunner(): Runner {
    val context = LocalContext.current
    val scope = rememberCoroutineScope()
    return remember { Runner(context.applicationContext) { block -> scope.launch { block() } } }
}

@OptIn(ExperimentalMaterial3Api::class)
@Composable
fun Screen(
    title: String,
    back: Boolean = true,
    actions: @Composable RowScope.() -> Unit = {},
    fab: @Composable () -> Unit = {},
    content: @Composable () -> Unit,
) {
    val nav = LocalNav.current
    Scaffold(
        topBar = {
            TopAppBar(
                title = { Text(title, maxLines = 1, fontWeight = FontWeight.SemiBold) },
                navigationIcon = { if (back) IconButton(onClick = { nav.popBackStack() }) { Icon(Icons.AutoMirrored.Filled.ArrowBack, "Back") } },
                actions = actions,
            )
        },
        floatingActionButton = fab,
        contentWindowInsets = WindowInsets(0),
    ) { padding -> Box(Modifier.padding(padding).fillMaxSize()) { content() } }
}

/** Fetches data, shows progress and errors, and hands the screen a way to refresh. */
@Composable
fun Loaded(vararg keys: Any?, load: suspend () -> org.json.JSONObject, content: @Composable (org.json.JSONObject, reload: () -> Unit) -> Unit) {
    var data by remember(*keys) { mutableStateOf<org.json.JSONObject?>(null) }
    var error by remember(*keys) { mutableStateOf<ApiException?>(null) }
    var version by remember { mutableIntStateOf(0) }
    LaunchedEffect(*keys, version, Session.user?.id) {
        try {
            data = load()
            error = null
        } catch (e: CancellationException) {
            throw e
        } catch (e: ApiException) {
            if (e.status == 401) Session.expired()
            error = e
            data = null
        } catch (e: Exception) {
            error = ApiException(0, "Something went wrong. Please try again.")
        }
    }
    val current = data
    val failure = error
    when {
        current != null -> content(current) { version++ }
        failure != null -> Column(Modifier.fillMaxSize().padding(32.dp), Arrangement.Center, Alignment.CenterHorizontally) {
            Text(failure.message.orEmpty(), textAlign = TextAlign.Center)
            Spacer(Modifier.height(16.dp))
            val nav = LocalNav.current
            if (failure.status == 401) Button(onClick = { nav.navigate("login") }) { Text("Log in") }
            else OutlinedButton(onClick = { error = null; version++ }) {
                Icon(Icons.Default.Refresh, null)
                Spacer(Modifier.width(8.dp))
                Text("Try again")
            }
        }
        else -> Box(Modifier.fillMaxSize(), Alignment.Center) { CircularProgressIndicator() }
    }
}

@Composable
fun Page(content: LazyListScope.() -> Unit) =
    LazyColumn(
        Modifier.fillMaxSize(),
        contentPadding = PaddingValues(start = 16.dp, end = 16.dp, top = 8.dp, bottom = 88.dp),
        verticalArrangement = Arrangement.spacedBy(12.dp),
        content = content,
    )

@Composable
fun Block(onClick: (() -> Unit)? = null, content: @Composable ColumnScope.() -> Unit) {
    val modifier = Modifier.fillMaxWidth().let { if (onClick != null) it.clickable(onClick = onClick) else it }
    ElevatedCard(modifier) { Column(Modifier.padding(16.dp), Arrangement.spacedBy(6.dp), content = content) }
}

@Composable
fun Title(text: String) = Text(text, style = MaterialTheme.typography.titleMedium, fontWeight = FontWeight.SemiBold)

@Composable
fun Heading(text: String) = Text(text, style = MaterialTheme.typography.titleLarge, fontWeight = FontWeight.Bold, modifier = Modifier.padding(top = 8.dp))

@Composable
fun Muted(text: String) = Text(text, style = MaterialTheme.typography.bodySmall, color = MaterialTheme.colorScheme.onSurfaceVariant)

@Composable
fun Empty(text: String) = Text(text, Modifier.fillMaxWidth().padding(32.dp), textAlign = TextAlign.Center)

/** The website's safety notice, shown wherever people may be asked for money. */
@Composable
fun DonationWarning() = Surface(color = MaterialTheme.colorScheme.tertiaryContainer, shape = MaterialTheme.shapes.medium) {
    Text(
        "Please verify all details before making any monetary donations. GoodLoop is not responsible for any donations made.",
        Modifier.fillMaxWidth().padding(12.dp),
        style = MaterialTheme.typography.bodySmall,
    )
}

@Composable
fun Tag(text: String) = Surface(color = MaterialTheme.colorScheme.secondaryContainer, shape = MaterialTheme.shapes.small) {
    Text(text, Modifier.padding(horizontal = 8.dp, vertical = 2.dp), style = MaterialTheme.typography.labelMedium)
}

@Composable
fun Chips(options: List<Pair<String, String>>, selected: String, onSelect: (String) -> Unit) =
    Row(Modifier.fillMaxWidth().horizontalScroll(rememberScrollState()), Arrangement.spacedBy(8.dp)) {
        options.forEach { (value, label) -> FilterChip(selected == value, { onSelect(value) }, { Text(label) }) }
    }

@OptIn(ExperimentalLayoutApi::class)
@Composable
fun Buttons(content: @Composable () -> Unit) =
    FlowRow(Modifier.fillMaxWidth(), horizontalArrangement = Arrangement.spacedBy(8.dp)) { content() }

/** A button that runs a request, optionally after a confirmation. */
@Composable
fun ActionButton(
    label: String,
    confirm: String? = null,
    primary: Boolean = false,
    success: String? = null,
    onDone: () -> Unit = {},
    block: suspend () -> Unit,
) {
    val runner = rememberRunner()
    var asking by remember { mutableStateOf(false) }
    val start = { runner(success, onDone, block) }
    val onClick = { if (confirm != null) asking = true else start() }
    if (primary) Button(onClick, enabled = !runner.busy) { Text(label) } else OutlinedButton(onClick, enabled = !runner.busy) { Text(label) }
    if (asking) Confirm(confirm.orEmpty(), label, { asking = false }) { asking = false; start() }
}

@Composable
fun Confirm(message: String, action: String, dismiss: () -> Unit, onConfirm: () -> Unit) = AlertDialog(
    onDismissRequest = dismiss,
    text = { Text(message) },
    confirmButton = { TextButton(onConfirm) { Text(action) } },
    dismissButton = { TextButton(dismiss) { Text("Cancel") } },
)

@Composable
fun Pager(page: Int, pages: Int, onPage: (Int) -> Unit) {
    if (pages <= 1) return
    Row(Modifier.fillMaxWidth(), Arrangement.SpaceBetween, Alignment.CenterVertically) {
        TextButton({ onPage(page - 1) }, enabled = page > 1) { Text("Previous") }
        Muted("Page $page of $pages")
        TextButton({ onPage(page + 1) }, enabled = page < pages) { Text("Next") }
    }
}
