package com.oxmi.oxmi_chat.music.potoken

import android.util.Log

/** Timber ka halka replacement — Meld potoken code bina Timber dep ke chalane ke liye. */
object OxmiLog {
    fun tag(tag: String): Logger = Logger(tag)

    class Logger(private val tag: String) {
        fun d(message: String) = Log.d(tag, message)
        fun i(message: String) = Log.i(tag, message)
        fun w(message: String) = Log.w(tag, message)
        fun e(message: String) = Log.e(tag, message)
    }
}
