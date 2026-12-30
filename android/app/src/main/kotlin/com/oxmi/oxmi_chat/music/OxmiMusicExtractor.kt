package com.oxmi.oxmi_chat.music

import android.content.Context
import android.net.ConnectivityManager
import android.os.Handler
import android.os.Looper
import android.util.Log
import com.metrolist.innertubex.InnerTube
import com.metrolist.innertubex.InnerTubeLogLevel
import com.metrolist.innertubex.InnerTubeLogger
import com.metrolist.innertubex.cipher.PlayerConfigRepository
import com.metrolist.innertubex.cipher.RemotePlayerConfigStore
import com.metrolist.innertubex.cipher.YouTubeCipherService
import com.metrolist.innertubex.extraction.AudioQuality as InnerTubeXAudioQuality
import com.metrolist.innertubex.extraction.ContentHints
import com.metrolist.innertubex.extraction.ExtractedStream
import com.metrolist.innertubex.extraction.InnerTubeExtractor
import com.metrolist.innertubex.extraction.PoTokenResult as InnerTubeXPoTokenResult
import com.metrolist.innertubex.extraction.StreamExtractor
import com.metrolist.innertubex.extraction.TokenProvider
import com.metrolist.innertubex.extraction.TokenProviderCapabilities
import com.metrolist.innertubex.extraction.YtConfigParser
import com.metrolist.innertubex.extraction.YtConfigParserImpl
import com.metrolist.innertubex.extraction.generateClientPlaybackNonce
import com.metrolist.innertubex.extraction.strategy.PoTokenProviderKind
import com.oxmi.oxmi_chat.music.potoken.PoTokenGenerator
import io.flutter.plugin.common.MethodCall
import io.flutter.plugin.common.MethodChannel
import io.ktor.client.HttpClient
import io.ktor.client.engine.okhttp.OkHttp
import io.ktor.client.plugins.HttpTimeout
import io.ktor.client.plugins.compression.ContentEncoding
import io.ktor.client.plugins.contentnegotiation.ContentNegotiation
import io.ktor.client.plugins.defaultRequest
import io.ktor.client.request.header
import io.ktor.http.ContentType
import io.ktor.serialization.kotlinx.json.json
import kotlinx.coroutines.CoroutineScope
import kotlinx.coroutines.Dispatchers
import kotlinx.coroutines.SupervisorJob
import kotlinx.coroutines.currentCoroutineContext
import kotlinx.coroutines.ensureActive
import kotlinx.coroutines.launch
import kotlinx.coroutines.withContext
import kotlinx.serialization.json.Json
import okhttp3.Cache
import okhttp3.ConnectionPool
import okhttp3.OkHttpClient
import okhttp3.Protocol
import okhttp3.Request
import java.io.File
import java.io.IOException
import java.util.concurrent.TimeUnit
import kotlin.time.ExperimentalTime

/**
 * Meld ka native playback system — poora ka poora copy.
 *
 * Meld ki InnerTubeXPlayer wiring ko OXMI ke andar MethodChannel bridge
 * ke peeche lagaya gaya hai taaki Flutter (Dart) sirf resolved audio URL
 * + headers le — poToken/cipher ka saara kaam asli Android WebView aur
 * QuickJS (innertubex jar ke andar) me hota hai, bilkul Meld ki tarah.
 */
@OptIn(ExperimentalTime::class)
object OxmiMusicExtractor {
    private const val TAG = "OxmiMusicExtractor"
    private const val CHANNEL = "com.oxmi.music/extractor"
    private const val MAX_RESOLVE_ATTEMPTS = 4
    private const val VERIFY_RANGE_BYTES = 4096L

    private val scope = CoroutineScope(SupervisorJob() + Dispatchers.IO)
    private val mainHandler = Handler(Looper.getMainLooper())

    @Volatile
    private var applicationContext: Context? = null

    @Volatile
    private var extractor: InnerTubeExtractor? = null

    /** Meld ki FailedStreamClients map ki copy — kaunsa client fail hua. */
    private val failedClients = java.util.concurrent.ConcurrentHashMap<String, Set<String>>()

