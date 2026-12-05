// Callgrind client requests at the engine operation boundary. Built only for fallback runs.
#include <valgrind/callgrind.h>

void count_begin(void) {
    CALLGRIND_START_INSTRUMENTATION;
    CALLGRIND_DUMP_STATS;
}

void count_end(void) {
    CALLGRIND_DUMP_STATS;
    CALLGRIND_STOP_INSTRUMENTATION;
}

#ifdef NODE_ADDON
#include <node_api.h>

static napi_value js_begin(napi_env env, napi_callback_info info) {
    (void)info;
    count_begin();
    napi_value value;
    napi_get_undefined(env, &value);
    return value;
}

static napi_value js_end(napi_env env, napi_callback_info info) {
    (void)info;
    count_end();
    napi_value value;
    napi_get_undefined(env, &value);
    return value;
}

static napi_value init(napi_env env, napi_value exports) {
    napi_value begin, end;
    napi_create_function(env, "begin", NAPI_AUTO_LENGTH, js_begin, NULL, &begin);
    napi_create_function(env, "end", NAPI_AUTO_LENGTH, js_end, NULL, &end);
    napi_set_named_property(env, exports, "begin", begin);
    napi_set_named_property(env, exports, "end", end);
    return exports;
}

NAPI_MODULE(NODE_GYP_MODULE_NAME, init)
#endif
