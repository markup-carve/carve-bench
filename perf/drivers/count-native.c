// Instruction counters at the engine operation boundary.
#include <stdint.h>
#ifdef CALLGRIND
#include <valgrind/callgrind.h>
#else
#include <linux/perf_event.h>
#include <sys/ioctl.h>
#include <sys/syscall.h>
#include <unistd.h>
#include <stdlib.h>

static int perf_fd = -1;

static int counter_fd(void) {
    if (perf_fd >= 0) return perf_fd;
    struct perf_event_attr attr = {0};
    attr.type = PERF_TYPE_HARDWARE;
    attr.size = sizeof(attr);
    attr.config = PERF_COUNT_HW_INSTRUCTIONS;
    attr.disabled = 1;
    attr.exclude_kernel = 1;
    attr.exclude_hv = 1;
    perf_fd = (int)syscall(__NR_perf_event_open, &attr, 0, -1, -1, 0);
    if (perf_fd < 0) abort();
    return perf_fd;
}
#endif

void count_begin(void) {
#ifdef CALLGRIND
    CALLGRIND_START_INSTRUMENTATION;
    CALLGRIND_DUMP_STATS;
#else
    int fd = counter_fd();
    if (ioctl(fd, PERF_EVENT_IOC_RESET, 0) < 0) abort();
    if (ioctl(fd, PERF_EVENT_IOC_ENABLE, 0) < 0) abort();
#endif
}

uint64_t count_end(void) {
#ifdef CALLGRIND
    CALLGRIND_DUMP_STATS;
    CALLGRIND_STOP_INSTRUMENTATION;
    return 0;
#else
    uint64_t count = 0;
    if (ioctl(counter_fd(), PERF_EVENT_IOC_DISABLE, 0) < 0) abort();
    if (read(counter_fd(), &count, sizeof(count)) != sizeof(count)) abort();
    return count;
#endif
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
    double count = (double)count_end();
    napi_value value;
    napi_create_double(env, count, &value);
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
