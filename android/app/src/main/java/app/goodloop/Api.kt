package app.goodloop

import android.content.Context
import android.content.SharedPreferences
import kotlinx.coroutines.Dispatchers
import kotlinx.coroutines.withContext
import okhttp3.Cookie
import okhttp3.CookieJar
import okhttp3.HttpUrl
import okhttp3.HttpUrl.Companion.toHttpUrl
import okhttp3.MediaType.Companion.toMediaType
import okhttp3.OkHttpClient
import okhttp3.Request
import okhttp3.RequestBody.Companion.toRequestBody
import org.json.JSONArray
import org.json.JSONObject
import java.io.IOException
import java.util.concurrent.TimeUnit

class ApiException(val status: Int, message: String) : Exception(message)

/** Keeps the website's login cookie between launches, in app-private storage (backups are off). */
private class StoredCookies(private val prefs: SharedPreferences, private val base: HttpUrl) : CookieJar {
    private val cookies = HashMap<String, Cookie>()

    init {
        prefs.getStringSet("cookies", emptySet())!!.forEach { raw -> Cookie.parse(base, raw)?.let { cookies[it.name] = it } }
    }

    @Synchronized
    override fun saveFromResponse(url: HttpUrl, cookies: List<Cookie>) {
        cookies.forEach {
            if (it.expiresAt < System.currentTimeMillis() || it.value.isEmpty()) this.cookies.remove(it.name) else this.cookies[it.name] = it
        }
        persist()
    }

    @Synchronized
    override fun loadForRequest(url: HttpUrl): List<Cookie> = cookies.values.filter { it.expiresAt > System.currentTimeMillis() && it.matches(url) }

    @Synchronized
    fun clear() {
        cookies.clear()
        persist()
    }

    private fun persist() = prefs.edit().putStringSet("cookies", cookies.values.map { it.toString() }.toSet()).apply()
}

object Api {
    val base: String = BuildConfig.API_URL
    private lateinit var jar: StoredCookies
    private lateinit var client: OkHttpClient

    fun init(context: Context) {
        jar = StoredCookies(context.getSharedPreferences("session", Context.MODE_PRIVATE), base.toHttpUrl())
        client = OkHttpClient.Builder().cookieJar(jar).connectTimeout(20, TimeUnit.SECONDS).readTimeout(30, TimeUnit.SECONDS).build()
    }

    fun forgetSession() = jar.clear()

    private suspend fun send(request: Request): String = withContext(Dispatchers.IO) {
        try {
            client.newCall(request).execute().use { response ->
                val body = response.body?.string().orEmpty()
                if (!response.isSuccessful) {
                    val message = runCatching { JSONObject(body).getString("error") }.getOrDefault("The server returned an error (${response.code}).")
                    throw ApiException(response.code, message)
                }
                body
            }
        } catch (e: IOException) {
            throw ApiException(0, "Can't reach GoodLoop. Check your internet connection.")
        }
    }

    private fun parse(body: String): JSONObject =
        runCatching { JSONObject(body) }.getOrElse { throw ApiException(0, "The server sent an unexpected reply. Please try again.") }

    suspend fun get(path: String, vararg query: Pair<String, String?>): JSONObject {
        val url = "$base/api/mobile/v1/data/".toHttpUrl().newBuilder().addPathSegments(path)
        query.forEach { (k, v) -> if (!v.isNullOrBlank()) url.addQueryParameter(k, v) }
        return parse(send(Request.Builder().url(url.build()).build()))
    }

    /** A file the website serves to a signed-in user, such as a data export. */
    suspend fun download(path: String): String = send(Request.Builder().url("$base$path").build())

    /** Runs one of the website's server actions. Throws with the website's own message when it refuses. */
    suspend fun act(name: String, vararg args: Any?): Any? {
        val array = JSONArray()
        args.forEach { array.put(it ?: JSONObject.NULL) }
        val request = Request.Builder()
            .url("$base/api/mobile/v1/action/$name")
            .header("x-goodloop-app", "android")
            .post(JSONObject().put("args", array).toString().toRequestBody("application/json".toMediaType()))
            .build()
        val result = parse(send(request)).opt("result").takeUnless { it == JSONObject.NULL }
        if (result is JSONObject) {
            val fieldError = result.optJSONObject("fieldErrors")?.let { f -> f.keys().asSequence().firstOrNull()?.let { f.optString(it) } }
            val error = fieldError ?: result.str("error")
            if (error.isNotEmpty()) throw ApiException(200, error)
        }
        return result
    }
}

private fun wrap(value: Any?): Any = when (value) {
    null -> JSONObject.NULL
    is Collection<*> -> JSONArray(value.toList())
    else -> value
}

fun json(vararg pairs: Pair<String, Any?>): JSONObject = JSONObject().apply { pairs.forEach { put(it.first, wrap(it.second)) } }

/** An argument the server turns into FormData. */
fun form(vararg pairs: Pair<String, Any?>): JSONObject = JSONObject().put("\$form", json(*pairs))
fun form(values: Map<String, Any?>): JSONObject = form(*values.map { it.key to it.value }.toTypedArray())

fun JSONObject.str(key: String): String = if (isNull(key)) "" else optString(key)
fun JSONObject.strOrNull(key: String): String? = str(key).ifEmpty { null }
fun JSONObject.int(key: String): Int = optInt(key, 0)
fun JSONObject.flag(key: String): Boolean = optBoolean(key, false)
fun JSONObject.obj(key: String): JSONObject? = optJSONObject(key)
fun JSONObject.list(key: String): List<JSONObject> = optJSONArray(key)?.let { a -> (0 until a.length()).mapNotNull { a.optJSONObject(it) } }.orEmpty()
fun JSONObject.strings(key: String): List<String> = optJSONArray(key)?.let { a -> (0 until a.length()).map { a.optString(it) } }.orEmpty()
