package com.oxmi.oxmi_chat

import com.metrolist.innertubex.InnerTube
import com.metrolist.innertubex.InnerTubeLogLevel
import com.metrolist.innertubex.InnerTubeLogger
import com.metrolist.innertubex.cipher.PlayerConfigRepository
import com.metrolist.innertubex.cipher.RemotePlayerConfigStore
import com.metrolist.innertubex.cipher.YouTubeCipherService
import com.metrolist.innertubex.extraction.AudioQuality
import com.metrolist.innertubex.extraction.ContentHints
import com.metrolist.innertubex.extraction.InnerTubeExtractor
import com.metrolist.innertubex.extraction.YtConfigParser
import com.metrolist.innertubex.extraction.YtConfigParserImpl
import com.metrolist.innertubex.extraction.generateClientPlaybackNonce
import io.ktor.client.HttpClient
import io.ktor.client.engine.okhttp.OkHttp
import io.ktor.client.plugins.HttpTimeout
import io.ktor.client.plugins.compression.ContentEncoding
import io.ktor.client.plugins.contentnegotiation.ContentNegotiation
import io.ktor.client.plugins.defaultRequest
import io.ktor.client.request.header
import io.ktor.serialization.kotlinx.json.json
import kotlinx.coroutines.runBlocking
import kotlinx.serialization.json.Json
import okhttp3.Cache
import okhttp3.ConnectionPool
import okhttp3.Request
import okhttp3.Protocol
import org.junit.Test
import java.io.File
import java.util.concurrent.TimeUnit

class ExtractTest {
    private class MemRepo : PlayerConfigRepository {
        override val enabled: Boolean = true
        override val sourceUrl: String = "https://raw.githubusercontent.com/ZemerTeam/zemer-cipher/master/library/src/main/assets/player_configs.json"
        override val defaultSourceUrl: String = "https://raw.githubusercontent.com/ZemerTeam/zemer-cipher/master/library/src/main/assets/player_configs.json"
        override var cachedJson: String = ""
        override var cachedAtMs: Long = 0L
        override var cachedSourceUrl: String = ""
        override var cachedEtag: String = ""
    }

    private val logger = InnerTubeLogger { e ->
        println("[${e.level}] ${e.tag}: ${e.message} ${e.details}")
    }

    private fun YtConfigParser.withFallback(): YtConfigParser = object : YtConfigParser by this {
        override suspend fun fetchConfig(videoId: String, useLoginCookies: Boolean) =
            try { this@withFallback.fetchConfig(videoId, useLoginCookies) }
            catch (_: IllegalStateException) { this@withFallback.fetchEmbeddedConfig(videoId, useLoginCookies = false) }
    }

    @Test
    fun extractWorks() = runBlocking {
        val httpClient = HttpClient(OkHttp) {
            expectSuccess = false
            install(ContentNegotiation) { json(Json { ignoreUnknownKeys = true; explicitNulls = false; encodeDefaults = true }) }
            install(ContentEncoding) { gzip(0.9F); deflate(0.8F) }
            engine {
                config {
                    connectionPool(ConnectionPool(10, 5, TimeUnit.MINUTES))
                    connectTimeout(30, TimeUnit.SECONDS); readTimeout(60, TimeUnit.SECONDS); writeTimeout(60, TimeUnit.SECONDS)
                    protocols(listOf(Protocol.HTTP_2, Protocol.HTTP_1_1)); retryOnConnectionFailure(true)
                    cache(Cache(File("/tmp/oxmi_http_cache"), 50L * 1024 * 1024))
                }
            }
            install(HttpTimeout) { requestTimeoutMillis = 60_000; connectTimeoutMillis = 30_000; socketTimeoutMillis = 60_000 }
            defaultRequest {
                url("https://music.youtube.com/youtubei/v1/")
                header("Accept", "application/json"); header("Cache-Control", "no-cache")
            }
        }
        val innerTubeX = InnerTube(httpClient)
        val remoteStore = RemotePlayerConfigStore(httpClient, MemRepo(), logger)
        val cipherService = YouTubeCipherService(httpClient, remoteStore, logger)
        val extractor = InnerTubeExtractor(
            configParser = YtConfigParserImpl(httpClient, innerTubeX, remoteStore, logger).withFallback(),
            cipherService = cipherService,
            innerTube = innerTubeX,
            logger = logger,
        )
        println("--- prewarm ---")
        try { extractor.prewarm(); println("PREWARM OK") } catch (t: Throwable) { println("PREWARM FAIL: ${t::class.simpleName}: ${t.message}"); t.printStackTrace() }
        println("--- extract dQw4w9WgXcQ ---")
        val hints = ContentHints().withStreamCapabilities(allowHls = false, allowSabr = false, allowBoundedRange = true)
        val stream = extractor.extract(
            videoId = "dQw4w9WgXcQ", hints = hints, excludedClients = emptySet(),
            audioQuality = AudioQuality.AUTO, clientPlaybackNonce = generateClientPlaybackNonce(),
        )!!
        println("EXTRACT OK client=${stream.clientName} itag=${stream.itag} mime=${stream.mimeType} codecs=${stream.codecs} bitrate=${stream.bitrate} len=${stream.contentLengthBytes} bounded=${stream.requireBoundedRange}")
        println("URL_LEN: ${stream.audioUrl.length}")
        println("URL_HEAD: ${stream.audioUrl.take(120)}")
        println("HEADERS: ${stream.headers}")
        println("EXPIRES: ${stream.expiresAt}")
        // Asal download check: poora URL bina headers, phir headers ke saath.
        val client = okhttp3.OkHttpClient.Builder()
            .connectTimeout(15, TimeUnit.SECONDS)
            .readTimeout(30, TimeUnit.SECONDS)
            .build()
        fun fetch(label: String, withHeaders: Boolean, rangeEnd: Long?) {
            try {
                val b = Request.Builder().url(stream.audioUrl)
                if (withHeaders) stream.headers.forEach { (k, v) -> b.header(k, v) }
                if (rangeEnd != null) b.header("Range", "bytes=0-$rangeEnd")
                client.newCall(b.build()).execute().use { resp ->
                    val bytes = resp.body.bytes().size
                    println("$label code=${resp.code} bytes=$bytes type=${resp.header("Content-Type")} range=${resp.header("Content-Range")}")
                }
            } catch (t: Throwable) {
                println("$label FAILED ${t::class.simpleName}: ${t.message}")
            }
        }
        fetch("DOWNLOAD_PLAIN", withHeaders = false, rangeEnd = null)
        fetch("DOWNLOAD_HEADERS", withHeaders = true, rangeEnd = null)
        fetch("DOWNLOAD_RANGE0", withHeaders = true, rangeEnd = 1023)
        if (stream.requireBoundedRange && stream.rangeChunkSizeBytes > 0) {
            fetch("DOWNLOAD_BOUNDED", withHeaders = true, rangeEnd = stream.rangeChunkSizeBytes - 1)
        }
        org.junit.Assert.assertTrue(stream.audioUrl.startsWith("https://"))
    }
}