    /** Stream download verify ke liye halka OkHttp client. */
    @Volatile
    private var streamClient: OkHttpClient? = null

    private val logger = InnerTubeLogger { event ->
        val details = event.details.entries.joinToString(prefix = " [", postfix = "]") { "${it.key}=${it.value}" }
        val message = event.message + details.takeUnless { event.details.isEmpty() }.orEmpty()
        when (event.level) {
            InnerTubeLogLevel.DEBUG -> Log.d(event.tag, message)
            InnerTubeLogLevel.INFO -> Log.i(event.tag, message)
            InnerTubeLogLevel.WARN -> Log.w(event.tag, message)
            InnerTubeLogLevel.ERROR -> Log.e(event.tag, message)
        }
    }

    private val configRepository: PlayerConfigRepository by lazy {
        AndroidPlayerConfigRepository(requireNotNull(applicationContext) { "OxmiMusicExtractor is not initialized" })
    }

    private val poTokenGenerator: PoTokenGenerator by lazy {
        PoTokenGenerator(requireNotNull(applicationContext) { "OxmiMusicExtractor is not initialized" })
    }

    private val tokenProvider = object : TokenProvider {
        override val capabilities = TokenProviderCapabilities(
            providers = setOf(PoTokenProviderKind.WEB_BOTGUARD),
            usesWebView = true,
        )

        override suspend fun getPoToken(
            videoId: String,
            visitorData: String,
            cookie: String?,
        ): InnerTubeXPoTokenResult? =
            poTokenGenerator.getWebClientPoToken(videoId, visitorData)?.let { token ->
                InnerTubeXPoTokenResult(
                    playerRequestToken = token.playerRequestPoToken,
                    streamingDataToken = token.streamingDataPoToken,
                    visitorData = visitorData,
                )
            }

        override suspend fun close() {
            poTokenGenerator.close()
        }
    }

    @Synchronized
    fun initialize(context: Context) {
        if (applicationContext == null) {
            applicationContext = context.applicationContext
        }
    }

    fun register(channel: MethodChannel) {
        channel.setMethodCallHandler { call: MethodCall, result: MethodChannel.Result ->
            when (call.method) {
                "resolve" -> {
                    val videoId = call.argument<String>("videoId").orEmpty()
                    val quality = call.argument<String>("quality") ?: "auto"
                    if (videoId.isEmpty()) {
                        result.error("BAD_ARGS", "videoId khali hai", null)
                        return@setMethodCallHandler
                    }
                    scope.launch {
                        try {
                            val stream = resolveStream(videoId, quality)
                            val map = HashMap<String, Any?>()
                            map["url"] = stream.audioUrl
                            val mime = stream.mimeType.orEmpty()
                            val codecs = stream.codecs
                            map["mimeType"] = if (codecs.isNullOrBlank()) mime else "$mime; codecs=\"$codecs\""
                            map["bitrate"] = stream.bitrate
                            map["contentLength"] = stream.contentLengthBytes
                            map["expiresEpochMs"] = stream.expiresAt?.toEpochMilliseconds()
                            map["headers"] = HashMap(stream.headers)
                            map["requireBoundedRange"] = stream.requireBoundedRange
                            map["rangeChunkSizeBytes"] = stream.rangeChunkSizeBytes
                            map["useRangeChunks"] = stream.useRangeChunks
                            map["itag"] = stream.itag
                            map["clientName"] = stream.clientName
                            mainHandler.post { result.success(map) }
                        } catch (t: Throwable) {
                            Log.e(TAG, "resolve failed videoId=$videoId", t)
                            mainHandler.post {
                                result.error("EXTRACT_FAILED", t.message ?: t::class.simpleName ?: "extract failed", null)
                            }
                        }
                    }
                }
                "prewarm" -> {
                    scope.launch {
                        runCatching { extractor().prewarm() }
                            .onFailure { Log.w(TAG, "prewarm failed", it) }
                    }
                    result.success(null)
                }
                else -> result.notImplemented()
            }
        }
    }

