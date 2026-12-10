package app.goodloop

import android.app.DatePickerDialog
import android.app.TimePickerDialog
import androidx.compose.foundation.clickable
import androidx.compose.foundation.layout.*
import androidx.compose.foundation.rememberScrollState
import androidx.compose.foundation.text.KeyboardOptions
import androidx.compose.foundation.verticalScroll
import androidx.compose.material3.*
import androidx.compose.runtime.*
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.platform.LocalContext
import androidx.compose.ui.text.input.KeyboardType
import androidx.compose.ui.text.input.PasswordVisualTransformation
import androidx.compose.ui.unit.dp
import java.time.Instant
import java.time.LocalDate
import java.time.LocalDateTime
import java.time.ZoneId

enum class Kind { TEXT, LONG, EMAIL, PASSWORD, NUMBER, SELECT, DROPDOWN, NOTE, MULTI, CHECK, DATE, DATETIME }

class Field(
    val key: String,
    val label: String,
    val kind: Kind = Kind.TEXT,
    val initial: Any? = null,
    val options: List<Pair<String, String>> = emptyList(),
    val showIf: (Map<String, Any>) -> Boolean = { true },
)

fun choices(values: List<String>) = values.map { it to pretty(it) }

/**
 * Renders fields and submits their values: text as String, MULTI as List, CHECK as Boolean,
 * DATE as "yyyy-MM-dd" and DATETIME as an ISO instant.
 */
@Composable
fun Form(
    fields: List<Field>,
    submit: String,
    success: String? = null,
    onDone: () -> Unit = {},
    extra: @Composable () -> Unit = {},
    send: suspend (Map<String, Any>) -> Unit,
) {
    val values = remember {
        mutableStateMapOf<String, Any>().apply {
            fields.forEach {
                put(it.key, it.initial ?: when (it.kind) {
                    Kind.MULTI -> emptyList<String>()
                    Kind.CHECK -> false
                    Kind.SELECT -> it.options.firstOrNull()?.first.orEmpty()
                    else -> ""
                })
            }
        }
    }
    val runner = rememberRunner()
    Column(verticalArrangement = Arrangement.spacedBy(10.dp)) {
        // A field list can arrive after the first composition, so fall back to an empty value.
        fields.filter { it.showIf(values) }.forEach { field -> Input(field, values[field.key] ?: "") { values[field.key] = it } }
        extra()
        Button({ runner(success, onDone) { send(values.toMap()) } }, Modifier.fillMaxWidth(), enabled = !runner.busy) {
            Text(if (runner.busy) "Please wait..." else submit)
        }
    }
}

@Composable
private fun Input(field: Field, value: Any, onChange: (Any) -> Unit) {
    val context = LocalContext.current
    when (field.kind) {
        Kind.CHECK -> Row(Modifier.fillMaxWidth().clickable { onChange(!(value as Boolean)) }, verticalAlignment = Alignment.CenterVertically) {
            Checkbox(value as Boolean, onChange)
            Text(field.label, style = MaterialTheme.typography.bodyMedium)
        }
        Kind.SELECT -> Column {
            Muted(field.label)
            Chips(field.options, value as String) { onChange(it) }
        }
        Kind.DROPDOWN -> {
            var open by remember { mutableStateOf(false) }
            Box {
                OutlinedButton({ open = true }, Modifier.fillMaxWidth()) {
                    Text(if (value == "") "${field.label}: choose" else "${field.label}: $value")
                }
                DropdownMenu(open, { open = false }) {
                    field.options.forEach { (v, label) -> DropdownMenuItem({ Text(label) }, { onChange(v); open = false }) }
                }
            }
        }
        Kind.NOTE -> Muted(field.label)
        Kind.MULTI -> Column {
            Muted(field.label)
            @Suppress("UNCHECKED_CAST")
            val chosen = value as List<String>
            Buttons {
                field.options.forEach { (v, label) ->
                    FilterChip(v in chosen, { onChange(if (v in chosen) chosen - v else chosen + v) }, { Text(label) })
                }
            }
        }
        Kind.DATE, Kind.DATETIME -> {
            val text = value as String
            val shown = if (field.kind == Kind.DATE) text else dateTime(text)
            val pick = {
                val zone = ZoneId.systemDefault()
                val start = instant(text)?.atZone(zone)?.toLocalDateTime()
                    ?: runCatching { LocalDate.parse(text).atTime(10, 0) }.getOrNull()
                    ?: LocalDateTime.now().withHour(10).withMinute(0)
                DatePickerDialog(context, { _, y, m, d ->
                    val day = LocalDate.of(y, m + 1, d)
                    if (field.kind == Kind.DATE) onChange(day.toString())
                    else TimePickerDialog(context, { _, h, min -> onChange(day.atTime(h, min).atZone(zone).toInstant().toString()) }, start.hour, start.minute, false).show()
                }, start.year, start.monthValue - 1, start.dayOfMonth).show()
            }
            Row(verticalAlignment = Alignment.CenterVertically) {
                OutlinedButton(pick, Modifier.weight(1f)) { Text(if (shown.isEmpty()) field.label else "${field.label}: $shown") }
                if (shown.isNotEmpty()) TextButton({ onChange("") }) { Text("Clear") }
            }
        }
        else -> OutlinedTextField(
            value as String, onChange, Modifier.fillMaxWidth(),
            label = { Text(field.label) },
            singleLine = field.kind != Kind.LONG,
            minLines = if (field.kind == Kind.LONG) 3 else 1,
            visualTransformation = if (field.kind == Kind.PASSWORD) PasswordVisualTransformation() else androidx.compose.ui.text.input.VisualTransformation.None,
            keyboardOptions = KeyboardOptions(
                keyboardType = when (field.kind) {
                    Kind.EMAIL -> KeyboardType.Email
                    Kind.PASSWORD -> KeyboardType.Password
                    Kind.NUMBER -> KeyboardType.Decimal
                    else -> KeyboardType.Text
                },
            ),
        )
    }
}

@Composable
fun FormDialog(
    title: String,
    fields: List<Field>,
    submit: String,
    dismiss: () -> Unit,
    onDone: () -> Unit = {},
    success: String? = null,
    send: suspend (Map<String, Any>) -> Unit,
) = AlertDialog(
    onDismissRequest = dismiss,
    title = { Text(title) },
    text = {
        Column(Modifier.verticalScroll(rememberScrollState())) {
            Form(fields, submit, success, { dismiss(); onDone() }, send = send)
        }
    },
    confirmButton = {},
    dismissButton = { TextButton(dismiss) { Text("Cancel") } },
)

/** A button that opens a form in a dialog. */
@Composable
fun FormButton(
    label: String,
    fields: List<Field>,
    submit: String = "Save",
    success: String? = null,
    onDone: () -> Unit = {},
    send: suspend (Map<String, Any>) -> Unit,
) {
    var open by remember { mutableStateOf(false) }
    OutlinedButton({ open = true }) { Text(label) }
    if (open) FormDialog(label, fields, submit, { open = false }, onDone, success, send)
}