    private suspend fun resolveStream(videoId: String, quality: String): ExtractedStream {
        val hints = ContentHints().withStreamCapabilities(
            allowHls = false,
            allowSabr = false,
            allowBoundedRange = true,
        )
        val audioQuality = when (quality.lowercase()) {
            "low" -> InnerTubeXAudioQuality.LOW
            "high" -> InnerTubeXAudioQuality.HIGH
            else -> {
                val cm = applicationContext?.getSystemService(Context.CONNECTIVITY_SERVICE) as? ConnectivityManager
                if (cm != null && cm.isActiveNetworkMetered) InnerTubeXAudioQuality.LOW
                else InnerTubeXAudioQuality.AUTO
            }
        }
        // Meld ki tarah: stream asal me download karke verify karo;
        // fail ho to us client ko exclude karke dusre client se try karo.
        // StreamExtractor interface se call — InnerTubeExtractor par ek
        // aur extract overload (Unit return) hai jo galat pick ho jata hai.
        val excluded = failedClients[videoId].orEmpty().toMutableSet()
        var lastError = "koi playable stream nahi mila"
        repeat(MAX_RESOLVE_ATTEMPTS) { attempt ->
            currentCoroutineContext().ensureActive()
            val stream = (extractor() as StreamExtractor).extract(
                videoId = videoId,
                hints = hints,
                excludedClients = excluded.toSet(),
                audioQuality = audioQuality,
                clientPlaybackNonce = generateClientPlaybackNonce(),
            )
            if (stream == null) {
                lastError = "InnerTubeX ne is gaane ke liye koi stream nahi diya (attempt ${attempt + 1})"
                Log.w(TAG, "extract null videoId=$videoId attempt=${attempt + 1} excluded=$excluded")
                return@repeat
            }
            val check = verifyStream(stream)
            if (check.ok) {
                Log.i(TAG, "stream verified videoId=$videoId client=${stream.clientName} itag=${stream.itag} code=${check.code}")
                failedClients.remove(videoId)
                return stream
            }
            lastError = check.message
            Log.w(TAG, "stream verify fail videoId=$videoId client=${stream.clientName} itag=${stream.itag}: ${check.message}")
            excluded += stream.clientName
            failedClients[videoId] = excluded.toSet()
        }
        throw IllegalStateException("Stream verify nahi hua: $lastError")
    }

    private data class VerifyResult(val ok: Boolean, val code: Int, val message: String)

    /**
     * Meld ke player/download ki tarah resolved stream ko asal me
     * chhote Range request se fetch karke dekho. 200/206 aur kuch
     * bytes milein to stream sahi hai; 403/404/timeout ho to fail.
     */
    private suspend fun verifyStream(stream: ExtractedStream): VerifyResult =
        withContext(Dispatchers.IO) {
            val client = streamClient ?: synchronized(this@OxmiMusicExtractor) {
                streamClient ?: OkHttpClient.Builder()
                    .connectTimeout(20, TimeUnit.SECONDS)
                    .readTimeout(30, TimeUnit.SECONDS)
                    .followRedirects(true)
                    .build().also { streamClient = it }
            }
            val builder = Request.Builder().url(stream.audioUrl)
            stream.headers.forEach { (name, value) -> builder.header(name, value) }
            builder.header("Range", "bytes=0-${VERIFY_RANGE_BYTES - 1}")
            try {
                client.newCall(builder.build()).execute().use { response ->
                    val code = response.code
                    if (code == 200 || code == 206) {
                        val bytes = response.body.bytes().size
                        if (bytes > 0) {
                            VerifyResult(true, code, "ok ($bytes bytes)")
                        } else {
                            VerifyResult(false, code, "stream khali aaya (0 bytes, HTTP $code)")
                        }
                    } else {
                        VerifyResult(false, code, "stream download HTTP $code (client=${stream.clientName})")
                    }
                }
            } catch (e: IOException) {
                VerifyResult(false, 0, "stream download fail: ${e.message ?: e::class.simpleName}")
            } catch (t: Throwable) {
                VerifyResult(false, 0, "stream verify fail: ${t.message ?: t::class.simpleName}")
            }
        }

    @Synchronized
    private fun extractor(): InnerTubeExtractor {
        extractor?.let { return it }
        val context = requireNotNull(applicationContext) { "OxmiMusicExtractor is not initialized" }
        val httpClient = createHttpClient(context)
        val innerTubeX = InnerTube(httpClient)
        val remoteStore = RemotePlayerConfigStore(httpClient, configRepository, logger)
        val cipherService = YouTubeCipherService(httpClient, remoteStore, logger)
        val built = InnerTubeExtractor(
            configParser = YtConfigParserImpl(httpClient, innerTubeX, remoteStore, logger)
                .withEmbeddedConfigFallback(),
            cipherService = cipherService,
            innerTube = innerTubeX,
            tokenProvider = tokenProvider,
            logger = logger,
        )
        extractor = built
        return built
    }

    /** Meld InnerTube.createClient() ki exact copy (proxy ke bina). */
    private fun createHttpClient(context: Context): HttpClient = HttpClient(OkHttp) {
        expectSuccess = false

        install(ContentNegotiation) {
            json(
                Json {
                    ignoreUnknownKeys = true
                    explicitNulls = false
                    encodeDefaults = true
                },
            )
        }

        install(ContentEncoding) {
            gzip(0.9F)
            deflate(0.8F)
        }

        engine {
            config {
                connectionPool(ConnectionPool(10, 5, TimeUnit.MINUTES))
                connectTimeout(30, TimeUnit.SECONDS)
                readTimeout(60, TimeUnit.SECONDS)
                writeTimeout(60, TimeUnit.SECONDS)
                protocols(listOf(Protocol.HTTP_2, Protocol.HTTP_1_1))
                retryOnConnectionFailure(true)
                cache(Cache(File(context.cacheDir, "http_cache"), 50L * 1024L * 1024L))
            }
        }

        install(HttpTimeout) {
            requestTimeoutMillis = 60_000
            connectTimeoutMillis = 30_000
            socketTimeoutMillis = 60_000
        }

        defaultRequest {
            url("https://music.youtube.com/youtubei/v1/")
            header("Accept", "application/json")
            header("Cache-Control", "no-cache")
            header("Content-Type", ContentType.Application.Json.toString())
        }
    }

    /** Meld AndroidPlayerConfigRepository ki copy. */
    private class AndroidPlayerConfigRepository(context: Context) : PlayerConfigRepository {
        private val preferences = context.getSharedPreferences("innertubex_player_config", Context.MODE_PRIVATE)

        override val enabled: Boolean = true
        override val sourceUrl: String = PLAYER_CONFIG_URL
        override val defaultSourceUrl: String = PLAYER_CONFIG_URL
        override var cachedJson: String
            get() = preferences.getString("json", "").orEmpty()
            set(value) = preferences.edit().putString("json", value).apply()
        override var cachedAtMs: Long
            get() = preferences.getLong("cached_at_ms", 0L)
            set(value) = preferences.edit().putLong("cached_at_ms", value).apply()
        override var cachedSourceUrl: String
            get() = preferences.getString("source_url", "").orEmpty()
            set(value) = preferences.edit().putString("source_url", value).apply()
        override var cachedEtag: String
            get() = preferences.getString("etag", "").orEmpty()
            set(value) = preferences.edit().putString("etag", value).apply()

        private companion object {
            const val PLAYER_CONFIG_URL =
                "https://raw.githubusercontent.com/ZemerTeam/zemer-cipher/master/library/src/main/assets/player_configs.json"
        }
    }

    /** Meld withEmbeddedConfigFallback ki copy. */
    private fun YtConfigParser.withEmbeddedConfigFallback(): YtConfigParser =
        object : YtConfigParser by this {
            override suspend fun fetchConfig(
                videoId: String,
                useLoginCookies: Boolean,
            ) = try {
                this@withEmbeddedConfigFallback.fetchConfig(videoId, useLoginCookies)
            } catch (_: IllegalStateException) {
                this@withEmbeddedConfigFallback.fetchEmbeddedConfig(videoId, useLoginCookies = false)
            }
        }
}
